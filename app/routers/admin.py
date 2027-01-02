from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from app.auth import ADMIN_API_KEY, clear_admin_session, create_admin_session, enforce_rate_limit, set_admin_session
from app.database import get_db
from app.schemas import AdminSessionRequest, AdminSessionResponse
from app.services.audit_service import record_audit

router = APIRouter(prefix="/api/admin", tags=["Admin"])

@router.post("/session", response_model=AdminSessionResponse)
def create_session(payload: AdminSessionRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    ip_address = request.client.host if request.client else None
    enforce_rate_limit(f"admin-login:{ip_address or 'unknown'}", 5, 300)
    if payload.api_key != ADMIN_API_KEY:
        record_audit(db, "admin.login", actor="anonymous", outcome="failure", ip_address=ip_address)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid administrative credentials.")
    cookie, csrf_token, expires_at = create_admin_session()
    set_admin_session(response, cookie)
    record_audit(db, "admin.login", actor="admin-user", ip_address=ip_address)
    return AdminSessionResponse(authenticated=True, csrf_token=csrf_token, expires_at=datetime.fromtimestamp(expires_at, timezone.utc))

@router.delete("/session", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(request: Request, response: Response, db: Session = Depends(get_db)):
    clear_admin_session(response)
    record_audit(db, "admin.logout", actor="admin-user", ip_address=request.client.host if request.client else None)
