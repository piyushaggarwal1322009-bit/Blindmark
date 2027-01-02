# Dependency security

CI runs `pip-audit`, `npm audit --audit-level=high`, and `cargo audit` on dependency changes. A dependency finding should be triaged before merging; update the lockfile or pin a safe version where possible, and document accepted risks with an expiration date.
