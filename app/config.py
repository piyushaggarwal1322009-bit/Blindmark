import os
from pathlib import Path


def validate_runtime_config() -> None:
    """Fail closed when production is selected with development fallbacks."""
    environment = os.getenv("BLINDMARK_ENV", "development").lower()
    if environment not in {"production", "staging"}:
        return

    required = {
        "BLINDMARK_ADMIN_API_KEY": os.getenv("BLINDMARK_ADMIN_API_KEY"),
        "BLINDMARK_AGGREGATOR_API_KEY": os.getenv("BLINDMARK_AGGREGATOR_API_KEY"),
        "BLINDMARK_LEADER_URL": os.getenv("BLINDMARK_LEADER_URL"),
        "BLINDMARK_HELPER_URL": os.getenv("BLINDMARK_HELPER_URL"),
        "BLINDMARK_VERIFY_KEY_HEX": os.getenv("BLINDMARK_VERIFY_KEY_HEX"),
        "BLINDMARK_ADMIN_SESSION_SECRET": os.getenv("BLINDMARK_ADMIN_SESSION_SECRET"),
    }
    missing = [name for name, value in required.items() if not value]
    if missing:
        raise RuntimeError(f"Production configuration is incomplete; missing: {', '.join(missing)}")
    if any(value.startswith("dev-") for value in required.values() if value):
        raise RuntimeError("Production configuration cannot use development fallback credentials")
    if os.getenv("BLINDMARK_REQUIRE_MTLS", "false").lower() != "true":
        raise RuntimeError("Production requires BLINDMARK_REQUIRE_MTLS=true")

    mtls_files = {
        "BLINDMARK_MTLS_CA_FILE": os.getenv("BLINDMARK_MTLS_CA_FILE"),
        "BLINDMARK_MTLS_CERT_FILE": os.getenv("BLINDMARK_MTLS_CERT_FILE"),
        "BLINDMARK_MTLS_KEY_FILE": os.getenv("BLINDMARK_MTLS_KEY_FILE"),
    }
    missing_mtls = [name for name, value in mtls_files.items() if not value]
    if missing_mtls:
        raise RuntimeError(f"mTLS configuration is incomplete; missing: {', '.join(missing_mtls)}")
    absent_mtls = [name for name, value in mtls_files.items() if not Path(value).is_file()]
    if absent_mtls:
        raise RuntimeError(f"mTLS certificate files are not present: {', '.join(absent_mtls)}")
