# Staging mTLS readiness

Development uses plain local HTTP. Staging and production must place the gateway, Leader, and Helper behind an mTLS-capable transport layer before accepting real data. The current Rust listener is a custom plain-TCP HTTP server, so this repository does not claim that mTLS is enforced by the Rust binary itself yet.

Before starting a staging or production deployment:

1. Issue a private CA and separate certificates for the gateway, Leader, and Helper from the organization’s certificate authority.
2. Mount the CA certificate, server certificate, and private key through the deployment platform’s secret mechanism. Do not commit them.
3. Set `BLINDMARK_REQUIRE_MTLS=true` and the three `BLINDMARK_MTLS_*_FILE` paths.
4. Run `scripts/check-mtls.ps1` during deployment readiness checks.
5. Configure the transport proxy or service mesh to require and verify client certificates for every gateway-to-aggregator connection.
6. Confirm that direct public access to Leader and Helper is blocked; only the gateway or mesh should reach them.

For disposable local certificates, run `scripts/generate-dev-mtls.ps1`. Never use those certificates outside development.

The application now fails closed in staging/production when the required certificate paths are missing or point to nonexistent files. `deploy/docker-compose.staging.yml` adds Caddy sidecars that require and verify the gateway client certificate before proxying to the private Rust listeners. Leader and Helper have no published host ports in this topology.

Start staging only after providing a certificate directory containing `ca.crt`, `gateway.crt`, `gateway.key`, `leader.crt`, `leader.key`, `helper.crt`, and `helper.key`:

```powershell
docker compose --env-file .env.staging -f deploy/docker-compose.staging.yml up --build
```

The certificate authority must include the service names used by the Caddy listeners (`leader-mtls` and `helper-mtls`) in the certificates’ SANs. The staging compose file deliberately contains no certificate material or real secrets.
