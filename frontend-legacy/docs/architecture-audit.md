# BlindMark Phase 0 Repository and Product Architecture Audit

**Date:** 2026-11-14
**Phase:** 0 — audit only
**Status:** Findings and proposal for review; no runtime behavior or backend integration authorized by this report.

This audit reflects the current working tree, including uncommitted frontend edits. It distinguishes repository evidence from historical documentation and proposed product work. It does not claim that a required endpoint, service, schema, security control, or test result exists unless source or recorded verification supports that claim.

## Executive Findings

BlindMark currently consists of several related but not unified prototypes:

1. A Python FastAPI metadata/control-plane application for communities, campaigns, eligibility, one-time tokens, result evaluation, and released results.
2. A toy Python pair of in-memory share-summing HTTP handlers and a Python CLI demonstration.
3. An experimental Rust Phase 6C in-memory Prio3Histogram client/Leader/Helper/Collector protocol.
4. An experimental Rust Phase 6E HTTP service scaffold, canonical HMAC frame codec, local SQLite report/batch storage, and a separate inbound message journal.
5. A React/TypeScript Vite frontend with an operator-style demonstration workspace and a current uncommitted landing/onboarding route change.

There is **no existing customer job-processing platform**: no customer account/session model, tenant/workspace authorization, CSV upload/storage pipeline, job persistence/API, durable queue, scheduler, worker pool, CSV operation engine, result-file storage/download authorization, usage accounting, or account-deletion flow was found. There is also no actual backend job endpoint to connect the customer workspace to.

Two fundamental architecture questions block claims of a single “secure managed distributed data-processing platform”:

- The existing cryptographic design is for bounded Prio3Histogram benchmarking, not arbitrary CSV analysis/cleaning/transformation. General CSV processing may require workers to read raw customer data and therefore cannot inherit the existing secret-sharing privacy claim.
- Existing approved privacy documents rely on distinct Leader/Helper trust domains and non-collusion; the new fixed product definition says BlindMark manages all compute. Who can access worker inputs, keys, journals, and hosts must be reconciled before making privacy or operator-independence claims.

The current Rust journal and approved Phase 6F.2 security policies remain isolated and must not be bypassed or represented as deployed. The customer frontend should be a separate authorization boundary from the operator console, enforced by the backend rather than by route hiding.

## A. Existing Repository Architecture

| Area | Present repository contents | Current role/status |
|---|---|---|
| Python application | `app/`, `core/`, `alembic/` | FastAPI metadata, eligibility/token and result-release APIs, SQLAlchemy models, input validation, and an initial migration. |
| Toy aggregator path | `aggregator/server.py`, `client/submit.py`, `collector/reveal.py`, `toy/` | Local modular-arithmetic share demonstration. `aggregator/server.py` holds global in-memory totals and accepts integer shares; it is not the Rust VDAF service or production storage. |
| Rust Phase 6C | `experiments/phase_6c/` | Typed in-memory Prio3Histogram Client/Leader/Helper/Collector flow using Prio 0.18.1; no network deployment. |
| Rust Phase 6E | `experiments/phase_6e/` | Experimental std TCP/HTTP Leader/Helper scaffold, parser, route handlers, protocol/HMAC codec, SQLite storage, and isolated journal. |
| Rust Prio3 demo | `experiments/rust_prio3_demo/` | Separate prototype/demo crate. |
| Other experiments | `experiments/phase_6e/`, Python attack/demo scripts, `rust_environment_test/` | Research, attack demonstrations, test environment, and prototype material; not customer job services. |
| Frontend | `frontend/` | React 19, TypeScript, Vite, React Router, Recharts, Lucide, centralized demo fixtures, and a typed health-only API client. |
| Documentation/tests | `docs/`, `tests/`, Rust crate tests | Phase history, architecture, threat/privacy models, API/security proposals, and Python/Rust tests. |

The complete source-file inventory was inspected while excluding `.git`, `node_modules`, Rust `target`, build output, and cache trees. Local ignored SQLite files `blindmark.db` and `test_blindmark.db` are present; their contents were not inspected.

### Python FastAPI control plane

`app/main.py` creates SQLAlchemy tables at startup and mounts community/campaign routers plus `GET /healthz`. The configured default database is `sqlite:///./blindmark.db`. The schema contains `Community`, `Campaign`, `CampaignEligibility`, `CampaignToken`, and `AggregationResult`; it has no customer account/workspace, job, upload, worker attempt, result-file, or usage entity.

Implemented route families in `app/routers/` are:

- `GET /healthz`.
- `POST /api/communities` and `GET /api/communities/{community_id}`.
- `POST /api/campaigns`, `GET /api/campaigns`, `GET /api/campaigns/{campaign_id}`.
- Campaign eligibility registration, token issue, and token redemption.
- Aggregator-authenticated histogram evaluation and public released-result retrieval.

Admin and aggregator authentication are API-key checks with development fallback secrets in `app/auth.py`; there is no customer login/session, tenant principal, account API, or per-customer authorization model. The token service issues random bearer tokens and stores SHA-256 nullifiers; blind issuance/Privacy Pass is explicitly not implemented. `DevelopmentReleasePolicy` withholds below-threshold histograms. Its DP provider is optional and is not configured by the current route, so the route does not establish a differential-privacy guarantee.

### Python toy path

`aggregator/server.py` defines `/submit` and `/total` around process-global `total` and `count`. `client/submit.py` splits integer inputs modulo $2^{61}-1$ and submits each share to two HTTP addresses; `collector/reveal.py` reads and recombines totals into a mean. This path has no customer/job model, durable state, authentication, TLS, tenant isolation, or VDAF proof verification and is explicitly a toy, not a basis for a customer upload workflow.

## B. Existing Frontend Architecture

The committed frontend is a Vite React/TypeScript application. It contains:

- A responsive dark operator shell and seven operator views: Overview, Tasks, Nodes, Message Journal, Activity, Security, and Settings.
- Centralized demonstration records in `frontend/src/data/demo.ts`; each item is marked as demo data.
- Typed frontend models and a typed API adapter whose only live operation is an optional `GET /healthz` check to the confirmed FastAPI app.
- Task creation held in frontend page state only. It does not submit a task to a backend.
- Demo node, journal, activity, and security pages; none polls or reads live Rust aggregator state.
- Local Vitest utility tests; these do not constitute backend integration tests.

Current uncommitted user changes alter `App.tsx`, `main.tsx`, `components/Shell.tsx`, `pages/Overview.tsx`, and `styles.css`, and add `pages/Landing.tsx`. The working version routes a landing/onboarding page at `/` and the existing operator shell under `/workspace`. Landing content describes the experimental benchmarking prototype; its interactive share/threshold graphic is illustrative, not cryptographic. The onboarding choice is written to browser `localStorage` as `blindmark-local-interest`; it is not a credential. The operator shell has no authentication or authorization guard, so moving it to `/workspace` is not a security boundary.

There is no Customer Dashboard, New Job upload workflow, My Jobs, customer Results download, Usage, or Account experience yet. The current uncommitted frontend edits were not re-tested during this Phase 0 audit. Their status and content were preserved; no frontend source was modified by this audit.

## C. Existing Rust Backend Architecture

### Phase 6C: in-memory Prio3 flow

`experiments/phase_6c/` implements typed protocol messages and an in-memory transport between a client, Leader, Helper, and Collector. The client maps a bucket index to Prio3Histogram shares; Leader and Helper independently call `verify_init` and `verify_next`, then accumulate their own aggregate shares. The collector checks aggregator identities/report counts and calls `unshard`.

This is a prototype path for a fixed 12-bucket histogram. It is not a general CSV engine, job scheduler, storage service, web API, authentication system, or production DAP deployment. Phase 6A documentation contains historical field/parameter language that does not always match the current Phase 6C source; reconcile protocol documentation before using it as a new customer-job contract.

### Phase 6E: HTTP scaffold and isolated libraries

`experiments/phase_6e/src/main.rs` selects one role and starts a std `TcpListener` service on `127.0.0.1:8001` (Leader) or `127.0.0.1:8002` (Helper). It generates a fresh random Prio verification key on every process start. The service state is process-local and does not initialize its SQLite storage or journal.

The routes are:

- `GET /health` (public liveness response).
- `GET /tasks/{task_id}/status` (gated by the shared hardcoded development service key).
- `POST /tasks/{task_id}/reports/{agg_id}` (validates route role, task ID, non-empty body and size, then intentionally returns `501 Not Implemented`; no VDAF report is decoded or accumulated).

The custom parser now preserves binary request bodies, bounds headers/count and body size, validates HTTP/1.1 request lines, rejects duplicate headers and Transfer-Encoding, requires Content-Length for POST, and rejects truncation and prefetched surplus bytes. It does not wait for EOF to detect surplus bytes arriving after the declared body. The separate Phase 6F.2 independent parser gate is still open; hardened parsing does not enable routes.

`experiments/phase_6e/src/protocol.rs` implements canonical binary message-body encoding and HMAC-SHA256 frame signing/verification with fixed domain separation, key version, IDs, sequence and timestamps. The caller supplies the key and expected key version. There is no key provisioning/rotation/revocation, sender-to-credential binding, freshness/sequence enforcement, network coordination, or HMAC route integration.

## D. Existing Storage and Database

| Store | Implemented schema/use | Important limits |
|---|---|---|
| FastAPI SQLAlchemy DB | Communities, campaigns, eligibility, token nullifiers, aggregation results; SQLite by default, configurable via `DATABASE_URL`; an Alembic initial migration exists. | No customer/tenant/job/upload/result-file/usage schema. FastAPI calls `Base.metadata.create_all()` at startup. No private file/object storage or job retention policy. |
| Phase 6F.1 Rust `storage::Database` | Separate local SQLite report/staged-share/committed-share/batch/checkpoint schema; WAL, `synchronous = FULL`, foreign keys; `commit_report` transaction; prototype XOR aggregate reconstruction. | Not initialized by Phase 6E services. Uses integer IDs and local report/batch semantics. XOR is explicitly not real Prio3 aggregation. No customer jobs, files, download authorization, or distributed transaction. |
| Phase 6F.2 `CoordinationJournal` | Separate file-backed `inbound_messages` journal; WAL + `FULL`; pending/processed/rejected states; digest consistency checks, exact duplicate/conflict handling, and callback-free processing. | No HTTP route integration; no accepted-identity unique database constraint; no approved sequence/freshness enforcement or retention/cleanup implementation; no verified backup/rollback controls; SHA-256 metadata does not authenticate a coherent rewrite; no HMAC recovery-verification claim. |
| Toy aggregators | Python process-global in-memory integer totals. | No durability or security boundary. |

The journal transaction escape JSA-01 is resolved in code and regression-tested. JSA-02 remains an implementation gap under the now-approved identity policy: the current journal index is non-unique. JSA-03 recovery authenticity remains unestablished. Approved Phase 6F.2 decisions A–H are design requirements, not implemented product infrastructure. Do not modify the approved policy document as part of the customer UI phase.

## E. Existing Protocol and Communication

- Root Python toy flow: HTTP JSON integer shares, not the Rust Prio VDAF protocol.
- Phase 6C: `Prio3Histogram` fixed-bucket cryptographic workflow over in-memory typed messages; no network transport.
- Phase 6E: separate localhost plaintext HTTP listeners with development key gating only for task status. Report ingestion returns 501. No TLS/mTLS, authenticated IPC, proxy assertions, durable route processing, or actual inter-service HTTP client exists.
- Phase 6E canonical HMAC codec: byte encoding and test vectors exist. HMAC authenticates covered bytes relative to key holders; it does not encrypt data, prove a unique sender, prove proxy traversal, or provide non-repudiation.
- Phase 6F.2 proxy/mTLS/IPC architecture and A–H policy decisions are documents only. Reverse Helper-to-Leader communication is approved disabled initially. Coordination routes remain disabled until all security gates are implemented and independently verified.

Some earlier Phase 6E security and API documents are historical snapshots, not current behavior. In particular, the earlier claim that report ingestion returns `202 Accepted` and the single-thread/no-timeout finding were superseded: current source returns `501 Not Implemented`, and later remediation records bounded connection admission, socket timeouts, and parser hardening with tests. The independent parser/security gate and route-enablement conditions remain open; the later remediation does not establish production readiness.

The root README and some historical API documents describe older prototype behavior and are not authoritative over current source. For example, `docs/phase-6e-api-implementation.md` documents a 202 response for ingestion, whereas current `routes.rs` correctly returns 501; Phase 6F2 review documents also preserve older parser findings that were later partially remediated. Treat source plus dated remediation evidence as current and retain old docs as history.

## F. Existing Tests and Verification Evidence

### Tests present

- Python: `tests/test_backend_api.py` contains 16 API tests (admin authorization, campaigns, eligibility, token issue/redeem/replay/concurrency, and result validation/release); `tests/test_validation.py` contains 4 bucket validation tests.
- Phase 6C Rust: 11 integration tests are recorded in the implementation report for valid/invalid bucket inputs, independent verification, duplicate handling, target validation, proof tampering, and report-count mismatch.
- Separate Rust Prio3 demo: `experiments/rust_prio3_demo/tests/prio3_tests.rs` contains 5 prototype tests.
- Phase 6E Rust suites: health/service + parser, journal, protocol, and storage integration tests. The last recorded offline full-suite result is 56 passed: 20 health/service, 5 HTTP parser, 10 journal, 7 protocol, and 14 storage. This baseline predates the current uncommitted frontend-only changes; Rust source is unchanged in the current worktree.
- Frontend: `frontend/src/utils.test.ts` contains 6 utility/journal filter-sort-fixture tests. The frontend's user-modified route and style files have not been verified during this Phase 0 audit.

### Capability distinctions

- **Implemented and tested (prototype scope):** Phase 6C in-memory Prio3 flow; Phase 6E canonical/HMAC codec; parser hardening subset; local Phase 6F.1 report/batch transaction checks; isolated Phase 6F.2 journal and JSA-01 regressions; FastAPI campaign/token/result unit-test coverage.
- **Implemented but not product-integrated:** SQLite schemas, journal, protocol codec, and Rust services are not wired into the FastAPI application or a customer job path.
- **Designed but not implemented:** Phase 6F.2 proxies, mTLS, IPC identity, key lifecycle, durable distributed recovery, and policy A–H enforcement.
- **Proposed future work:** customer accounts, CSV uploads/operations, durable jobs, queue/scheduler, isolated workers, results storage/download, usage, and customer app pages.
- **Unknown/unverified:** deployment topology, independent operator/admin separation, actual file permissions/backups, key custody, production privacy properties, CORS/session/CSRF behavior, production data retention, and any live job performance/capacity.

No tests or builds were executed in this Phase 0 audit. Existing recorded test results above are historical evidence, not a claim that the current uncommitted frontend edits passed.

## G. Current Branch and Working Tree

At audit start:

- Branch: `feature/phase-6b-rust-prio3-prototype`.
- HEAD: `84ccc43` (`chore: checkpoint Phase 6F.2 and frontend work`), matching `origin/feature/phase-6b-rust-prio3-prototype` at that inspection.
- No staged changes; the tracked changes below and untracked files were present before this audit.

Modified tracked files:

- `frontend/src/App.tsx`
- `frontend/src/components/Shell.tsx`
- `frontend/src/main.tsx`
- `frontend/src/pages/Overview.tsx`
- `frontend/src/styles.css`

Untracked frontend file:

- `frontend/docs/architecture-audit.md` (already present as an untracked draft at audit start; updated in place for this deliverable)
- `frontend/src/pages/Landing.tsx`

Untracked TokGuard workspace files preserved:

- `.tokguard/map.json`
- `.tokguard/session.json`
- `.tokguard/raw/20261114_182734_083.log`
- `.tokguard/raw/20261114_182738_958.log`
- `.tokguard/raw/20261114_184432_173.log`
- `.tokguard/raw/20261114_184432_546.log`
- `.tokguard/raw/20261114_184432_708.log`
- `.tokguard/raw/20261114_184432_929.log`
- `.tokguard/raw/20261114_184549_442.log`
- `.tokguard/raw/20261114_185516_082.log`
- `.tokguard/raw/20261114_185516_678.log`
- `.tokguard/raw/20261114_185517_262.log`
- `.tokguard/raw/20261114_185530_343.log`
- `.tokguard/raw/20261114_185534_206.log`
- `.tokguard/raw/20261114_185536_672.log`
- `.tokguard/raw/20261114_185552_897.log`
- `.tokguard/raw/20261114_185723_251.log`
- `.tokguard/raw/20261114_185729_368.log`
- `.tokguard/raw/20261114_185808_801.log`

Ignored local DB files and build/dependency/cache directories were not modified. No existing modifications or untracked files were altered by this audit; the only created file is this report.

## H. Missing Product Components

1. Customer account authentication, session lifecycle, tenant/workspace identity, role enforcement, account security, and account deletion.
2. A server-enforced customer/operator authorization boundary. Route separation alone cannot protect the current operator dashboard.
3. CSV upload initiation, content validation, upload progress, private storage, malware/resource-exhaustion controls, and secure deletion.
4. A versioned job and attempt data model, durable job lifecycle, idempotent submission, status API, cancellation semantics, and failure handling.
5. Durable queue/outbox, scheduler/fairness model, worker registration/health, capacity management, work-unit leases, and retries.
6. A deterministic supported CSV engine with explicit schemas/operation parameters and operation-specific partition/merge semantics.
7. Isolated worker execution with CPU/memory/time/disk limits, restricted network access, no arbitrary customer code, and cross-tenant storage isolation.
8. Private output storage, job-scoped result listing/download authorization, execution summaries/log redaction, and retention/deletion policy.
9. Measured usage accounting. Free V1 is fixed; no billing or fictitious resource usage should be added.
10. A safe product boundary between generic CSV jobs and the existing Prio3 histogram flow. The VDAF is not a general-purpose CSV computation framework.
11. Deployment, operations, incident response, backup/restore, observability, and security verification for managed workers.
12. Live frontend API contracts. The current API client only probes `/healthz`; demo task creation is local page state and demo metrics are not live.

## I. Product, Security, and Architecture Conflicts

1. **Managed compute versus non-colluding operators:** the product fixes that BlindMark provides/manages compute, while Phase 6D/6F trust assumptions require two legally/administratively separate aggregator domains. BlindMark administering both hosts under one tenant/admin compromises that non-collusion claim. The managed service model needs an explicit trust-domain/operator model before carrying sensitive benchmark shares.
2. **General CSV processing versus Prio3 privacy:** Prio3Histogram proves a bounded one-hot histogram input and produces aggregate shares. CSV analysis, cleaning, filtering, and arbitrary group/transform operations are not automatically protected by that VDAF. Workers may need to access raw CSV content. Do not market generic managed CSV processing as secret-shared or private under the current VDAF guarantee.
3. **Raw data and control-plane privacy:** the existing FastAPI privacy invariant says the application database/API does not receive raw measurements or reconstructable shares. A conventional customer CSV upload to that service would change this boundary. Specify which component receives plaintext and what guarantee is offered for each operation before implementing upload.
4. **No customer identity/tenant isolation:** current API keys identify admin/aggregator roles only; `participant_ref` is campaign eligibility metadata, not a customer account. Neither database schemas nor routes scope jobs/files to an authenticated owner.
5. **Current operator UI has no access control:** the new uncommitted `/workspace` route does not enforce authentication/authorization. It is a demo UI, not an internal security boundary. Customer and operator views need backend role authorization and separately scoped APIs.
6. **Old versus current APIs:** historical Phase 6E docs describe ingestion returning 202; source returns 501. The current route behavior is authoritative: report ingestion is not implemented. Do not create a frontend success state around the old document.
7. **Storage boundaries:** FastAPI campaign/result SQLite, Rust Phase 6F.1 report/batch SQLite, and the Phase 6F.2 journal are separate stores. The Rust services do not instantiate these databases. No job/file data should be added to them by assumption.
8. **Privacy release claims:** threshold gating is present in `DevelopmentReleasePolicy`; differential-privacy noise is optional and not configured by the endpoint. Do not claim DP or use histogram results as proof of a privacy guarantee beyond source behavior.
9. **Approved Phase 6F.2 policies:** A–H are approved designs but not implementation. JSA-01 is resolved; identity uniqueness, sender credential binding, durable sequence/freshness, retention, recovery integrity, mTLS/IPC, and independent parser gate remain implementation/review/deployment gates. No customer feature may bypass or imply these controls.
10. **Product/API boundary:** V1 excludes a public developer API and CLI, but a private authenticated browser-facing application API is still needed. It must not be exposed as an unauthenticated public API or confused with the current campaign metadata routes.
11. **Historical protocol configuration:** Phase 6A documentation references Field31 in early planning; Phase 6C/6E source uses Prio3Histogram with `Field128`. Keep code and current protocol vectors authoritative for the prototype and reconcile historical docs before adopting protocol configuration in a customer contract.
12. **No scheduling or distributed commit:** Phase 6E state is in memory; Phase 6F.1 local SQLite commit is not distributed atomicity. A customer job must not be marked completed from local task/demo state or one aggregator's acknowledgement.

## J. Recommended Integration Architecture

This is a proposal for review, not an implementation decision.

### Boundaries

1. **Customer web application:** static React app with Customer Workspace routes separated from the retained operator console. Authentication, tenant ownership, and authorization must be enforced server-side. The current uncommitted `/` landing and `/workspace` console changes are preserved as-is in this audit.
2. **Private customer application API:** authenticated browser-facing API (not a V1 public developer API) for session, upload, job, results, usage, and account operations. Existing FastAPI endpoints are not sufficient for this contract.
3. **Control plane/job coordinator:** owns tenant-scoped job metadata, validation state, durable lifecycle, idempotency, queue/outbox, cancellation and authorization. Determine whether this belongs in the existing Python control plane or a new Rust service after an approved backend design; do not assume Phase 6E is that service.
4. **Private input/output storage:** opaque references in metadata, per-tenant access checks, server-authorized download, backup/deletion controls, and configurable limits/retention. Storage provider and retention periods remain unselected; no values are invented here.
5. **Isolated worker plane:** execute only registered operations in a constrained environment; never execute uploaded files or arbitrary customer code. Enforce resource/time limits and restricted networking. Preserve job attempt/work-unit records so restart and retry do not double-apply outputs.
6. **Operation engine:** versioned deterministic operation registry. Keep `CSV Analysis`, `Data Cleaning`, and `Data Transformation` explicitly proposed until precise parameters/results are specified. Partition only where operation semantics allow deterministic merge; global deduplication and group aggregation need explicit cross-partition strategies.
7. **Prio3 benchmark path:** retain as a distinct operation family for fixed bounded histogram inputs. Do not retrofit arbitrary CSV bytes into the current Prio3 VDAF or imply the generic worker shares its privacy properties.
8. **Internal operations console:** retain the existing seven-page operator UI, but expose it only to an authenticated operator role through a server-enforced boundary. Do not show internal node/message-journal details to ordinary customer identities.

### Proposed customer job lifecycle

The backend must be the source of truth. Suggested allowed transitions, using only the fixed customer-visible states:

| Current state | Allowed next state | Notes |
|---|---|---|
| QUEUED | PREPARING, CANCELLED | Cancellation can complete before work is leased. |
| PREPARING | RUNNING, FAILED, CANCELLED | Validate input/config and allocate work; no execution before checks pass. |
| RUNNING | FINALIZING, FAILED, CANCELLED | Cancellation is final only after workers stop and side effects are reconciled. |
| FINALIZING | COMPLETED, FAILED | Publish results only after output validation and durable storage. |
| COMPLETED, FAILED, CANCELLED | none | Terminal. Retry semantics/attempt representation require a separate explicit contract; do not silently reset status. |

The prompt's statement that Helper failure need not fail the customer job requires a scheduler/recovery policy. For operations using distributed workers, affected work units can be retried only when idempotent and safe; the parent job must not complete until required work and final aggregation are durable.

### Proposed internal browser API contract (none of these routes exist)

These are candidates for the private web application API, not public customer endpoints and not a claim of existing backend support:

- `POST /api/v1/session`: establish an authenticated session after the eventual approved identity flow; prefer a secure, HttpOnly, SameSite cookie over browser-stored bearer credentials. The identity provider/password design, CSRF defenses, expiry, renewal, and recovery policy remain undecided.
- `GET /api/v1/session`: authenticated principal, tenant/workspace and role summary.
- `DELETE /api/v1/session`: revoke the current session.
- `POST /api/v1/uploads`: initiate an authorized CSV upload; response identifies an upload record and validation state. Upload limits, storage handoff, and retention require approved configuration.
- `POST /api/v1/uploads/{upload_id}/validate`: server-side content/encoding/shape validation; never trust browser-only validation.
- `POST /api/v1/jobs`: submit an owned upload reference, supported operation/version and validated configuration with an idempotency key. Return a durable job ID and actual initial state only after persistence succeeds.
- `GET /api/v1/jobs` and `GET /api/v1/jobs/{job_id}`: tenant-scoped list/detail with server-generated state and measured progress only.
- `POST /api/v1/jobs/{job_id}/cancel`: request cancellation only when supported; response distinguishes accepted request from confirmed cancellation.
- `GET /api/v1/jobs/{job_id}/results` and an authorized result-download endpoint: enforce owner/tenant access; never return local paths or storage credentials.
- `GET /api/v1/usage`: measured quantities only; free V1, with no billing or fabricated usage.
- Account profile/preferences and deletion routes: require a separately reviewed authentication/session and deletion contract.

Use a common typed error envelope, request IDs, pagination/cursors, authentication expiration, and server-side tenant checks. Do not implement these routes in Phase 0 or invent a public API.

### Customer application boundary and data contract

Keep the customer experience and operator console as separate route/layout trees in the existing `frontend/` application, with the backend enforcing distinct customer and operator roles. Proposed customer navigation is Dashboard, New Job, My Jobs, Results, Usage, and Account. The existing seven-page operator console remains intact and must never be treated as protected merely because it has a separate URL. Ordinary customer responses must not include worker/node identities, message-journal contents, private storage references, or operator controls.

The New Job journey is: choose a CSV, receive client-side size/type feedback, obtain server-side validation, select only a registered/versioned operation, configure its explicit parameters, review a summary, then submit. The UI must not claim acceptance or progress until the backend returns a persisted job. Cancellation/retry controls appear only where backend semantics support them. Results and downloads are authorized by the server for the owning customer. A demo mode uses synthetic fixtures and a visible Demo label; a live mode renders only actual API data, preserves entered context on connection errors, and never silently falls back to demo fixtures.

Proposed versioned job record fields are: job ID; owner/workspace ID; input object reference; operation ID and version; validated operation configuration; requested resource limits; authoritative status; created/started/completed timestamps; error code and safe customer-facing detail; output references; and a measured execution summary. Worker attempts/work units and idempotency state belong in backend-owned records, not client-side status. Storage limits and retention remain configurable policy decisions; no initial values are assumed here.

Only explicitly registered CSV operations should be offered. Analysis can report schema/types, missingness, and bounded descriptive statistics. Cleaning must name each missing-value strategy and duplicate policy. Transformation must constrain selected columns, filters, group/aggregate functions, and output shape. Each operation version needs deterministic validation and documented partition/merge behavior: global deduplication and cross-partition aggregation require coordination; arbitrary customer code is out of scope. The existing Prio3 histogram prototype is a separate workload, not an implementation of generic CSV processing.

## Security Considerations

- Treat upload bytes, file names, CSV encodings, formulas, dimensions, and decompression/resource costs as untrusted. Never execute an uploaded file.
- Separate authentication, authorization, tenant scope, job ownership, worker identity, and aggregator identity; none substitutes for another.
- Avoid persisting raw CSV values in logs, job metadata, exception messages, or telemetry. Define exact access and retention before storing customer inputs/results.
- Apply per-job and per-tenant resource quotas, strict time/memory/disk limits, process/container isolation, safe temporary storage, and network egress restrictions before managed execution.
- Secure object access and download authorization; do not expose object keys, local paths, or reusable credentials in the browser.
- Keep secrets out of browser storage. The existing frontend local interest value is a non-secret display preference; do not store session tokens, API keys, or HMAC credentials in localStorage.
- The current `app.auth` development fallbacks and Rust `DEV_SERVICE_KEY` are not production credentials. Replace only under a separately approved backend phase.
- Preserve Phase 6F.2 A–H and the residual JSA-02/JSA-03 findings. In particular, do not claim recovery authenticity from SHA-256 alone, and do not enable coordination routes without the approved security gates.
- Existing threshold release is not differential privacy: the DP provider is optional and is not wired by the current result route.
- A single managed operator/admin domain can observe worker plaintext unless an additional verified computation/privacy design is selected. This materially differs from the original independent-aggregator trust claim.

## Implementation Phases and Approval Gates

1. **Phase 0 — this audit:** no runtime changes. Review product/privacy conflicts, actual capability inventory, and candidate architecture. Stop here pending approval.
2. **Phase 1 — customer frontend only:** after audit approval, build customer pages using clearly labeled fixtures and a typed adapter. Keep operator console separate; no backend changes; no fake job submission/results. Test current user-modified frontend routes before proceeding.
3. **Phase 2 — backend API design:** approve authentication/session model, tenant scope, versioned internal UI contract, upload/storage policy, job schema/lifecycle/idempotency, operation schemas, limits, retention, logs, cancellation/retry semantics, and backend ownership (Python control plane vs new Rust service).
4. **Phase 3 — job control plane:** after explicit backend authorization, add migrations and authenticated tenant-scoped job/upload/result metadata, idempotency and job lifecycle APIs. Preserve existing token, protocol, Phase 6F.1 storage, and journal boundaries unless separately approved.
5. **Phase 4 — secure file and CSV processing:** define file policies/configuration; implement validation and versioned deterministic operations, isolated workers, resource limits, partition/merge correctness, and operation-specific tests. No arbitrary code execution.
6. **Phase 5 — scheduler/distributed execution:** implement durable queue/scheduler, work-unit identity, leases, safe retries, parent-job reconciliation and worker failure handling. Integrate Prio3 only for compatible benchmark operations.
7. **Phase 6 — security/storage operations:** implement and independently verify authentication/tenant isolation, worker sandbox, private storage/downloads, retention/deletion, key/transport controls, backups and recovery, and approved Phase 6F.2 gates where applicable.
8. **Phase 7 — live frontend integration:** replace demo adapters only with reviewed, implemented contracts; distinguish server responses from demo mode; never fall back silently.
9. **Phase 8 — end-to-end readiness:** test cross-tenant access, upload abuse, cancellation/retry, worker failure/restart, result authorization, privacy boundary, operational recovery, and each deployment profile; document residual risks.

## Candidate Files for Future Backend Changes

No backend files were changed in Phase 0. After separate approval, likely existing integration surfaces include:

- Python control plane: `app/main.py`, `app/auth.py`, `app/database.py`, `app/models.py`, `app/schemas.py`, `app/routers/`, `app/services/`, and a new Alembic migration under `alembic/versions/`.
- Potential new Python modules: customer/session authorization, upload lifecycle, job service/API, operation catalog, usage, result access, storage adapter, scheduler/worker client. Exact module ownership is unresolved.
- Rust aggregation, only if a reviewed workload needs it: `experiments/phase_6e/src/config.rs`, `main.rs`, `routes.rs`, service/state modules, and carefully scoped new job/worker integration modules. Do not overwrite `protocol.rs`, `journal.rs`, or Phase 6F.1 `storage.rs` as a shortcut.
- New tests would be needed for authentication/tenant isolation, upload validation, lifecycle/idempotency, CSV operation correctness, worker sandboxing, retries/restart, and authorized result access.

These are candidate ownership locations, not authorization or a prescribed implementation patch.

## Phase 0 Disposition

The requested audit is complete. No runtime source, database schema/migration, route, policy/security document, test, or configuration was changed. `frontend/docs/architecture-audit.md` was already untracked when this audit began and has been updated in place as the requested deliverable; no new workspace file was created. It is the only file modified during this audit. All other existing modified and untracked files, including `.tokguard/` records and the user's current frontend edits, remain untouched.

**Stop here for review.** No Customer Workspace implementation or backend changes are started. Phase 1 and every later phase require explicit approval.
