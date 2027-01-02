import json
import os
import urllib.error
import urllib.request
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import AggregationResult, Campaign, CampaignSubmission
from app.services.release_policy import DevelopmentReleasePolicy
from app.services.mtls import tls_context_for_url


def _request(url: str, method: str = "GET", body: dict | None = None) -> dict:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    request = urllib.request.Request(
        url,
        data=data,
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
            "X-Service-Key": os.getenv("BLINDMARK_AGGREGATOR_API_KEY", "dev-aggregator-secret-key-blindmark"),
        },
        method=method,
    )
    try:
        with urllib.request.urlopen(request, timeout=5, context=tls_context_for_url(url)) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Aggregator collection failed ({error.code}): {detail}") from error
    except (urllib.error.URLError, TimeoutError) as error:
        raise RuntimeError("Aggregator service is unavailable") from error


def collect_histogram(campaign_id: str) -> tuple[list[int], int]:
    leader_url = os.getenv("BLINDMARK_LEADER_URL", "http://127.0.0.1:8001").rstrip("/")
    helper_url = os.getenv("BLINDMARK_HELPER_URL", "http://127.0.0.1:8002").rstrip("/")
    path = f"/tasks/{campaign_id}/aggregate"
    helper = _request(f"{helper_url}{path}")
    leader = _request(
        f"{leader_url}/tasks/{campaign_id}/collect",
        method="POST",
        body={"helper_share": helper["aggregate_share"], "report_count": helper["report_count"]},
    )
    return [int(value) for value in leader["histogram"]], int(leader["report_count"])


def collect_and_release(db: Session, campaign: Campaign) -> AggregationResult | None:
    existing = db.query(AggregationResult).filter(
        AggregationResult.campaign_id == campaign.id,
        AggregationResult.release_status == "released",
    ).order_by(AggregationResult.created_at.desc()).first()
    if existing:
        return existing

    participant_count = db.query(CampaignSubmission).filter(
        CampaignSubmission.campaign_id == campaign.id,
        CampaignSubmission.state == "accepted",
    ).count()
    if participant_count < campaign.minimum_participants:
        return None

    histogram, report_count = collect_histogram(campaign.id)
    if report_count != participant_count:
        raise RuntimeError("Aggregator count does not match accepted campaign submissions")
    release_status, sanitized_histogram, message = DevelopmentReleasePolicy.evaluate_release(campaign, histogram, participant_count)
    result = AggregationResult(
        campaign_id=campaign.id,
        histogram=sanitized_histogram or [],
        participant_count=participant_count,
        release_status=release_status,
        released_at=datetime.now(timezone.utc) if release_status == "released" else None,
    )
    db.add(result)
    db.commit()
    db.refresh(result)
    return result
