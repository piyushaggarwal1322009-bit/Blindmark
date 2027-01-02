# Operations runbook

## Health and readiness

- `/healthz` confirms the FastAPI process is responding.
- `/readyz` confirms the configured database is reachable.
- Leader and Helper expose `/health` for service checks.

## Correlation IDs

Every gateway response includes `X-Request-ID`. Clients may provide their own value; otherwise the gateway generates one. Logs include the request ID, method, path, status, and duration without logging participant values, tokens, or cryptographic shares.

## Backups

Run the native backup command before maintenance:

```powershell
scripts/backup-database.ps1 -DatabaseUrl $env:DATABASE_URL
```

The script supports local SQLite and PostgreSQL. Store generated backups outside the repository, encrypt them, restrict access, and periodically test restoration. Never commit the `backups` directory.

Verify a backup without touching the active database:

```powershell
scripts/verify-database-backup.ps1 -BackupPath .\backups\blindmark-<timestamp>.db
```

## Remaining production gates

Before real data is accepted, complete certificate-backed staging verification, centralized rate limiting, alert delivery, backup restoration testing, and an independent security review.

Run `scripts/verify-deployment.ps1` after deploying the frontend and API. It checks frontend HTTP status, API readiness, exact CORS origin configuration, and an optional campaign lookup.
