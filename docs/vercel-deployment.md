# Vercel frontend deployment

## When to deploy

The frontend can be deployed to Vercel now as a preview for UI review. Wait for production deployment until the backend is available at a public HTTPS URL, the production CORS origin is configured, and the staging participant flow has passed with real TLS certificates.

## Vercel project settings

Import the repository into Vercel. The root-level `vercel.json` builds the `frontend` directory and publishes its Vite output.

Set these environment variables in Vercel:

```text
VITE_API_BASE_URL=https://api.example.com
VITE_SUBMISSION_ENABLED=true
```

`VITE_CAMPAIGN_ID` is optional. Prefer participant invitation URLs such as `/?campaign=<campaign-id>` so one deployment can serve multiple campaigns.

Do not add admin API keys, database credentials, mTLS keys, or service secrets to Vercel `VITE_*` variables. Vite variables are public in the browser bundle.

## Backend requirements before production

- `BLINDMARK_CORS_ORIGINS` includes the exact Vercel domain.
- The API is served over HTTPS.
- `/healthz` and `/readyz` are reachable from the deployment environment.
- Participant submission works against the public gateway.
- The backend, Leader, and Helper remain private from the public internet.
