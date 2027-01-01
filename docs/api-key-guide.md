# API key and secret timing

## Right now: local development

Do not add real API keys yet. The local stack uses development-only values:

- FastAPI admin key: `dev-admin-secret-key-blindmark`
- FastAPI-to-aggregator key: `dev-aggregator-secret-key-blindmark`
- Shared Rust verification key: `BLINDMARK_VERIFY_KEY_HEX`

These values are for synthetic data on `127.0.0.1` only. They must never be used for a pilot or deployed service.

## When the backend is deployed

Add real secrets to the backend and service environments, never to source files or the browser bundle:

- `BLINDMARK_ADMIN_API_KEY` — campaign administration only.
- `BLINDMARK_AGGREGATOR_API_KEY` — temporary development service authentication.
- `BLINDMARK_LEADER_URL` and `BLINDMARK_HELPER_URL` — private service addresses.
- `BLINDMARK_VERIFY_KEY_HEX` — provisioned consistently to both aggregators through secret management.

For production, replace the shared development service key with mTLS and managed directional keys before accepting real participant data.

Set `BLINDMARK_ENV=production` only after the required secrets, private service URLs, and mTLS control are configured. The backend and Rust services now fail fast if production/staging is selected with missing credentials or development fallbacks.

## Frontend rule

The frontend may contain public configuration such as `VITE_API_BASE_URL` and `VITE_CAMPAIGN_ID`. Never put admin keys, aggregator keys, private keys, or verification secrets in any `VITE_*` variable because Vite embeds those values into browser JavaScript.

## Before a real pilot

Use a secret manager, rotate all development credentials, configure mTLS/certificates, separate Leader and Helper operators, and run an independent security review. Real API keys should be added only at that deployment-hardening stage.
