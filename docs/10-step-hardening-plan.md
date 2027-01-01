# Ten-step hardening plan

1. Keep production configuration fail-closed.
2. Test production configuration validation.
3. Scan source files for credential material.
4. Run backend, Rust, and frontend verification from one script.
5. Keep local development credentials in `.env.example` only.
6. Add mTLS transport between the gateway and aggregators.
7. Replace shared development service keys with directional managed keys.
8. Add durable replay/recovery and failed-submission reconciliation.
9. Add audited differential-privacy noise before release.
10. Complete independent security review and deployment rehearsal.

Steps 1–5 are implemented. Steps 6–10 remain production blockers.
