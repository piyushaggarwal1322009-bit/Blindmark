# Deployment readiness checklist

## Local development complete

- [x] FastAPI health endpoint responds.
- [x] Leader and Helper health endpoints respond.
- [x] Browser creates Prio3 shares in WASM.
- [x] Gateway accepts one-time tokens and forwards shares.
- [x] Threshold-triggered collection releases synthetic results.
- [x] Frontend refreshes live status and result state.
- [x] Repeatable local stack check passes via `scripts/check-local-stack.ps1`.

## Required before any real participant data

- [ ] Replace development service keys with a secret manager.
- [ ] Enable mTLS between gateway, Leader, Helper, and Collector.
- [ ] Give Leader and Helper separate infrastructure and operators.
- [ ] Provision directional keys with rotation and revocation procedures.
- [ ] Remove development fallback credentials from production configuration.
- [ ] Add authenticated gateway rate limits and audit logging.
- [ ] Define freshness, replay, retention, and recovery policies.
- [ ] Add differential-privacy noise through an audited provider.
- [ ] Run an independent security review.
- [ ] Perform a synthetic disaster-recovery exercise.

The frontend is ready for ordinary feature development, but production launch remains blocked until every item in the second section is reviewed and completed.
# Local Windows development

When Docker or Podman is unavailable, use `scripts/start-local-stack.ps1` to start FastAPI, Leader, Helper, and Vite natively. Use `scripts/stop-local-stack.ps1` to stop the processes listening on the BlindMark development ports.

## Database migrations

Development may create local tables automatically. Staging and production run `alembic upgrade head` from the gateway entrypoint before Uvicorn starts. For native Windows work, run `scripts/run-migrations.ps1 -DatabaseUrl <connection-string>` before starting the backend. Keep database credentials in the deployment secret manager.

Use `/healthz` for process liveness and `/readyz` for load-balancer readiness. The readiness endpoint returns HTTP 503 when the configured database cannot be reached.

