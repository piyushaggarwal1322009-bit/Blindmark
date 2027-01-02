import json
import os
import urllib.error
import urllib.request
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.models import Campaign, CampaignSubmission, CampaignToken
from app.services.token_service import hash_token, redeem_campaign_token
from app.services.mtls import tls_context_for_url


@dataclass
class SubmissionPayload:
    token: str
    report_id: str
    nonce: str
    public_share: str
    leader_input_share: str
    helper_input_share: str


def _post(url: str, body: dict) -> dict:
    request = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-Service-Key": os.getenv("BLINDMARK_AGGREGATOR_API_KEY", "dev-aggregator-secret-key-blindmark"),
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=5, context=tls_context_for_url(url)) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Aggregator rejected submission ({error.code}): {detail}") from error
    except (urllib.error.URLError, TimeoutError) as error:
        raise RuntimeError("Aggregator service is unavailable") from error


def submit_campaign_report(db: Session, campaign: Campaign, payload: SubmissionPayload) -> CampaignSubmission:
    if not payload.report_id or len(payload.report_id) > 128 or not all(c.isalnum() or c in "-_" for c in payload.report_id):
        raise ValueError("Invalid report_id")
    if not all(payload.__dict__[field] for field in ("nonce", "public_share", "leader_input_share", "helper_input_share")):
        raise ValueError("Encoded report fields are required")

    token_nullifier = hash_token(payload.token)
    existing = db.query(CampaignSubmission).filter(CampaignSubmission.token_nullifier == token_nullifier).first()
    if existing:
        raise ValueError("This campaign token has already submitted a report")

    # Redeem atomically before forwarding. A failed forwarding attempt is recorded as
    # failed and requires operator recovery; it can never be silently replayed.
    try:
        redeem_campaign_token(db, campaign.id, payload.token)
    except ValueError as error:
        raise ValueError(str(error)) from error

    submission = CampaignSubmission(campaign_id=campaign.id, report_id=payload.report_id, token_nullifier=token_nullifier, state="forwarding")
    db.add(submission)
    db.flush()

    base_leader = os.getenv("BLINDMARK_LEADER_URL", "http://127.0.0.1:8001").rstrip("/")
    base_helper = os.getenv("BLINDMARK_HELPER_URL", "http://127.0.0.1:8002").rstrip("/")
    task = campaign.id
    report_base = f"/tasks/{task}/reports"
    common = {"report_id": payload.report_id, "nonce": payload.nonce, "public_share": payload.public_share}
    try:
        helper = _post(f"{base_helper}{report_base}/1", {**common, "input_share": payload.helper_input_share})
        _post(f"{base_leader}{report_base}/0", {**common, "input_share": payload.leader_input_share})
        leader = _post(f"{base_leader}{report_base}/{payload.report_id}/helper-verifier", {"report_id": payload.report_id, "verifier_share": helper["verifier_share"]})
        _post(f"{base_helper}{report_base}/{payload.report_id}/verify", {"report_id": payload.report_id, "verifier_message": leader["verifier_message"]})
    except (RuntimeError, KeyError) as error:
        submission.state = "failed"
        db.commit()
        raise ValueError(str(error)) from error

    submission.state = "accepted"
    db.commit()
    db.refresh(submission)
    return submission
