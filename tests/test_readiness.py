from fastapi.testclient import TestClient

from app.main import app


def test_readiness_reports_database_reachable():
    with TestClient(app) as client:
        response = client.get("/readyz")
    assert response.status_code == 200
    assert response.json()["status"] == "ready"
    assert response.json()["database"] == "reachable"
