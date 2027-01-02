import pytest

from app.services.mtls import tls_context_for_url


def test_local_http_does_not_require_tls(monkeypatch):
    monkeypatch.delenv("BLINDMARK_MTLS_CA_FILE", raising=False)
    monkeypatch.delenv("BLINDMARK_MTLS_CERT_FILE", raising=False)
    monkeypatch.delenv("BLINDMARK_MTLS_KEY_FILE", raising=False)
    assert tls_context_for_url("http://leader:8001") is None


def test_https_requires_complete_client_certificate_config(monkeypatch):
    monkeypatch.delenv("BLINDMARK_MTLS_CA_FILE", raising=False)
    monkeypatch.delenv("BLINDMARK_MTLS_CERT_FILE", raising=False)
    monkeypatch.delenv("BLINDMARK_MTLS_KEY_FILE", raising=False)
    with pytest.raises(RuntimeError, match="configuration is incomplete"):
        tls_context_for_url("https://leader-mtls:8443")
