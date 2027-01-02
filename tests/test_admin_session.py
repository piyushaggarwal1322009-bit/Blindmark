import uuid

from fastapi.testclient import TestClient
from fastapi import HTTPException
from starlette.requests import Request

from app.auth import ADMIN_API_KEY
from app.database import Base, engine
from app.main import app
from app.routers import admin as admin_router
from app.auth import require_admin


def test_admin_session_cookie_requires_csrf_for_mutations(monkeypatch):
    monkeypatch.setattr(admin_router, "record_audit", lambda *args, **kwargs: None)
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as client:
        login = client.post("/api/admin/session", json={"api_key": ADMIN_API_KEY})
        assert login.status_code == 200
        payload = login.json()
        assert payload["authenticated"] is True
        assert "blindmark_admin_session" in login.cookies

        cookie = login.cookies["blindmark_admin_session"]
        request = Request({"type": "http", "headers": []})
        try:
            require_admin(request, session_cookie=cookie, x_csrf_token=None)
            raise AssertionError("Missing CSRF token was accepted")
        except HTTPException as error:
            assert error.status_code == 403
        principal = require_admin(request, session_cookie=cookie, x_csrf_token=payload["csrf_token"])
        assert principal.role == "admin"

        logout = client.delete("/api/admin/session")
        assert logout.status_code == 204

