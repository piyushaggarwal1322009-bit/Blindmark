# Production security audit

Run `scripts/check-production-config.ps1` in staging or production before deployment. It checks required configuration names, rejects development fallbacks and wildcard CORS, requires mTLS, requires HTTPS aggregator URLs, and verifies certificate files without printing secret values.

This configuration gate does not replace an independent security review. Before launch, also test certificate rejection, backup restoration, centralized rate limiting, dependency vulnerabilities, and the complete Vercel-to-HTTPS-gateway participant flow.
