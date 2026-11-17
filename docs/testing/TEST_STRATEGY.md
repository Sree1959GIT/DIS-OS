# Sprint 2 test strategy additions

The bounded acceptance fixes add independent Bernoulli endpoint/signed/zero/mixed-sum support answers, rare-event support versus sample-range checks, genuine 1.0 sampling fixtures and an API test preserving a retained 1.0 result while appending a corrected 1.1 run. Browser regressions in acceptance-fixes.spec.ts require obsolete beta validation to clear on engine switch, proper invalid/valid Monte Carlo recovery, rejection/success response races without corrupting the next submission, corrected support and unchanged older result history. Required gates retain all earlier cases and timeouts. Durable evidence separates the independent 16 November review from the 17 November fix verification under docs/testing/evidence/sprint-2/.

Mandatory closure remains the entire scripts/check.ps1 suite, with no skip mode and all previous regressions retained. New pure engine tests in backend/tests/test_engines.py cover independently known arithmetic, weight/probability sums and explicit normalization, non-finite/missing/extreme/negative/zero values, dimensions/currency/horizon mismatch (decline rather than conversion), half-even rounding, monotonicity/sensitivity, replay and bounded draws/tree sizes. API tests in test_quant_workflows.py cover exact immutable input/case/evidence lineage, reruns, historical inspection after input/source changes, role and tenant/workspace/case/direct-ID denial, malformed identity fields and atomic audit failure/append-only storage.

The generated frontend client remains derived only from this application's OpenAPI. Local and CI gates compare live/snapshot/client contracts and require rejection of an intentionally incompatible temporary schema. Frontend unit tests check exact version/string/seed-zero transport, applicability messages without input echo and conflict diagnostics.

Browser tests in frontend/tests/calculations.spec.ts exercise every engine through real browser preparation/save/run/revisit, known-answer displays, explicit assumption acknowledgement, bad weights/recovery, read-only result access, 320px forms/results and axe. Independent retained-v1/v2 tests show source/input edits cannot rewrite earlier results and exact linked history remains inspectable. A separate real-Chromium native-zoom/keyboard scenario uses a disposable profile, factor 2, 640px CSS viewport at a 1280px physical window, devicePixelRatio 2 and uncropped CDP capture. No retries, timeout relaxation, hidden focus shortcuts or assertion reductions. All browser servers use 18000/15173 and refuse reuse; founder services/data remain untouched.

Durable Sprint 2 functional evidence belongs in `docs/testing/evidence/sprint-2/`: concise actual results/environment, worked examples, screenshots/zoom measurements and CI links. Ignored .cache/HTML/traces and expiring Actions artifacts are supplemental only. This is functional model validation, not the later blinded decision-accuracy evaluation under evals/. Human screen-reader, founder fresh-machine, path-with-spaces and manual accessibility/zoom acceptance remain separate and unverified unless actually observed.

Playwright uses two workers to bound concurrent full-Chromium native-zoom process/disk load. All test cases, assertions, the existing timeout and zero retries remain unchanged. Private Decimal-context, concurrent seed-zero replay, exact seeded percentiles, maximum draw workload and independent tree depth/breadth limits are covered. A clock-driven API regression checks the exact review boundary, expiry warning, changed-case warning and preserved earlier result.

## Retained Sprint 1 test strategy

The same full scripts/check.ps1 command is mandatory, with no skip-gate mode. The suite retains Sprint 0/reconciliation regressions and adds case workflow checks in backend/tests/test_case_workflows.py, frontend/src/case-api.test.ts and frontend/tests/cases.spec.ts. Tests use injected clocks and fake memberships in other tenants/workspaces. No cloud, uploads, real research or external runtime dependency is introduced.

New coverage: browser-to-API case creation/revisit/edit, manual sources, exact-version excerpts, factual rejection and assumption linking, analyst/steward review, scoped audit and role-change clearing. Every retained role is denied foreign-workspace data, privileged roles are denied foreign IDs, cross-case references fail, protected record/claim IDs are concealed, identity fields are rejected, transition actor/reason/version/freshness and source prerequisites are checked, and concurrent stale updates fail. Audit failure injection leaves no resource commit; event binding and immutable historical snapshots are tested. Validated loopback origins have positive/foreign-origin negative checks. Positive genuine-evidence tests are isolated non-demo fixtures; the shipped/API-created demo cannot establish real facts.

Browser checks include desktop/mobile axe, keyboard case creation and skip-link focus, required/denied/retry states, no horizontal overflow, no external source requests and no page errors. A delayed audit-response regression requires case switching to cancel the request, discard old events and load only the new case's audit. Case tests use dedicated loopback API/web ports 18000/15173 and refuse existing listeners, so existing demo processes remain untouched. Normal app ports remain 8000/5173. Test-origin configuration cannot admit an external host or a non-HTTP origin. Contract drift and its temporary mismatch negative test remain required.

User-provided and automated historical evidence must not be relabelled as a new run. Screen-reader, founder fresh-machine, path-with-spaces and manual zoom acceptance stay pending unless actually observed. Remote Windows/Linux CI results must refer to the pushed commit and its run links, not prior Sprint 0 runs.

### Durable Sprint 1 acceptance evidence

Repository evidence location: `docs/testing/evidence/sprint-1-acceptance-2026-11-16/`. Commit a concise report, actual environment/results, fictional screenshots and CI links there. `.cache/`, Playwright HTML/traces and expiring Actions artifacts are supplemental, not the sole acceptance record. Do not commit browser profiles, public-session request headers, real data or bulky raw logs. This evidence is functional acceptance, not decision-accuracy evaluation under evals/.

The acceptance regression in frontend/tests/evidence-history.spec.ts creates an assumption linked to excerpt v1, advances the excerpt to v4 with distinct content, changes wording only, saves/reloads and requires v1. It opens the exact historical excerpt/captured source with the keyboard; checks denied-content clearing/retry; explicitly selects v4, saves/reloads and verifies the old/new audit links; then inspects as Viewer and at 320px. Backend tests independently enforce preserve/null/explicit clear, prior-link/version conflicts, scoped targets, genuine positive support, combined history authorization and audit-delta binding. Expiry/retirement messaging is checked without changing transition permissions. The regression also launches a disposable Chromium profile with a test-only zoom extension, verifies native zoom factor 2, CSS viewport 640 at a physical 1280 window and devicePixelRatio 2, then inspects historical content using the keyboard and saves an uncropped CDP viewport screenshot. This is true browser zoom, not reduced viewport/CSS scaling; it runs in the full local/CI browser gate. Automated axe/keyboard/zoom results are not human screen-reader sign-off.

## Retained foundation gates

Run `scripts/setup.ps1` once, then `scripts/check.ps1` with test ports 18000/15173 free. Setup downloads locked packages/Chromium. Tests use synthetic local fixtures, injected clocks, in-memory adapters and loopback HTTP. No cloud, Docker, models, GPU, microphone or live research.

| Gate                     | Command (backend venv or frontend folder)                |
| ------------------------ | -------------------------------------------------------- |
| Windows setup regression | `scripts/test-scripts.ps1` (project root)                |
| Python format            | `python -m ruff format --check .`                        |
| Python lint              | `python -m ruff check .`                                 |
| Python strict types      | `python -m mypy src tests`                               |
| Unit/API/RBAC            | `python -m pytest`                                       |
| Live OpenAPI drift       | `python ../scripts/export_contract.py --check` (backend) |
| Generated client drift   | `npm run check:api`                                      |
| Negative contract gate   | `npm run test:contracts`                                 |
| Frontend format          | `npm run format:check`                                   |
| Frontend lint            | `npm run lint`                                           |
| Frontend strict types    | `npm run typecheck`                                      |
| Frontend unit            | `npm test`                                               |
| Production asset build   | `npm run build`                                          |
| Desktop/mobile browser   | `npm run test:e2e`                                       |

Full OpenAPI is compared to `backend/tests/openapi.json`. `scripts/export_contract.py --check` independently checks the live schema. Frontend types in `src/api.generated.ts` are generated by the locked openapi-typescript/Prettier toolchain from this schema; client paths/responses reference generated types. `npm run check:api` fails on drift. `npm run test:contracts` invokes the same CLI against a temporary incompatible VersionResponse schema, requires exit 1 with a drift diagnostic, then requires the real schema to pass and both committed files to remain byte-identical. Temporary files are removed. These checks run in the full local/CI suite.

Intentional updates require schema/version review, `backend/.venv/Scripts/python.exe scripts/export_contract.py` from root (bin/python on Linux), then `npm run generate:api` from frontend, diff inspection and all checks. Never regenerate merely to conceal regressions. No original implementation schema is imported. Generated types synchronize compile-time contracts; JSON decoding is not runtime validation of an untrusted remote server.

Negative checks: all protected routes without/with invalid identity, each role's visibility, cross-tenant direct IDs, wrong workspace, restricted records, audit filters/denials, spoofed role/tenant metadata, remote/foreign-origin requests and fail-closed mode. Hidden and missing IDs are indistinguishable. Authenticated denials append actor-scoped events.

Policy checks: canonical/authority/approval, source self-promotion, effective/review/expiry boundaries, frozen models/audit, complete finite calculation envelope. No engine is claimed. UI unit checks cover loading, empty, provenance and failure/retry/access states. Browser checks use real loopback API, desktop/mobile Chromium, keyboard, no horizontal overflow and axe WCAG A/AA.

Reconciliation regressions reject each independent synthetic provenance marker even with documented/corroborated strength and approval, reject illustrative/unassessed human evidence, and retain an isolated eligible non-demo fixture. Isolation tests cover privileged cross-tenant IDs and every role in the wrong workspace; audit append tests check preserved snapshots and foreign-tenant scope. Keyboard smoke now checks that Tab reveals an unobscured skip link entirely in the viewport, Enter moves to a visibly outlined main target, and the next Tab reaches the first record without a programmatic focus shortcut. Saved skip-focused/skip-target screenshots support inspection; founder manual acceptance remains separate.

CI runs the same scripts on Windows/Linux with Python 3.14/Node 24, saving browser evidence. No retries/skips/weakened assertions. Every defect requires a regression test. The existing private DIS-OS remote runs this workflow on pushes; HANDOVER records actual run links and results.

Follow HANDOVER for human Windows, keyboard, screen-reader, zoom and error recovery acceptance. Axe is not proof of full WCAG conformance.

## Sprint 3 council checks

`backend/tests/test_council.py` covers exact snapshots/metric lineage, case/evidence revision preservation, approved team versions, idempotency/conflicts, cross-tenant/workspace/case and restricted history denials, isolated genuine evidence/freshness withholding, forged/synthetic/unsupported claims, missing labels, unlineaged numbers, injected tool fields and Advisor reintroduction. It checks initial Risk ordering, registered tool denial, parallel bounds, transient retries, partial failures, budgets/deadlines, cancellation/capacity and late responses. No live calls are needed.

`frontend/tests/council.spec.ts` covers proposals, role edit/removal, approval, progress/server verification, reload/history, Viewer controls, injection blocking, cancellation and amended reruns. Keyboard, axe, 320px overflow and native Chromium 200% zoom run on isolated servers18000/15173 with reuse refused. These are automated browser checks, not human screen-reader acceptance. Run all prior/new gates with `scripts/check.ps1`; generate API/client together. Durable evidence is under `docs/testing/evidence/sprint-3/`.

## Sprint 3 acceptance-fix regressions

Backend acceptance tests inspect complete provider payloads recursively, assert a numerical-only calculation DTO, retain full authorized user lineage, reject reference/tool/domain bypasses (including nested excluded metadata), and retain scope denials. They cover genuine eligible quotations becoming stale, source ACL revocation, unchanged original reports, legacy false early passes, timeout before/during verification, partial failure/cancellation and expiry during Advisor before final publication. No HTTP promotion or new permission workflow exists; eligible/revocation fixtures are isolated test adapters.

useCouncilHistory unit tests exercise selected quotation/Advisor replacement, denied/failed reads, unknown eligibility, obsolete outage clearing and older success/failure promises that deliberately ignore abort. Browser regressions exercise refresh/reopen, denial, late reads across sessions, retry races and truthful timeout/partial status with keyboard,320px and native200%. Browser transport fixtures test display handling; separately recorded actual API/browser rechecks use the original review's eligible-policy adapter. No live provider or human screen reader is inferred from either. Original review artifacts and new fix evidence live in separate directories under sprint-3; do not relabel the review as successful verification.
