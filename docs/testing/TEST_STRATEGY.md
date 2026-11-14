# Sprint 0 test strategy

Run `scripts/setup.ps1` once, then `scripts/check.ps1` with servers stopped. Setup downloads locked packages/Chromium. Tests use synthetic local fixtures, injected clocks, in-memory adapters and loopback HTTP. No cloud, Docker, models, GPU, microphone or live research.

| Gate | Command (backend venv or frontend folder) |
| --- | --- |
| Windows setup regression | `scripts/test-scripts.ps1` (project root) |
| Python format | `python -m ruff format --check .` |
| Python lint | `python -m ruff check .` |
| Python strict types | `python -m mypy src tests` |
| Unit/API/RBAC | `python -m pytest` |
| Frontend format | `npm run format:check` |
| Frontend lint | `npm run lint` |
| Frontend strict types | `npm run typecheck` |
| Frontend unit | `npm test` |
| Production asset build | `npm run build` |
| Desktop/mobile browser | `npm run test:e2e` |

Full OpenAPI is compared to `backend/tests/openapi.json`. Intentional updates require a version/ADR review, sorted JSON regeneration using `create_app().openapi()`, diff inspection and all tests. Never regenerate merely to conceal regressions. Frontend consumes a typed subset; browser tests cover the live boundary; automatic TS generation is deferred.

Negative checks: all protected routes without/with invalid identity, each role's visibility, cross-tenant direct IDs, wrong workspace, restricted records, audit filters/denials, spoofed role/tenant metadata, remote/foreign-origin requests and fail-closed mode. Hidden and missing IDs are indistinguishable. Authenticated denials append actor-scoped events.

Policy checks: canonical/authority/approval, source self-promotion, effective/review/expiry boundaries, frozen models/audit, complete finite calculation envelope. No engine is claimed. UI unit checks cover loading, empty, provenance and failure/retry/access states. Browser checks use real loopback API, desktop/mobile Chromium, keyboard, no horizontal overflow and axe WCAG A/AA.

CI runs the same scripts on Windows/Linux with Python 3.14/Node 24, saving browser evidence. No retries/skips/weakened assertions. Every defect requires a regression test. CI cannot run remotely until DIS-OS has a Git repository/remote.

Follow HANDOVER for human Windows, keyboard, screen-reader, zoom and error recovery acceptance. Axe is not proof of full WCAG conformance.
