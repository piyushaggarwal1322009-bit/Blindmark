import os
import ssl


def tls_context_for_url(url: str):
    """Return an mTLS client context for HTTPS aggregator URLs, or None for local HTTP."""
    if not url.lower().startswith("https://"):
        return None
    ca_file = os.getenv("BLINDMARK_MTLS_CA_FILE")
    cert_file = os.getenv("BLINDMARK_MTLS_CERT_FILE")
    key_file = os.getenv("BLINDMARK_MTLS_KEY_FILE")
    if not all((ca_file, cert_file, key_file)):
        raise RuntimeError("mTLS client certificate configuration is incomplete")
    context = ssl.create_default_context(cafile=ca_file)
    context.load_cert_chain(certfile=cert_file, keyfile=key_file)
    return context
