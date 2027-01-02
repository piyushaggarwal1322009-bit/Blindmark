# Development container stack

`deploy/docker-compose.dev.yml` mirrors the recommended topology locally:

- `frontend` serves the participant UI on `http://localhost:5173`.
- `gateway` serves FastAPI on `http://localhost:8000`.
- `leader` and `helper` run as separate Rust services on ports `8001` and `8002`.

This stack is development-only. The values in the Compose file are disposable test credentials, not API keys or certificates for deployment. The frontend submission switch is disabled until a campaign and token workflow is configured.

Run it from the repository root:

```powershell
docker compose -f deploy/docker-compose.dev.yml up --build
```

Stop it with `Ctrl+C`, then remove only the development containers with:

```powershell
docker compose -f deploy/docker-compose.dev.yml down
```

Before staging or production, replace the development environment block with secret-manager injected values and add mTLS certificates. Follow [the deployment checklist](deployment-checklist.md); do not commit those values.
