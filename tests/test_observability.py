from fastapi.testclient import TestClient

from app.main import app


def test_requests_receive_correlation_id():
    with TestClient(app) as client:
        response = client.get("/healthz", headers={"X-Request-ID": "test-request-123"})
    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "test-request-123"


def test_requests_get_generated_correlation_id():
    with TestClient(app) as client:
        response = client.get("/healthz")
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]
