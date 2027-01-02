from typing import Optional
from sqlalchemy.orm import Session
from app.models import AuditEvent


def record_audit(db: Session, action: str, actor: str = "system", outcome: str = "success", ip_address: Optional[str] = None, metadata: Optional[dict] = None) -> None:
    """Record safe operational metadata; callers must not pass secrets or raw tokens."""
    db.add(AuditEvent(action=action, actor=actor, outcome=outcome, ip_address=ip_address, event_metadata=metadata or {}))
    db.commit()
