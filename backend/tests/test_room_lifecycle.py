"""[T-35 / BR-12 / OPEN-11] Test cron vòng đời phòng: cảnh báo 14 ngày, Archived sau +7 ngày."""
from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager
import time

from fastapi import FastAPI
from fastapi.testclient import TestClient
from psycopg_pool import ConnectionPool
import pytest

from app.config.db import check_database_connection, create_pool
from app.config.env import settings
from app.middlewares.error_handler import register_error_handlers
from app.modules.room_lifecycle import controller, repository, service
from app.modules.room_lifecycle.controller import router as lifecycle_router
from tests.conftest import SeedData, _cleanup_seed_data, _insert_seed_data, make_hs256_jwt

WARN_DAYS = 14
GRACE_DAYS = 7


@asynccontextmanager
async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
    pool: ConnectionPool = create_pool()
    try:
        check_database_connection(pool)
        app.state.db_pool = pool
        yield
    finally:
        pool.close()


def _build_app() -> FastAPI:
    app = FastAPI(title="Room Lifecycle Test", lifespan=_lifespan)
    register_error_handlers(app)
    app.include_router(lifecycle_router, prefix="/api/internal/cron")
    return app


def _auth(user_id: str) -> dict[str, str]:
    secret = settings.jwt_secret or settings.jwt_secret_key
    token = make_hs256_jwt({"sub": user_id, "exp": int(time.time()) + 3600}, secret)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def life_env(monkeypatch: pytest.MonkeyPatch) -> Iterator[tuple[TestClient, SeedData]]:
    with TestClient(_build_app()) as client:
        seed = _insert_seed_data(client)
        # DB dùng chung: chỉ thông báo cho Admin của dữ liệu test, không đụng Admin thật
        real_admins = repository.list_responsible_admin_ids
        monkeypatch.setattr(
            repository,
            "list_responsible_admin_ids",
            lambda conn, dept: [a for a in real_admins(conn, dept) if a in seed.all_user_ids],
        )
        try:
            yield client, seed
        finally:
            _cleanup_seed_data(client, seed)


def _set_times(pool: ConnectionPool, group_id: str, inactive_days: int, warned_days_ago: int | None):
    with pool.connection() as conn:
        conn.execute(
            """
            UPDATE study_groups
            SET last_activity_at = NOW() - make_interval(days => %s),
                inactivity_warned_at = CASE WHEN %s::int IS NULL THEN NULL
                                       ELSE NOW() - make_interval(days => %s::int) END
            WHERE group_id = %s::uuid
            """,
            (inactive_days, warned_days_ago, warned_days_ago or 0, group_id),
        )


def _group(pool: ConnectionPool, group_id: str) -> tuple:
    with pool.connection() as conn:
        return conn.execute(
            "SELECT status::text, inactivity_warned_at, archived_at FROM study_groups "
            "WHERE group_id = %s::uuid",
            (group_id,),
        ).fetchone()


def _notified(pool: ConnectionPool, user_id: str) -> int:
    with pool.connection() as conn:
        return conn.execute(
            "SELECT COUNT(*) FROM notifications WHERE user_id = %s::uuid", (user_id,)
        ).fetchone()[0]


def test_candidate_selection_follows_14_and_7_day_rules(
    life_env: tuple[TestClient, SeedData],
) -> None:
    client, seed = life_env
    pool: ConnectionPool = client.app.state.db_pool
    g = seed.group_active_id

    def candidates() -> tuple[list[str], list[str]]:
        with pool.connection() as conn:
            return (
                repository.list_warning_candidate_ids(conn, WARN_DAYS),
                repository.list_archive_candidate_ids(conn, WARN_DAYS, GRACE_DAYS),
            )

    _set_times(pool, g, inactive_days=13, warned_days_ago=None)
    warn, arch = candidates()
    assert g not in warn and g not in arch

    _set_times(pool, g, inactive_days=15, warned_days_ago=None)
    warn, arch = candidates()
    assert g in warn and g not in arch

    # Đã cảnh báo nhưng chưa hết ân hạn 7 ngày -> chưa archive dù không hoạt động 30 ngày
    _set_times(pool, g, inactive_days=30, warned_days_ago=1)
    warn, arch = candidates()
    assert g not in warn and g not in arch

    _set_times(pool, g, inactive_days=22, warned_days_ago=8)
    warn, arch = candidates()
    assert g not in warn and g in arch

    # Phòng Archived/Locked không bao giờ bị quét
    for other in (seed.group_archived_id, seed.group_locked_id):
        _set_times(pool, other, inactive_days=60, warned_days_ago=None)
    warn, arch = candidates()
    assert seed.group_archived_id not in warn + arch and seed.group_locked_id not in warn + arch


def test_warn_notifies_active_members_once(life_env: tuple[TestClient, SeedData]) -> None:
    client, seed = life_env
    pool: ConnectionPool = client.app.state.db_pool
    g = seed.group_active_id
    _set_times(pool, g, inactive_days=15, warned_days_ago=None)

    assert service._warn_one_group(pool, g, WARN_DAYS, GRACE_DAYS) is True
    status, warned_at, archived_at = _group(pool, g)
    assert status == "Active" and warned_at is not None and archived_at is None
    for uid in (seed.leader_id, seed.vice_leader_id, seed.member_id):
        assert _notified(pool, uid) == 1
    assert _notified(pool, seed.inactive_member_id) == 0  # đã rời nhóm
    with pool.connection() as conn:
        n = conn.execute(
            "SELECT COUNT(*) FROM audit_logs WHERE action='INACTIVITY_WARNING_SENT' "
            "AND entity_id=%s::uuid AND actor_id IS NULL",
            (g,),
        ).fetchone()[0]
    assert n == 1

    # Chạy lại không cảnh báo trùng
    assert service._warn_one_group(pool, g, WARN_DAYS, GRACE_DAYS) is False
    assert _notified(pool, seed.member_id) == 1


def test_archive_sets_status_and_notifies_admins_and_members(
    life_env: tuple[TestClient, SeedData],
) -> None:
    client, seed = life_env
    pool: ConnectionPool = client.app.state.db_pool
    g = seed.group_active_id
    _set_times(pool, g, inactive_days=22, warned_days_ago=8)

    assert service._archive_one_group(pool, g, WARN_DAYS, GRACE_DAYS) is True
    status, _warned, archived_at = _group(pool, g)
    assert status == "Archived" and archived_at is not None

    # Admin phụ trách: SchoolAdmin + DepartmentAdmin đúng khoa A; không báo Admin khoa trống / Moderator
    for uid in (seed.school_admin_id, seed.dept_admin_a_id, seed.dept_admin_ab_id):
        assert _notified(pool, uid) == 1
    for uid in (seed.dept_admin_null_id, seed.moderator_id):
        assert _notified(pool, uid) == 0
    assert _notified(pool, seed.member_id) == 1
    with pool.connection() as conn:
        n = conn.execute(
            "SELECT COUNT(*) FROM audit_logs WHERE action='AUTO_ARCHIVE_INACTIVE_GROUP' "
            "AND entity_id=%s::uuid AND actor_id IS NULL",
            (g,),
        ).fetchone()[0]
    assert n == 1

    # Đã Archived thì không xử lý lại
    assert service._archive_one_group(pool, g, WARN_DAYS, GRACE_DAYS) is False


def test_recent_interaction_prevents_archive(life_env: tuple[TestClient, SeedData]) -> None:
    client, seed = life_env
    pool: ConnectionPool = client.app.state.db_pool
    g = seed.group_active_id
    # Phòng đã cảnh báo nhưng có tương tác mới (last_activity_at gần đây) giữa lúc quét
    _set_times(pool, g, inactive_days=1, warned_days_ago=8)
    assert service._archive_one_group(pool, g, WARN_DAYS, GRACE_DAYS) is False
    assert _group(pool, g)[0] == "Active"


def test_process_counts_stop_and_isolate_failures(
    life_env: tuple[TestClient, SeedData], monkeypatch: pytest.MonkeyPatch
) -> None:
    client, seed = life_env
    pool: ConnectionPool = client.app.state.db_pool
    to_archive, to_warn = seed.group_active_id, seed.group_a_pending_id
    _set_times(pool, to_archive, inactive_days=22, warned_days_ago=8)

    # Giới hạn phạm vi quét vào dữ liệu test (DB dùng chung có phòng thật)
    monkeypatch.setattr(repository, "list_archive_candidate_ids", lambda c, w, g: [to_archive])
    monkeypatch.setattr(repository, "list_warning_candidate_ids", lambda c, w: [to_warn, "bad"])
    real_warn = repository.mark_group_warned

    def fake_warn(conn, group_id, warning_days):
        if group_id == "bad":
            raise RuntimeError("boom")
        return {"groupId": group_id, "name": "x", "departmentId": None}

    monkeypatch.setattr(repository, "mark_group_warned", fake_warn)
    summary = service.process_inactive_groups(pool)
    assert summary == {"warnedGroupsCount": 1, "archivedGroupsCount": 1, "failedGroupCount": 1}
    assert _group(pool, to_archive)[0] == "Archived"

    monkeypatch.setattr(repository, "mark_group_warned", real_warn)
    stopped = service.process_inactive_groups(pool, should_stop=lambda: True)
    assert stopped == {"warnedGroupsCount": 0, "archivedGroupsCount": 0, "failedGroupCount": 0}


def test_internal_endpoint_requires_school_admin(
    life_env: tuple[TestClient, SeedData], monkeypatch: pytest.MonkeyPatch
) -> None:
    client, seed = life_env
    url = "/api/internal/cron/check-inactive-groups"
    monkeypatch.setattr(
        controller,
        "run_lifecycle_cron_once",
        lambda pool: {"warnedGroupsCount": 2, "archivedGroupsCount": 1, "failedGroupCount": 0},
    )
    assert client.post(url).status_code == 401
    for uid in (seed.dept_admin_a_id, seed.student_id, seed.moderator_id):
        assert client.post(url, headers=_auth(uid)).status_code == 403

    ok = client.post(url, headers=_auth(seed.school_admin_id))
    assert ok.status_code == 200
    assert ok.json()["data"] == {
        "warnedGroupsCount": 2,
        "archivedGroupsCount": 1,
        "failedGroupCount": 0,
    }

    monkeypatch.setattr(
        controller,
        "run_lifecycle_cron_once",
        lambda pool: {"warnedGroupsCount": 0, "archivedGroupsCount": 0,
                      "failedGroupCount": 0, "skippedLock": 1},
    )
    skipped = client.post(url, headers=_auth(seed.school_admin_id)).json()
    assert skipped["data"]["skippedLock"] == 1
