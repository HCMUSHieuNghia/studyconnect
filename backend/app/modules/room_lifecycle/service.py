import logging
from collections.abc import Callable

from psycopg_pool import ConnectionPool

from app.modules.room_lifecycle import repository

logger = logging.getLogger(__name__)

WARN_ACTION = "INACTIVITY_WARNING_SENT"
ARCHIVE_ACTION = "AUTO_ARCHIVE_INACTIVE_GROUP"

def _room_link(group_id: str) -> str:
    return f"/rooms/{group_id}"

def _warn_one_group(
    pool: ConnectionPool, group_id: str, warning_days: int, grace_days: int
) -> bool:
    """Cảnh báo một phòng trong 1 transaction; trả True nếu thực sự đã cảnh báo."""
    with pool.connection() as conn:
        group = repository.mark_group_warned(conn, group_id, warning_days)
        if group is None:
            return False
        member_ids = repository.list_active_member_ids(conn, group_id)
        repository.insert_notifications(
            conn,
            member_ids,
            "Phòng học sắp bị lưu trữ",
            f'Phòng "{group["name"]}" đã {warning_days} ngày không có tương tác hợp lệ. '
            f"Nếu tiếp tục không hoạt động thêm {grace_days} ngày, phòng sẽ bị lưu trữ (Archived).",
            _room_link(group_id),
        )
        repository.create_system_audit_log(
            conn,
            WARN_ACTION,
            group_id,
            {"warningDays": warning_days, "notifiedMembers": len(member_ids)},
        )
        return True

def _archive_one_group(
    pool: ConnectionPool, group_id: str, warning_days: int, grace_days: int
) -> bool:
    """Archive một phòng trong 1 transaction; báo Admin phụ trách + thành viên."""
    with pool.connection() as conn:
        group = repository.archive_group_if_still_inactive(
            conn, group_id, warning_days, grace_days
        )
        if group is None:
            return False
        admin_ids = repository.list_responsible_admin_ids(conn, group["departmentId"])
        member_ids = repository.list_active_member_ids(conn, group_id)
        repository.insert_notifications(
            conn,
            admin_ids,
            "Phòng học đã tự động lưu trữ",
            f'Phòng "{group["name"]}" đã chuyển sang Archived do không hoạt động '
            f"{warning_days + grace_days} ngày. Có thể khôi phục trong thời hạn lưu trữ.",
            f"/admin/groups/{group_id}",
        )
        repository.insert_notifications(
            conn,
            member_ids,
            "Phòng học đã được lưu trữ",
            f'Phòng "{group["name"]}" đã được lưu trữ do không hoạt động. '
            "Liên hệ Admin trường nếu cần khôi phục.",
            _room_link(group_id),
        )
        repository.create_system_audit_log(
            conn,
            ARCHIVE_ACTION,
            group_id,
            {"inactiveDays": warning_days + grace_days, "notifiedAdmins": len(admin_ids)},
        )
        return True

def process_inactive_groups(
    pool: ConnectionPool,
    should_stop: Callable[[], bool] | None = None,
) -> dict[str, int]:
    """BR-12 / OPEN-11: archive phòng quá hạn trước, rồi cảnh báo phòng mới đủ 14 ngày."""
    with pool.connection() as conn:
        warning_days = repository.get_int_config(
            conn, "inactivity_warning_days", repository.DEFAULT_WARNING_DAYS
        )
        grace_days = repository.get_int_config(
            conn, "inactivity_archive_grace_days", repository.DEFAULT_ARCHIVE_GRACE_DAYS
        )
        archive_ids = repository.list_archive_candidate_ids(conn, warning_days, grace_days)
        warn_ids = repository.list_warning_candidate_ids(conn, warning_days)

    summary = {"warnedGroupsCount": 0, "archivedGroupsCount": 0, "failedGroupCount": 0}
    steps: list[tuple[list[str], Callable[..., bool], str]] = [
        (archive_ids, _archive_one_group, "archivedGroupsCount"),
        (warn_ids, _warn_one_group, "warnedGroupsCount"),
    ]
    for group_ids, handler, counter in steps:
        for group_id in group_ids:
            if should_stop is not None and should_stop():
                return summary
            try:
                if handler(pool, group_id, warning_days, grace_days):
                    summary[counter] += 1
            except Exception:
                summary["failedGroupCount"] += 1
                logger.exception("Room lifecycle cron lỗi ở nhóm %s", group_id)
    return summary
