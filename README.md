# DIS-OS — local fictional authentication foundation

The isolated `feature/local-authentication-foundation` adds an offline OIDC/code+PKCE issuer, durable opaque sessions, explicit fixture memberships and atomic security audit. It has not merged into main. Read [local authentication operations and review](docs/architecture/LOCAL_AUTHENTICATION.md), [ADR0019](adr/0019-local-authentication-foundation.md) and [actual verification](docs/testing/evidence/local-authentication/README.md). No real identity provider/person assurance, production identity, real data, founder-store migration or Sprint5 is authorized. Demo mode and legacy attribution remain separate; the founder backup remains unverified.

## Retained Sprint4 scope

Current milestone: immutable case-scoped evaluation datasets/rubrics/splits/configurations/reports, availability-safe chronological baselines, blinded fixture assessment/adjudication and explicit demo configuration activation/rollback. Stages4A/4B remain implemented. This request stops after4C, before Sprint5; it does not establish real default-path acceptance or production readiness. See [HANDOVER](docs/planning/HANDOVER.md), [ADR0014](adr/0014-immutable-fixture-evaluations-and-demo-release.md), [evaluation model card](docs/models/EVALUATION_HARNESS.md) and [durable verification](docs/testing/evidence/sprint-4/4c/README.md).

Specialists and both comparator arms remain clearly labelled simulations/fixtures. Reports preserve exact versions, denominators, exclusions and descriptive limits. Real comparator/provider/qualified-human/outcome evidence and adequacy/noninferiority margins are unverified; real default-path release stays blocked. Fixture-approved configuration affects compatible future demo proposals, never evidence authority or a live provider. Ordinary browser routing controls are explicit overrides and every actual team still needs separate approval.

All data remains fictional. The Windows API launcher now defaults to local SQLite: accepted work, exact history, configuration pointers, scoped idempotency and audit survive API restarts. Unfinished council work is interrupted and never silently resumed. Explicit memory mode remains available for isolated tests/reset-on-restart demonstrations. See [local storage, backup, restore and migration instructions](docs/architecture/LOCAL_STORAGE.md). Do not enter real or confidential data. Viewer reads permitted history; Analyst/Steward prepare evaluations; a separate Analyst annotates opaque responses; Steward/Auditor adjudicates complete pairs; only Steward explicitly activates/rolls back a compatible local demo configuration. These public demo roles are not production authentication.

The following earlier-sprint notes preserve historical behavior and are superseded by the current schema/registry and storage-mode contract. Reset-on-restart statements describe memory mode only.

Each decision case now includes **Quantitative analysis**: save explicit versioned assumptions, select the exact revision, run a bounded engine and revisit immutable calculation lineage. Available engines are weighted preference scores, risk-neutral EMV/decision trees, seeded independent-sum Monte Carlo and documented binary/beta-binomial updates. Empty fields stay empty; fictional worked examples load only after an explicit action. Model cards and worked examples: [quantitative contracts](docs/models/QUANTITATIVE_ENGINES.md).

Numeric outputs are conditional illustrative scenarios, not factual authority or real-world confidence. Identical validated values/seed/model/runtime reproduce numeric outputs; timestamps/IDs are new on each run. Input, evidence or case changes never rewrite earlier results. History and all demo data still reset when the API restarts. Read-only roles can inspect permitted inputs/results but cannot run or revise them. Durable Sprint 2 checks are recorded under docs/testing/evidence/sprint-2/ and HANDOVER.

Manual, governed Business decision cases now live at <http://127.0.0.1:5173/?view=cases> (or select Decision cases). Create/revisit a case, define options/constraints, register inert source references, capture excerpts, link explicit assumptions, and switch to the public steward demo session for reasoned lifecycle review and case audit. Viewer/auditor cannot write; analyst prepares; steward reviews. Roles and tenant/workspace membership are resolved server-side. This is a local demo, not production authentication.

All entered data, source provenance, versions and audit history are **in memory and reset on API restart**. Do not enter confidential data. Manual human-labelled sources remain demo-only: canonical review never makes them real factual evidence. Unsupported factual claims are rejected with guidance to save an assumption. No URL fetching, uploads, models, quantitative engines or research are enabled.

Case browser tests use their own loopback ports **18000/15173** and fail rather than reusing an existing test server. They leave normal demo services at 8000/5173 untouched. Process-local Vite overrides DIS_OS_API_PORT/DIS_OS_WEB_PORT and a validated exact loopback DIS_OS_WEB_ORIGIN support this isolation; defaults remain unchanged. An existing demo must be restarted to load new Sprint 1 code; its old in-memory data will reset.

Current policy/schema: docs/governance/DOMAIN_POLICY.md, EVIDENCE_POLICY.md and docs/architecture/DATA_SCHEMA.md; actual acceptance evidence is in docs/planning/HANDOVER.md. Historical Sprint 0 notes below describe the preserved overview and compatibility endpoints.

Sprint 1 acceptance corrections: claim editors retain saved excerpt IDs/versions until an explicit evidence selection changes them. Inspect a saved link to read its exact historical excerpt and captured source version; histories reset with the API. Claim-update clients must use the new explicit evidence_change contract rather than legacy evidence arrays (projection 1.2). Durable fictional acceptance evidence is under `docs/testing/evidence/sprint-1-acceptance-2026-11-16/`.

Sprint 0 local Business workspace: React/Vite and a FastAPI modular monolith with governed Decision Memory contracts. All data is synthetic and held in memory. Restarting the API resets records and audit events.

## Windows quick start

Install Python **3.14**, **uv**, Node **24 LTS** (22.12+ supported), and PowerShell. No Docker, cloud account, model, API key or microphone is needed. First setup requires internet access to download locked packages and Chromium; tests then run locally.

From `C:\DIS-OS`:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1
```

Open two PowerShell terminals:

```powershell
.\scripts\run.ps1 api
```

```powershell
.\scripts\run.ps1 web
```

Open <http://127.0.0.1:5173>. Stop each server with Ctrl+C when finished. Run every gate with test ports 18000/15173 free:

The API launcher creates `data/dis-os.sqlite3` only when absent and seeds it once. Never replace a database after a startup failure. To use an independent disposable memory workspace, run `scripts/run.ps1 api -Storage memory`. No existing running in-memory session is imported. Stop/restart only your own API; SQLite preserves accepted fictional records but remains unencrypted local demo storage. Backup/reset/restore are explicit procedures in the storage contract, not automatic startup behavior.

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\check.ps1
```

Scripts resolve paths from their own location and keep dependency/browser caches in `.cache/`. They do not change machine execution policy or require administrator rights. PowerShell 7 (`pwsh`) also works, including CI on Windows and Linux.

The full check includes live OpenAPI and generated TypeScript drift checks plus a negative test proving an incompatible temporary schema fails. After an intentional reviewed API change, run `backend/.venv/Scripts/python.exe scripts/export_contract.py` from the project root, then `npm run generate:api` from `frontend`, inspect both diffs and rerun all gates. Do not hand-edit `frontend/src/api.generated.ts` or regenerate merely to conceal a regression.

## Local API

`GET /api/health` and `/api/version` are public. `/api/workspace`, `/api/context-registry`, `/api/context-registry/{uuid}` and `/api/audit` require a bearer demo identity. The schema is available at <http://127.0.0.1:8000/openapi.json>. CDN-dependent API documentation UIs are disabled.

```powershell
$headers = @{ Authorization = 'Bearer demo-viewer' }
Invoke-RestMethod http://127.0.0.1:8000/api/context-registry -Headers $headers
```

Public synthetic identities: `demo-viewer`, `demo-analyst`, `demo-steward`, `demo-auditor`, `demo-other-tenant`. These are fake local sessions, not secrets or production authentication. The overview uses viewer; Decision cases defaults to analyst with an explicit demo-session selector. Tenant/workspace/role are resolved server-side; caller headers cannot override them. Audit access is limited to auditor/steward. Direct access to hidden records returns the same 404 as missing records.

Only loopback clients and hosts are accepted. Do not expose this demo through a reverse proxy, tunnel or LAN binding, or put real data in it. There is no production mode; setting `DIS_OS_MODE` to any other value fails startup. Vite proxies `/api` to loopback; no permissive CORS is enabled.

## Project map

- `backend/src/dis_os`: immutable contracts, policy functions, scoped ports, fake adapters, seed and API composition.
- `frontend/src`: accessible case/evidence/calculation/council/commitment/roadmap/evaluation workflows, API boundaries and unit checks.
- `backend/tests`: unit, API contract/OpenAPI snapshot and authorization-negative tests.
- `frontend/tests`: desktop/mobile Chromium, accessibility, retry and API boundary smoke checks.
- `docs/architecture`, `docs/governance`, `docs/testing`, `adr`: design and acceptance contracts.
- `docs/planning/HANDOVER.md`: current completion evidence, limitations and founder acceptance steps.

Live providers, vector retrieval, graph infrastructure, research, voice, production identity/storage and autonomous external actions remain deferred. Founder-OS, BOLT and the original Sprint 0 folder remain untouched references. Sprint5 needs a separate request.
