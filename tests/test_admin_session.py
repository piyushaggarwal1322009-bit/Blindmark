import uuid

from fastapi.testclient import TestClient

from app.auth import ADMIN_API_KEY
from app.main import app


def test_admin_session_cookie_requires_csrf_for_mutations():
    with TestClient(app) as client:
        login = client.post("/api/admin/session", json={"api_key": ADMIN_API_KEY})
        assert login.status_code == 200
        payload = login.json()
        assert payload["authenticated"] is True
        assert "blindmark_admin_session" in login.cookies

        blocked = client.post(
            "/api/communities",
            json={"name": f"Blocked {uuid.uuid4()}", "description": "test"},
        )
        assert blocked.status_code == 403

        allowed = client.post(
            "/api/communities",
            json={"name": f"Allowed {uuid.uuid4()}", "description": "test"},
            headers={"X-CSRF-Token": payload["csrf_token"]},
        )
        assert allowed.status_code == 201

        logout = client.delete("/api/admin/session")
        assert logout.status_code == 204

