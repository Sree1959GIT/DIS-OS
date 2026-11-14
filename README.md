# DIS-OS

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

Open <http://127.0.0.1:5173>. Stop each server with Ctrl+C. Run every gate with both servers stopped:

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

Public synthetic identities: `demo-viewer`, `demo-analyst`, `demo-steward`, `demo-auditor`, `demo-other-tenant`. These are fake local sessions, not secrets or production authentication. The browser always uses the viewer. Tenant/workspace/role are resolved server-side; caller headers cannot override them. Audit access is limited to auditor/steward. Direct access to hidden records returns the same 404 as missing records.

Only loopback clients and hosts are accepted. Do not expose this demo through a reverse proxy, tunnel or LAN binding, or put real data in it. There is no production mode; setting `DIS_OS_MODE` to any other value fails startup. Vite proxies `/api` to loopback; no permissive CORS is enabled.

## Project map

- `backend/src/dis_os`: immutable contracts, policy functions, scoped ports, fake adapters, seed and API composition.
- `frontend/src`: accessible, responsive read-only shell, API boundary and unit checks.
- `backend/tests`: unit, API contract/OpenAPI snapshot and authorization-negative tests.
- `frontend/tests`: desktop/mobile Chromium, accessibility, retry and API boundary smoke checks.
- `docs/architecture`, `docs/governance`, `docs/testing`, `adr`: design and acceptance contracts.
- `docs/planning/HANDOVER.md`: current completion evidence, limitations and founder acceptance steps.

No case editing, promotion workflow, calculations, generation, vector retrieval, graph infrastructure, research, voice or autonomous agents are implemented. Founder-OS and BOLT remain untouched references. Sprint 1 needs a separate request.
