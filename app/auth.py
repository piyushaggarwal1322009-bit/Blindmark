import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Optional
from fastapi import Cookie, Header, HTTPException, Request, Response, status, Depends
from pydantic import BaseModel

# For development / internal service authorization
# In production, keys/tokens should be loaded from secure secrets management
ADMIN_API_KEY = os.getenv("BLINDMARK_ADMIN_API_KEY", "dev-admin-secret-key-blindmark")
AGGREGATOR_API_KEY = os.getenv("BLINDMARK_AGGREGATOR_API_KEY", "dev-aggregator-secret-key-blindmark")
ADMIN_SESSION_SECRET = os.getenv("BLINDMARK_ADMIN_SESSION_SECRET", "dev-admin-session-secret-change-me")
ADMIN_SESSION_COOKIE = "blindmark_admin_session"
ADMIN_SESSION_TTL_SECONDS = 60 * 60
_rate_limit_buckets: dict[str, deque[float]] = defaultdict(deque)
_rate_limit_lock = Lock()

class AuthPrincipal(BaseModel):
    role: str
    identifier: str


def _encode(value: dict) -> str:
    body = base64.urlsafe_b64encode(json.dumps(value, separators=(",", ":")).encode()).decode().rstrip("=")
    signature = hmac.new(ADMIN_SESSION_SECRET.encode(), body.encode(), hashlib.sha256).hexdigest()
    return f"{body}.{signature}"


def _decode(value: str) -> Optional[dict]:
    try:
        body, signature = value.rsplit(".", 1)
        expected = hmac.new(ADMIN_SESSION_SECRET.encode(), body.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except (ValueError, TypeError, json.JSONDecodeError, UnicodeDecodeError):
        return None


def create_admin_session() -> tuple[str, str, int]:
    now = int(time.time())
    csrf_token = secrets.token_urlsafe(32)
    expires_at = now + ADMIN_SESSION_TTL_SECONDS
    return _encode({"sub": "admin-user", "exp": expires_at, "csrf": hashlib.sha256(csrf_token.encode()).hexdigest()}), csrf_token, expires_at


def set_admin_session(response: Response, session_cookie: str) -> None:
    response.set_cookie(ADMIN_SESSION_COOKIE, session_cookie, max_age=ADMIN_SESSION_TTL_SECONDS, httponly=True, secure=os.getenv("BLINDMARK_ENV") in {"production", "staging"}, samesite="lax", path="/")


def clear_admin_session(response: Response) -> None:
    response.delete_cookie(ADMIN_SESSION_COOKIE, path="/")


def enforce_rate_limit(key: str, limit: int, window_seconds: int) -> None:
    """Process-local limiter for development; use a shared store in multi-instance production."""
    now = time.time()
    with _rate_limit_lock:
        bucket = _rate_limit_buckets[key]
        while bucket and bucket[0] <= now - window_seconds:
            bucket.popleft()
        if len(bucket) >= limit:
            retry_after = max(1, int(window_seconds - (now - bucket[0])))
            raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many requests; try again later.", headers={"Retry-After": str(retry_after)})
        bucket.append(now)

def require_admin(
    request: Request,
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
    x_csrf_token: Optional[str] = Header(None, alias="X-CSRF-Token"),
    session_cookie: Optional[str] = Cookie(None, alias=ADMIN_SESSION_COOKIE),
) -> AuthPrincipal:
    """
    Enforces administrative authentication for sensitive management endpoints:
    - Community creation
    - Campaign creation
    - Participant eligibility enrollment
    """
    if x_api_key == ADMIN_API_KEY:
        return AuthPrincipal(role="admin", identifier="admin-user")
    if session_cookie:
        payload = _decode(session_cookie)
        expected_csrf = hashlib.sha256((x_csrf_token or "").encode()).hexdigest()
        if payload and x_csrf_token and hmac.compare_digest(payload.get("csrf", ""), expected_csrf):
            return AuthPrincipal(role="admin", identifier=str(payload.get("sub", "admin-user")))
    if not x_api_key and not session_cookie:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing required authentication credential (X-API-Key header required)."
        )
    if x_api_key != ADMIN_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
        detail="Forbidden: invalid or expired admin session."
        )
    return AuthPrincipal(role="admin", identifier="admin-user")

def require_aggregator(x_service_key: Optional[str] = Header(None, alias="X-Service-Key")) -> AuthPrincipal:
    """
    Enforces trusted service-to-service authentication for MPC aggregators:
    - Result evaluation & publication
    """
    if not x_service_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing required service authentication credential (X-Service-Key header required)."
        )
    if x_service_key != AGGREGATOR_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Caller is not an authorized aggregation service."
        )
    return AuthPrincipal(role="aggregator", identifier="aggregator-service")
