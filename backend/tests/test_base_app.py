from fastapi.testclient import TestClient

from app.main import fastapi_app


def test_health_endpoint() -> None:
    with TestClient(fastapi_app) as client:
        res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_request_validation_error_returns_400_details() -> None:
    """Kiểm tra error_handler xử lý RequestValidationError không lỗi include_url."""
    with TestClient(fastapi_app) as client:
        res = client.post(
            "/api/auth/register",
            json={"email": "not-an-email", "full_name": "", "password": "123"},
        )
    assert res.status_code == 400
    body = res.json()
    assert body["success"] is False
    assert body["errorCode"] == "INVALID_REQUEST"
    assert isinstance(body["details"], list)
    assert len(body["details"]) >= 1
    assert {"field", "message", "type"} <= set(body["details"][0].keys())


def test_storage_upload_route_is_mounted_without_empty_path_error() -> None:
    """Kiểm tra POST /api/upload hoạt động và middleware từ chối file sai định dạng."""
    with TestClient(fastapi_app) as client:
        res = client.post(
            "/api/upload",
            files={"file": ("note.txt", b"hello", "text/plain")},
        )
    assert res.status_code == 400
    assert res.json()["success"] is False
