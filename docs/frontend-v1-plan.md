# BlindMark Frontend v1

## Product focus

The first production-facing frontend is a participant experience for private group benchmarks. It will not present simulated infrastructure, journal, node, or security metrics.

## First user journey

1. Open a campaign link.
2. Read what is collected and what is not collected.
3. Enter one value and submit it.
4. The browser prepares a private submission.
5. Return to see whether the campaign reached its release threshold.

## Initial screens

- Campaign landing / explanation
- Private value submission
- Submission confirmation
- Campaign status and aggregate result

## Backend contract needed before live wiring

- `GET /api/campaigns/{campaign_id}`
- `POST /api/campaigns/{campaign_id}/tokens/issue`
- `POST /api/campaigns/{campaign_id}/reports`
- `GET /api/campaigns/{campaign_id}/status`
- `GET /api/campaigns/{campaign_id}/results`

The campaign status endpoint now reports only the count of redeemed one-time tokens, the configured threshold, and whether released results exist. It does not expose individual values or shares.

The existing Rust `HistogramClient` is now compiled to WebAssembly and loaded by the frontend. Selecting a bucket creates the Leader and Helper shares locally in the browser. Network delivery is intentionally still disabled until authenticated aggregator routes are available.

The Rust services now expose the staged exchange routes under `/tasks/{task_id}/reports/{aggregator_id}` plus `/helper-verifier` and `/verify`. The frontend has an opt-in local Vite proxy for this exchange; it keeps the development service key on the dev server. A production deployment must replace this with an authenticated submission gateway.

The FastAPI gateway now accepts a one-time campaign token plus the browser-generated shares at `POST /api/campaigns/{campaign_id}/submissions`. It forwards the staged exchange and stores only accepted report metadata. Failed forwarding is marked for operator recovery; it is never silently replayed.

The UI will use explicit loading, error, and unavailable states until these contracts are implemented. Demo records will not be presented as live service state.

## Visual direction

Quiet, clear, privacy-first, and mobile-friendly. The primary action should always be obvious.
