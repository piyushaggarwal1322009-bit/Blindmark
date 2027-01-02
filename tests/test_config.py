import pytest

from app.config import validate_runtime_config


def test_development_configuration_allows_local_defaults(monkeypatch):
    monkeypatch.setenv("BLINDMARK_ENV", "development")
    validate_runtime_config()


def test_production_configuration_requires_all_secrets(monkeypatch):
    monkeypatch.setenv("BLINDMARK_ENV", "production")
    for name in ("BLINDMARK_ADMIN_API_KEY", "BLINDMARK_AGGREGATOR_API_KEY", "BLINDMARK_LEADER_URL", "BLINDMARK_HELPER_URL", "BLINDMARK_VERIFY_KEY_HEX", "BLINDMARK_REQUIRE_MTLS"):
        monkeypatch.delenv(name, raising=False)
    with pytest.raises(RuntimeError, match="Production configuration is incomplete"):
        validate_runtime_config()


def test_production_configuration_rejects_development_credentials(monkeypatch):
    monkeypatch.setenv("BLINDMARK_ENV", "production")
    monkeypatch.setenv("BLINDMARK_ADMIN_API_KEY", "dev-admin-secret-key-blindmark")
    monkeypatch.setenv("BLINDMARK_AGGREGATOR_API_KEY", "real-looking-service-key")
    monkeypatch.setenv("BLINDMARK_LEADER_URL", "https://leader.internal")
    monkeypatch.setenv("BLINDMARK_HELPER_URL", "https://helper.internal")
    monkeypatch.setenv("BLINDMARK_VERIFY_KEY_HEX", "0" * 64)
    monkeypatch.setenv("BLINDMARK_ADMIN_SESSION_SECRET", "s" * 64)
    monkeypatch.setenv("BLINDMARK_REQUIRE_MTLS", "true")
    with pytest.raises(RuntimeError, match="development fallback"):
        validate_runtime_config()


def test_production_configuration_requires_mtls(monkeypatch):
    monkeypatch.setenv("BLINDMARK_ENV", "production")
    monkeypatch.setenv("BLINDMARK_ADMIN_API_KEY", "a" * 32)
    monkeypatch.setenv("BLINDMARK_AGGREGATOR_API_KEY", "b" * 32)
    monkeypatch.setenv("BLINDMARK_LEADER_URL", "https://leader.internal")
    monkeypatch.setenv("BLINDMARK_HELPER_URL", "https://helper.internal")
    monkeypatch.setenv("BLINDMARK_VERIFY_KEY_HEX", "0" * 64)
    monkeypatch.setenv("BLINDMARK_ADMIN_SESSION_SECRET", "s" * 64)
    monkeypatch.setenv("BLINDMARK_REQUIRE_MTLS", "false")
    with pytest.raises(RuntimeError, match="BLINDMARK_REQUIRE_MTLS=true"):
        validate_runtime_config()
