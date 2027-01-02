# Blindmark

Compare your numbers with your community, without anyone seeing yours.

## The problem

To know whether your internship stipend, freelance rate or rent is fair,
people have to share real numbers. Most sites ask you to simply trust them.

## The idea

Your browser splits your number into two random-looking pieces and sends
one piece to each of two independent servers. Each server adds up the
pieces it receives. Combining the two totals gives the group's real total,
but no server ever sees any individual number.

## Trust model

- Two independent operators run the servers. Your number stays private as
  long as at least one of them is honest.
- Results appear only after a minimum number of people have joined.
- Even group results can leak information in small groups, so we plan to
  add noise to the released results.

## Running locally

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Start the aggregators
In separate terminals (or background jobs), start the two services:
```bash
uvicorn aggregator.server:app --port 8001
uvicorn aggregator.server:app --port 8002
```

### 3. Submit values
```bash
python client/submit.py 52000
python client/submit.py 61000
python client/submit.py 48000
python client/submit.py 75000
```

### 4. Reveal the mean
```bash
python collector/reveal.py
```

## Status

Early prototype. The toy in `toy/` runs both servers in one script, so it
is NOT private yet. Do not use it with real data.

## Roadmap

- [x] Toy secret-sharing demo (`toy/secret_sharing.py`)
- [x] Two separate aggregator services
- [ ] Browser client
- [ ] Minimum group size and noise
- [ ] One person, one submission
- [ ] Threat model
- [ ] First community pilot

## License

See the `LICENSE` file.

## Secrets and API keys

See [`docs/api-key-guide.md`](docs/api-key-guide.md) for when to introduce development and production credentials. Do not put real secrets in the frontend or commit them to the repository.

See [`docs/deployment-checklist.md`](docs/deployment-checklist.md) before using real participant data.

See [`docs/operations.md`](docs/operations.md) for health checks, correlation IDs, backups, and production gates.

See [`docs/admin-console.md`](docs/admin-console.md) for the development admin console and credential boundary.

See [`docs/frontend-campaign-links.md`](docs/frontend-campaign-links.md) for participant invitation links.

Every push and pull request runs the backend tests, frontend production build, Rust tests, and a credential-pattern scan through [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

See [`docs/deployment-mtls.md`](docs/deployment-mtls.md) for staging certificate requirements and the current mTLS boundary.

See [`docs/vercel-deployment.md`](docs/vercel-deployment.md) for frontend preview and production deployment timing.

See [`docs/security-audit.md`](docs/security-audit.md) for the production configuration audit.

See [`docs/render-deployment.md`](docs/render-deployment.md) for the Render staging backend deployment.

Dependency vulnerability checks run in CI; see [`docs/dependency-security.md`](docs/dependency-security.md).

Weekly dependency update reports run through [`.github/workflows/dependency-update-check.yml`](.github/workflows/dependency-update-check.yml).

For Windows development without containers, run `scripts/start-local-stack.ps1` and stop the processes with `scripts/stop-local-stack.ps1`.

## Local container topology

The development container stack is documented in [docs/deployment-compose.md](docs/deployment-compose.md). It runs the frontend, FastAPI gateway, Leader, and Helper as separate services.

