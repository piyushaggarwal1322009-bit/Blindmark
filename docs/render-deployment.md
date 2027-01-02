# Render staging deployment

`render.yaml` defines the FastAPI gateway and a managed PostgreSQL database. Before deploying, create the Leader/Helper services or mTLS proxy endpoints on a private network and set their HTTPS URLs in Render’s secret environment fields.

Required secret values:

- `BLINDMARK_ADMIN_API_KEY`
- `BLINDMARK_ADMIN_SESSION_SECRET`
- `BLINDMARK_AGGREGATOR_API_KEY`
- `BLINDMARK_VERIFY_KEY_HEX`
- `BLINDMARK_LEADER_URL`
- `BLINDMARK_HELPER_URL`
- `BLINDMARK_CORS_ORIGINS`

Do not commit these values. In Render, create a Blueprint from the repository, review the service plan and database plan, enter the secret fields, then deploy. Verify `/readyz` before connecting Vercel.
