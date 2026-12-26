"""[T-25 / FR-FILE-04..07, BR-14] Luồng yêu cầu & duyệt tải tệp gốc."""
import json
from pathlib import PurePath
from typing import Any

from psycopg_pool import ConnectionPool

from app.exceptions import AppError
from app.modules.documents import download_repository as dl_repo
from app.modules.documents import repository, storage
from app.modules.documents.service import ensure_can_access


def create_download_request(
    pool: ConnectionPool,
    group_id: str,
    file_id: str,
    user_id: str,
    reason: str,
) -> dict[str, Any]:
    """[FR-FILE-04] Thành viên xin tải tệp gốc: tạo yêu cầu Pending + báo cho chủ file."""
    with pool.connection() as connection:
        with connection.transaction():
            ensure_can_access(connection, group_id, user_id)
            file = dl_repo.get_active_file_for_update(connection, group_id, file_id)
            if file is None:
                raise AppError(404, "FILE_NOT_FOUND", "Không tìm thấy tài liệu.")
            if file["ownerId"] == user_id:
                raise AppError(
                    409,
                    "ALREADY_FILE_OWNER",
                    "Bạn là chủ tài liệu nên có thể tải trực tiếp, không cần gửi yêu cầu.",
                )
            if dl_repo.has_open_request(connection, file_id, user_id):
                raise AppError(
                    409,
                    "DOWNLOAD_REQUEST_ALREADY_EXISTS",
                    "Bạn đã có yêu cầu tải đang chờ duyệt hoặc đã được duyệt cho tài liệu này.",
                )

            created = dl_repo.insert_request(connection, file_id, user_id)
            requester = dl_repo.get_user_basic(connection, user_id)

            body = f"{requester['fullName']} xin tải tệp gốc “{file['fileName']}”."
            if reason:
                body += f" Lý do: {reason}"
            dl_repo.insert_notification(
                connection,
                file["ownerId"],
                "Yêu cầu tải tài liệu",
                body,
                f"/rooms/{group_id}?tab=documents",
            )
            repository.create_audit_log(
                connection,
                user_id,
                "FILE_DOWNLOAD_REQUESTED",
                file_id,
                json.dumps(
                    {
                        "groupId": group_id,
                        "downloadReqId": created["downloadReqId"],
                        "reason": reason or None,
                    }
                ),
            )
            return {
                **created,
                "groupId": group_id,
                "fileId": file_id,
                "fileName": file["fileName"],
                "ownerId": file["ownerId"],
                "requesterId": user_id,
                "requesterName": requester["fullName"],
                "requesterEmail": requester["email"],
                "decidedBy": None,
                "decidedByName": None,
            }


def list_download_requests(
    pool: ConnectionPool, group_id: str, user_id: str, scope: str
) -> list[dict[str, Any]]:
    with pool.connection() as connection:
        ensure_can_access(connection, group_id, user_id)
        return dl_repo.list_requests(connection, group_id, user_id, scope)


# Chuyển trạng thái hợp lệ: Pending -> Approved/Rejected; Approved -> Revoked
_ALLOWED_TRANSITIONS = {
    "Approved": {"Pending"},
    "Rejected": {"Pending"},
    "Revoked": {"Approved"},
}
_NOTIFY = {
    "Approved": ("Yêu cầu tải được duyệt", "Chủ tài liệu đã duyệt cho bạn tải tệp gốc “{file}”."),
    "Rejected": ("Yêu cầu tải bị từ chối", "Chủ tài liệu đã từ chối yêu cầu tải tệp “{file}”."),
    "Revoked": ("Quyền tải bị thu hồi", "Chủ tài liệu đã thu hồi quyền tải tệp “{file}”."),
}


def decide_download_request(
    pool: ConnectionPool,
    group_id: str,
    download_req_id: str,
    user_id: str,
    new_status: str,
) -> dict[str, Any]:
    """[FR-FILE-05/06] Chủ tài liệu duyệt / từ chối / thu hồi yêu cầu tải."""
    if new_status not in _ALLOWED_TRANSITIONS:
        raise AppError(
            400,
            "INVALID_DOWNLOAD_STATUS",
            "Trạng thái chỉ được là Approved, Rejected hoặc Revoked.",
        )
    with pool.connection() as connection:
        with connection.transaction():
            ensure_can_access(connection, group_id, user_id)
            req = dl_repo.get_request_for_update(connection, group_id, download_req_id)
            if req is None:
                raise AppError(404, "DOWNLOAD_REQUEST_NOT_FOUND", "Không tìm thấy yêu cầu tải.")
            if req["ownerId"] != user_id:
                raise AppError(
                    403,
                    "FORBIDDEN_DECIDE_DOWNLOAD",
                    "Chỉ chủ tài liệu mới có quyền duyệt yêu cầu tải.",
                )
            if req["status"] not in _ALLOWED_TRANSITIONS[new_status]:
                raise AppError(
                    409,
                    "INVALID_STATUS_TRANSITION",
                    f"Không thể chuyển yêu cầu từ {req['status']} sang {new_status}.",
                )
            updated = dl_repo.update_request_status(
                connection, download_req_id, new_status, user_id
            )
            title, body = _NOTIFY[new_status]
            dl_repo.insert_notification(
                connection,
                req["requesterId"],
                title,
                body.format(file=req["fileName"]),
                f"/rooms/{group_id}?tab=documents",
            )
            repository.create_audit_log(
                connection,
                user_id,
                f"FILE_DOWNLOAD_{new_status.upper()}",
                req["fileId"],
                json.dumps(
                    {
                        "groupId": group_id,
                        "downloadReqId": download_req_id,
                        "from": req["status"],
                        "to": new_status,
                    }
                ),
            )
            return updated


def get_original_file(
    pool: ConnectionPool, group_id: str, file_id: str, user_id: str
) -> tuple[bytes, str, str]:
    """[FR-FILE-07, BR-14] Tải tệp gốc: thành viên Active VÀ (chủ file HOẶC đã được duyệt)."""
    with pool.connection() as connection:
        ensure_can_access(connection, group_id, user_id)
        file = dl_repo.get_file_for_download(connection, group_id, file_id, user_id)
        if file is None:
            raise AppError(404, "FILE_NOT_FOUND", "Không tìm thấy tài liệu.")
        if file["ownerId"] != user_id and not file["isApproved"]:
            raise AppError(
                403,
                "DOWNLOAD_NOT_APPROVED",
                "Bạn chưa được chủ tài liệu duyệt cho phép tải tệp gốc.",
            )
        repository.create_audit_log(
            connection,
            user_id,
            "FILE_DOWNLOADED",
            file_id,
            json.dumps({"groupId": group_id, "fileName": file["fileName"]}),
        )
    content = storage.fetch_private_file(file["storageKey"], PurePath(file["fileName"]).suffix)
    return content, file["mimeType"], file["fileName"]
