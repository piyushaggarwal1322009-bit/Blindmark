import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth import ADMIN_API_KEY
from app.database import Base, get_db
from app.main import app
from app.models import Campaign, CampaignSubmission, Community
from app.routers import campaigns


@pytest.fixture
def gateway_client(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine)

    def override_get_db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    monkeypatch.setattr(campaigns, "collect_and_release", lambda db, campaign: None)
    with TestClient(app) as client:
        yield client, Session
    app.dependency_overrides.pop(get_db, None)
    Base.metadata.drop_all(bind=engine)


def create_campaign(client, minimum=3):
    community = client.post(
        "/api/communities",
        json={"name": f"Test {uuid.uuid4()}", "description": "test"},
        headers={"X-API-Key": ADMIN_API_KEY},
    ).json()
    return client.post(
        "/api/campaigns",
        json={
            "community_id": community["id"],
            "title": "Private benchmark",
            "category": "Compensation",
            "bucket_configuration": ["A", "B", "C"],
            "minimum_participants": minimum,
        },
        headers={"X-API-Key": ADMIN_API_KEY},
    ).json()


def test_submission_gateway_accepts_encoded_share_contract(gateway_client, monkeypatch):
    client, Session = gateway_client
    campaign = create_campaign(client)
    token = "t" * 32

    def fake_submit(db, campaign, payload):
        record = CampaignSubmission(campaign_id=campaign.id, report_id=payload.report_id, token_nullifier="n" * 64, state="accepted")
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    monkeypatch.setattr(campaigns, "submit_campaign_report", fake_submit)
    response = client.post(
        f"/api/campaigns/{campaign['id']}/submissions",
        json={"token": token, "report_id": "report-test", "nonce": "nonce", "public_share": "public", "leader_input_share": "leader", "helper_input_share": "helper"},
    )
    assert response.status_code == 201
    assert response.json() == {"campaign_id": campaign["id"], "report_id": "report-test", "state": "accepted"}


def test_submission_gateway_rejects_unknown_campaign(gateway_client):
    client, _ = gateway_client
    response = client.post(
        "/api/campaigns/missing/submissions",
        json={"token": "t" * 32, "report_id": "report-test", "nonce": "nonce", "public_share": "public", "leader_input_share": "leader", "helper_input_share": "helper"},
    )
    assert response.status_code == 404


def test_campaign_status_counts_only_accepted_reports(gateway_client):
    client, Session = gateway_client
    campaign = create_campaign(client)
    db = Session()
    db.add(CampaignSubmission(campaign_id=campaign["id"], report_id="accepted", token_nullifier="a" * 64, state="accepted"))
    db.add(CampaignSubmission(campaign_id=campaign["id"], report_id="failed", token_nullifier="b" * 64, state="failed"))
    db.commit()
    db.close()

    response = client.get(f"/api/campaigns/{campaign['id']}/status")
    assert response.status_code == 200
    assert response.json()["participant_count"] == 1
    assert response.json()["threshold_reached"] is False
