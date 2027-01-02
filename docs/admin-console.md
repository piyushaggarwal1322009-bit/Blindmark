# Admin console

The participant frontend includes a lightweight operations view at `/?view=admin`.

It can:

- inspect public campaign status and released-result state;
- create a development community;
- create a development campaign;
- register a participant reference; and
- issue a one-time participant token.

The admin API key is entered at runtime, kept only in React memory, and is not written to local storage, source code, or build output. This is suitable for development and internal testing only. Production should put these actions behind an authenticated server-side admin session with HttpOnly cookies, CSRF protection, audit logging, rate limits, and a secret manager.

Admin logins and sensitive management actions are recorded as audit events without storing credentials or raw participant tokens. Development login limiting is process-local; a production deployment with multiple gateway instances should use a shared Redis-backed limiter.

## When to add API keys

Use disposable development keys while testing locally. Add real staging keys only after the deployment topology and mTLS configuration are working in a private staging environment. Add production keys last, through the deployment platform's secret manager; never place them in `VITE_*` variables or commit them to the repository.
