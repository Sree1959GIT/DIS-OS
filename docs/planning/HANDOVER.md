# DIS-OS handover

Current milestone: Sprint 3 bounded simulated council. The latest implementation, acceptance evidence, limitations and Windows recheck steps are in the final Sprint 3 section below. Earlier sections preserve historical sprint evidence; their then-current status is not the current project status. Sprint 4 is not authorized. Human/environment acceptance remains separate.

## Historical Sprint 0 handover

Date: 2026-11-13 (Asia/Calcutta). Status: Sprint 0 implementation complete; all local automated gates passed; founder acceptance pending. No prior HANDOVER existed. Sprint 1 has not started.

## Scope

Windows-first React/Vite + FastAPI, scoped synthetic adapters, governed-memory contracts, health/version, read-only workspace/registry/audit, accessible shell, PowerShell setup/run/check and Windows/Linux CI definition. No reference-repository access or changes were needed. DIS-OS initially had no Git metadata/remote.

## Verification

Executed successfully on Windows using Windows PowerShell 5.1.26100.9818, Python 3.14.7, uv 0.11.31 and Node 25.1.0. CI is configured for Python 3.14 and Node 24 LTS on Windows/Linux; those remote runs and Linux acceptance have not been executed because this folder has no Git metadata/remote.

Final end-to-end commands:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\check.ps1
```

| Gate                       | Actual result                                                                                                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Locked Windows setup       | PASS: uv sync, npm ci and local Chromium installation                                                                                                                                         |
| Documented run scripts     | PASS: API launched from `frontend/`, web launched from `backend/`; health `ok`, version `0.1.0`, page HTTP 200 and proxied viewer registry returned 3 records; both servers stopped afterward |
| PowerShell regression      | PASS: five supported/unsupported Node boundaries and actual native invocation                                                                                                                 |
| Python format/lint         | PASS: Ruff, 12 Python files                                                                                                                                                                   |
| Python strict typing       | PASS: mypy, 12 source/test files                                                                                                                                                              |
| Backend tests              | 46 passed in 0.88 s: 25 authorization-negative, 5 marked API/OpenAPI contracts, 16 other unit/contract-invariant tests                                                                        |
| Frontend format/lint/types | PASS: Prettier, ESLint including hooks/a11y, strict TypeScript                                                                                                                                |
| Frontend unit              | 5 passed in 4.39 s                                                                                                                                                                            |
| Production asset build     | PASS: Vite, 30 transformed modules                                                                                                                                                            |
| Browser                    | 8 passed in 12.1 s: desktop/mobile Chromium, real local API                                                                                                                                   |
| Accessibility              | Zero axe WCAG A/AA violations in both browser profiles; skip link and native details keyboard checks passed                                                                                   |
| Dependency audit           | npm audit: zero vulnerabilities after scoped minimatch 11.0.1 override                                                                                                                        |

The complete check command exited 0 with `PASS: all Sprint 0 gates completed.` No tests were skipped, disabled or retried. Browser coverage includes hidden tenant/restricted records, direct-ID denial, audit denial, no horizontal overflow, no browser page errors, and API failure/retry. Desktop/mobile screenshots were visually inspected. Reusable local evidence: `frontend/playwright-report/index.html`, `frontend/test-results/workspace-desktop.png`, `frontend/test-results/workspace-mobile.png`; these generated artifacts are ignored by Git and regenerated by checks. CI uploads browser evidence when connected.

Defects caught and corrected before completion: Windows PowerShell stripped inline-JavaScript quotes in setup's Node check (replaced by native version parsing with regression checks); strict type checks identified adapter/route name collisions and intentional immutable-field mutation tests (corrected without type suppression). The supported httpx2 test client removes the upstream Starlette deprecation warning. CDN-backed Swagger/ReDoc UIs are disabled and regression-tested; local `/openapi.json` remains available. Foreign-host/origin and future-approval/workspace negatives are covered.

## Limitations and decisions

ADR 0001 and architecture/governance docs record the design. Local synthetic demo only: no persistence, real authentication, writes/promotion, calculations, generation, retrieval, cloud, research, voice or agents. Public sessions do not protect real data. No production, reverse proxy, tunnel, LAN or multi-worker use. Data/audit reset on restart. Real approval/reference integrity needs a future write boundary. No generic decision-accuracy claim.

Development dependencies: TypeScript-ESLint's nested minimatch is overridden to patched 11.0.1; the full lint/type/test/build suite passed against this override. Reassess/remove it when the parent package adopts the patch. ESLint 9 emits an upstream support/deprecation notice during install; no npm advisories remain. Browser workers emit a harmless inherited NO_COLOR/FORCE_COLOR conflict notice. No warning was suppressed. Dependency installation and project-local cache/artifact writes needed sandbox permission retries in this Codex environment; normal founder scripts need no administrator rights.

Major choices: one modular monolith, tenant/workspace/ACL-scoped ports, separate read versus factual-support policy, immutable schema 1.0, fake server-side identities, synthetic reset-on-restart data, append-only process audit, read-only Sprint 0 APIs and portable PowerShell gates. Full design is in ADR 0001 and the architecture/governance documents.

## Windows acceptance

1. Install Python 3.14, uv, Node 24 LTS and PowerShell. Open `C:\DIS-OS`.
2. Run `powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1`. First setup needs package/browser internet; caches stay inside DIS-OS.
3. Run `scripts/run.ps1 api` and `scripts/run.ps1 web` in separate terminals; open `http://127.0.0.1:5173`.
4. Confirm synthetic/local labels, six areas and three viewer-visible records; no restricted concern or other-tenant brief.
5. Tab/Enter through skip link and records. Expand the brief for source/owner/dates/version. Check narrow screen, zoom and screen-reader order.
6. Stop API/reload for accessible error; restart/retry for recovery and reset.
7. Check health/version. Viewer `/api/audit` returns 403; ID ending `0005` returns 404. Auditor audit shows only own tenant/workspace.
8. Stop servers; run `powershell -ExecutionPolicy Bypass -File .\scripts\check.ps1`. All gates must pass. Browser evidence: `frontend/test-results`, `frontend/playwright-report`.

## Founder gate and next step

Founder acceptance pending. Review scope, limits, evidence and Windows steps. Init/connect only DIS-OS Git if remote CI is desired. After review, request Sprint 1 separately. Approve real identity/storage and pilot-data choices before real data. No project-local skill created; that is a separate post-Sprint-0 request.

## Local source control setup — 2026-11-14

Initialized local Git on `main` for the requested initial commit, `Sprint 0: tested DIS-OS foundation`, using the existing configured Git identity. Reviewed the 55 source/documentation/configuration/test/skill files selected for the commit and checked credential patterns without finding matches. Expanded `.gitignore` for private/secrets/environment files, dependency environments, generated builds/reports and local runtime data; safe environment examples remain eligible for tracking. Local `Initial Ref Docs` reference materials are preserved and excluded from Git. Removed excess blank lines at EOF in four instruction documents; application code is unchanged.

Git setup validation: ignore/exemption checks and staged diff whitespace checks. Existing automated test evidence above is retained; application tests were not rerun for this source-control-only task. No remote was configured, no GitHub repository was created and nothing was pushed. Founder acceptance remains pending. Sprint 1 has not started.

## Bounded Sprint 0 reconciliation — 2026-11-14

Recovery baseline retained: 4029adc1f389b377b1f0de0b12b0b87231edd864. Starting Git status was clean; no unrelated changes were present. Scope is this reconciliation only, not Sprint 1. Original implementation was not copied or modified; Founder-OS/BOLT were not touched.

### Founder-provided historical evidence

The founder reported a successful earlier full gate: **46 backend tests, 5 frontend tests, 8 browser tests**, ending **`PASS: all Sprint 0 gates completed.`** This is founder-provided historical evidence, not a new reconciliation run. The keyboard skip-link manual check remained unresolved despite automated smoke passing. Earlier engineering evidence above is preserved and does not supersede that manual observation.

### Changes and decisions

- Fixed the shared factual-support policy to reject synthetic source kind, demo consent and synthetic:/demo:/fixture: reference schemes independently, plus illustrative/unassessed strength, regardless of approval or relabelled strength. All access/canonical/authority/approval/freshness checks remain. Shipped records are non-authoritative. Thirteen new regressions failed against the old policy before correction; isolated non-demo unit fixtures retain positive eligibility.
- Added deterministic OpenAPI publication/check and generated frontend types consumed by client path/response declarations. Added a CLI drift gate and temporary incompatible-schema negative test; it requires rejection, then success against the intended schema, unchanged committed files and removal of temporary artifacts. Current schema/endpoints/layout retained; no incompatible original schema imported.
- Corrected the project skill's real document paths/reading order and sole closure command scripts/check.ps1. Kept demo roles/permissions unchanged; specified future relationship target/version, case scope, consent traceability, authenticated approval and append-only authority history in DATA_SCHEMA.md. These are future design constraints, not implemented workflows. ADR 0002 records the bounded choices.
- Confirmed a focus-visibility defect: main:focus removed the skip target outline. Replaced it with a keyboard-visible inset outline and clipped the offscreen link until focus. Browser coverage now checks visible/unobscured link geometry, Enter target focus/outline, then the next Tab's first-record destination. A founder manual recheck is still required; automated success alone is not manual acceptance.
- Retained negative authorization/freshness checks; added privileged cross-tenant IDs, every role in the wrong workspace, and append/snapshot/foreign-tenant audit integrity checks. No permissions, routes, UI features or production capabilities added.

### New verification

Reconciliation engineering checks complete. Final full suite exited **0**, ending **`PASS: all Sprint 0 gates completed.`** This is a new run, separate from the founder-provided historical evidence above. No required gates were skipped, disabled or retried. Sprint 1 has not started; founder manual acceptance remains pending.

Actual environment: Windows NT 10.0.26300.0, Windows PowerShell 5.1.26100.9818 for setup/check, Python 3.14.7, uv 0.11.31, **Node 24.22.3**, npm 11.6.2. Node 24 was downloaded only into `.cache/node24`; ignored `.cache/node24-tools` launchers invoke that binary with the existing npm CLI. PATH was changed only in the checking process, not system settings. npm debug metadata confirmed node v24.22.3. System Node 25.1.0 and system-wide tool installations were not modified. No pip installation was required: the uv-created environment intentionally has no pip module.

Actually executed: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1` under the process-local Node 24 PATH (locked uv sync, npm ci, Chromium setup), then the entire `scripts/check.ps1` suite. After setting explicit LF checkout rules, removing duplicate attribute declarations and separating Playwright .spec.ts discovery from the separate Node contract test, the entire check suite was run on the final code/configuration. Only documentation/skill wording changed afterward; no application changes followed.

| Final gate                      | Actual result                                                                                                                                                                                            |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PowerShell setup regressions    | PASS: five Node boundary cases and real native invocation                                                                                                                                                |
| Python format/lint/strict types | PASS: 13 Python source/test/tool files                                                                                                                                                                   |
| Backend unit/API-contract/RBAC  | **67 passed**, 0 skipped; 32 authorization, 6 contract-file tests, 29 policy tests                                                                                                                       |
| Live OpenAPI drift              | PASS: current application equals the unchanged committed snapshot                                                                                                                                        |
| Frontend format/lint/types      | PASS                                                                                                                                                                                                     |
| Generated TypeScript drift      | PASS: exact deterministic output matches committed generated client                                                                                                                                      |
| Deliberate schema mismatch      | **1 passed**: temporary VersionResponse.application type changed to integer; same CLI exited 1 with API client drift; intended schema then passed, source/client bytes unchanged, temporary file removed |
| Frontend unit                   | **5 passed**                                                                                                                                                                                             |
| Build                           | PASS: Vite 7.3.8, 30 modules                                                                                                                                                                             |
| Desktop/mobile Chromium         | **8 passed**, including real keyboard navigation, axe A/AA, API failure/retry and denials                                                                                                                |

Full local final output: `.cache/reconciliation-node24-final.log` (ignored). Browser report/screenshots: `frontend/playwright-report/index.html`, `frontend/test-results/skip-focused-desktop.png`, `skip-target-desktop.png`, `skip-focused-mobile.png`, `skip-target-mobile.png`. Desktop link and mobile target screenshots were visually inspected: link is unobscured with a visible outline; main has an inset keyboard-focus outline. Both profiles passed keyboard tests. This is automated/browser inspection evidence, not founder manual or screen-reader acceptance.

Windows checkout assumption corrected: local core.autocrlf is true. Explicit LF rules now cover frontend/generated files, Python, JSON, Markdown and YAML, preserving CRLF for PowerShell. `git check-attr eol` confirmed generated TS/client/schema LF and PowerShell CRLF. This prevents byte-comparison/formatter drift on subsequent Windows checkouts. Fresh clone/checkout behavior was not exercised on a separate machine.

### Limitations and remaining acceptance

- **Performed:** setup on this existing Windows workstation under Node 24, locked frontend reinstall, existing uv environment sync, all final gates, process-local demo/browser tests and visual focus screenshots. No system-wide tools changed.
- **Not performed:** fresh-machine setup, a path-with-spaces checkout, remote CI, Linux execution, human screen-reader/zoom acceptance or the founder's renewed manual skip-link check. Neither local results nor the added CI step name claim these passed. The local Git checkpoint now exists; no remote run or push was made.
- Installation emitted the existing ESLint 9 support warning; browser workers emitted the inherited NO_COLOR/FORCE_COLOR notice. Neither was suppressed. The generator installation reported zero npm advisories; that is a point-in-time package-manager result, not a security certification.
- Still synthetic, loopback-only and non-durable. Source metadata and approval objects are not authenticated; rejecting known provenance markers cannot detect complete malicious forgery. Future writes must enforce the documented provenance/consent/approver constraints. No real data, production identity, persistence, promotion, case workflows, research, agents or new UI features were introduced.
- Recovery checkpoint remains an ancestor. Create only the requested local reconciliation commit after verification; do not rewrite the baseline or push. The final response supplies the resulting commit ID; `git log -1 --oneline` identifies it locally.

### Exact founder recheck

1. Open a fresh Windows PowerShell terminal at `C:\DIS-OS`. Confirm `node --version` is v24.x, `uv --version`, and Python 3.14. On this workstation only, the ignored test runtime can be selected without changing the system: `$env:Path = 'C:\DIS-OS\.cache\node24-tools;C:\DIS-OS\.cache\node24\node_modules\node\bin;' + $env:Path`. Those cache files are not distributed with Git; use an approved Node 24 installation for fresh-machine acceptance.
2. With servers stopped, run `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\setup.ps1`, then `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1`. Expect 67 backend, 1 contract-drift, 5 frontend and 8 browser tests, no skipped required gate, and the final PASS line. Do not substitute the historical counts for these results.
3. Start `scripts/run.ps1 api` and `scripts/run.ps1 web` in separate terminals; open `http://127.0.0.1:5173`. Click the browser address bar, navigate/reload, press Tab once: Skip to workspace must appear at the top-left with a visible focus outline. Press Enter: main receives focus, scrolls into view and shows its inset outline. Press Tab again: the first sample record receives focus. Enter opens its source details. Repeat at narrow width/200% zoom, then record pass/failure and browser/version.
4. Confirm three viewer-visible synthetic records, no restricted/foreign record, visible sample disclaimer and source/owner/dates/version. API consumers must see no shipped authoritative record. Viewer audit must return 403; a foreign record ID returns concealed 404. Stewards/auditors retain their existing permitted audit access; no roles were added.
5. Stop API/reload for error, restart/retry for recovery. Stop both servers with Ctrl+C. Record manual skip-link, zoom and screen-reader results before declaring founder acceptance. Run fresh-machine/path-with-spaces and remote CI acceptance separately when authorized and available; do not start Sprint 1 automatically.

## Founder-provided manual keyboard acceptance — 15 November 2026

The founder reported the following successful manual keyboard checks on 15 November 2026 (Asia/Calcutta), following reconciliation commit deea2f6cc1047ee80d796e0b8f6bf6998ab77b9d:

- First Tab reveals “Skip to workspace”.
- Enter focuses main content with a visible outline.
- Next Tab focuses the first sample record.
- Enter expands its source, owner and dates.

This is founder-provided manual acceptance of that keyboard sequence, not a new automated run or a claim of complete accessibility conformance. It resolves the previously pending manual skip-link sequence only. Screen-reader, fresh-machine and path-with-spaces checks remain unverified; zoom and remote Windows/Linux CI acceptance are not established by this report. Sprint 1 has not started.

Publication preflight on 15 November 2026: local main contained the reconciliation commit and the starting working tree was clean, with no remote configured. GitHub repository metadata for Sree1959GIT/DIS-OS reported visibility public, contrary to the requested private destination. No visibility change was authorized or made. The destination branch listing was empty. Origin addition and push are withheld until the destination is confirmed private; no CI result is claimed from this blocked publication. Pre-push review covered 60 tracked filenames/current committed files and 83 reachable historical blobs: no suspected credential-pattern matches or tracked generated local data were found, and no secret values were printed. This bounded review is not a security certification. Only this documentation changed; application tests were not rerun for the acceptance record.

## Private GitHub publication and remote CI — 15 November 2026

The founder changed Sree1959GIT/DIS-OS to private and confirmed access. GitHub repository metadata then confirmed visibility private and push permission. The starting working tree was clean, origin was absent and git ls-remote showed no destination refs. Added origin https://github.com/Sree1959GIT/DIS-OS.git and pushed main normally with upstream origin/main; no force-push or history replacement. Published source commit: a8a6762130119f3fd1009dbcb5507e3c0adc9beb. Reconciliation deea2f6cc1047ee80d796e0b8f6bf6998ab77b9d and recovery baseline 4029adc1f389b377b1f0de0b12b0b87231edd864 remain ancestors. This supersedes the earlier publication privacy blocker; it does not rewrite that historical preflight record.

[First push Actions run](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43687763627) completed both jobs successfully. Actual hosted logs report Node 24.22.2 and Python 3.14.10 on both operating systems (the workflow pins uv 0.11.31):

| Hosted job                                                                                                  | Observed outcome                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [Linux / ubuntu-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43687763627/job/132731726034)    | Setup, all required checks and artifact upload passed; 67 backend, 1 contract-drift, 5 frontend and 8 browser tests; final PASS line |
| [Windows / windows-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43687763627/job/132731726272) | Setup, all required checks and artifact upload passed; 67 backend, 1 contract-drift, 5 frontend and 8 browser tests; final PASS line |

Both logs contain `PASS: all Sprint 0 gates completed.` Windows correctly omitted the Linux-only Chromium OS-library step; no required validation gate was skipped. No CI failures or code fixes were necessary. Local Git authentication was used without printing/storing credentials; Actions job status/logs were read through the existing GitHub connection. The earlier tracked-file/history review found no suspected secrets or tracked local artifacts; this follow-up changes documentation only. HANDOVER formatting was checked with the installed Prettier toolchain before the separate documentation checkpoint.

Remote clean-runner Windows/Linux setup and CI are now verified for the linked source commit. This is distinct from founder fresh-machine acceptance, which remains unverified. Screen-reader, founder fresh-machine, path-with-spaces and manual zoom checks remain unverified. The founder-provided manual keyboard acceptance above remains recorded as such. No new product capabilities, deployment, Sprint 1 work, reference-repository changes or publication outside DIS-OS occurred.

## Sprint 1 — cases, evidence and governed review (15 November 2026)

Status: Sprint 1 engineering complete: full local gates and Windows/Linux CI passed on the final application code. Founder workflow acceptance remains pending. This section supersedes historical scope descriptions above for the current sprint. Starting history contained 6469301d7295bf3f154e4ad686852a6decb4def1 on main, origin/main matched, and the working tree was clean. All changes are Sprint 1 task changes; no unrelated changes were overwritten. Original Sprint 0 folder, Founder-OS and BOLT were not accessed or modified. Sprint 2 has not started.

Delivered: complete manual browser/API cases with title/question/options/constraints; server-scoped source metadata and consent references; exact-version excerpts with locators; typed record relationships; linked explicit assumptions and guarded factual classification; role/prerequisite-aware human lifecycle controls; immutable revision histories; expected-version conflict handling; case-scoped audit with actor/reason/time/version and relevant denied actions. The established shell remains, with a Decision cases entry and an explicit public local demo-session selector. Loading, empty, required-field/server validation, denied access, reload and retry states are covered.

Storage choice: retain in-memory adapters because Sprint 1 specifies no persistence. Cases, sources, excerpts, claims, versions and audit reset on API restart. All HTTP-entered material receives immutable demo consent; even a manually reviewed canonical record remains non-authoritative and cannot establish a real factual claim. Factual creation/update requires eligible current exact-version excerpts/source or fails with an instruction to save an assumption. Isolated non-demo unit fixtures test positive eligibility without shipping real data. No URLs are fetched and no uploads are processed.

Decisions: ADR 0003, current architecture/schema and business-1.1 policies specify actor permissions, forward-only transitions, review/expiry prerequisites, source-version binding, delegated local stewardship, immutable reviewed content, versioned relationships and case scope. CaseStore/AuditStore share a lock so audit failure prevents a resource change. This is process-local atomicity, not production persistence. Existing read/audit permissions are preserved; analysts prepare and stewards review. Canonical review approval binds case/record/new version, actual demo subject, time and policy; it is not verified production identity.

Normal demo ports 8000/5173 were already in use during browser checks. Existing processes were preserved. Tests now own isolated 18000/15173 ports and never reuse listeners. An exact additional HTTP loopback origin is validated server-side; foreign origins/clients remain denied. Restart any existing old demo processes manually to load Sprint 1, accepting their data reset.

### Verification evidence (current sprint)

Final full local command: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` with process-local Node 24 PATH. Exited **0**, ending **`PASS: all required DIS-OS gates completed.`** No required gate was skipped, disabled or retried. This current gate label replaces the historical Sprint 0 label; historical evidence above is unchanged.

Actual environment: Windows NT 10.0.26300.0, Windows PowerShell 5.1.26100.9818 for the full script (outer terminal PowerShell 7.6.9), Python 3.14.7, uv 0.11.31, Node 24.22.3 and npm 11.6.2. Used the existing ignored project-local Node 24 runtime/launchers; no system-wide installation changed. Dependencies/lock files are unchanged. Existing installed environments were used; setup on a fresh machine was not performed this sprint.

| Required gate                               | Actual final result                                                                                                              |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| PowerShell setup regressions                | PASS: five Node boundaries and native invocation                                                                                 |
| Python format, lint, strict types           | PASS: 18 files                                                                                                                   |
| Backend unit/API/scope/lifecycle/audit      | **105 passed**, none skipped                                                                                                     |
| Live OpenAPI and generated TypeScript drift | PASS                                                                                                                             |
| Intentional incompatible temporary schema   | **1 passed**; mismatch rejected, intended schema passed and committed bytes preserved                                            |
| Frontend format, lint, strict types         | PASS                                                                                                                             |
| Frontend unit                               | **8 passed**                                                                                                                     |
| Vite production asset build                 | PASS: 32 modules                                                                                                                 |
| Desktop/mobile Chromium                     | **16 passed**, including complete case/evidence/review/audit, keyboard, axe, denied access, retry and delayed audit cancellation |

Final local output: `.cache/sprint1-final-gates.log` (ignored). Browser report: `frontend/playwright-report/index.html`; case screenshots in `frontend/test-results/case-workflow-desktop.png` and `case-workflow-mobile.png`. Both responsive case screenshots were visually inspected; automated no-overflow, keyboard and axe results are not human screen-reader/zoom acceptance. Browser workers emitted the existing NO_COLOR/FORCE_COLOR notice; it was not suppressed.

Development verification found and corrected strict browser locators, typed client fixtures and a source/excerpt-edit shape defect. The latter's two regressions failed before correction, then passed: invalid shape now returns an audited 422 without changing content/version. The final complete suite followed all code changes; preliminary targeted/full runs are not substituted for that result. Published error contracts cover both structured input validation and policy failures.

Pre-push review: origin main still matched 6469301d7295bf3f154e4ad686852a6decb4def1; GitHub metadata confirmed private and push permission. Reviewed 70 tracked/new project files for common credential patterns and generated local data; no suspects were found and no values were printed. This bounded scan is not a security certification.

Initial source commit 068f8782b34111e9cc420c28fe7a0798da215cc8 was pushed normally to the existing private origin/main. Both [Windows](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43699973953/job/132768749471) and [Linux](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43699973953/job/132768749619) completed setup and all required gates successfully: 105 backend, 1 contract-drift, 8 frontend and then 14 browser tests, ending with the current PASS line. Logs show Python 3.14.10 and Node 24.22.2. The Linux-only OS-library installation is correctly skipped on Windows; no required gate is skipped. Hosted action-runtime Node 20 deprecation warnings remain; application checks use Node 24.

Final UI review then found a delayed audit response could populate the view after changing cases. The new browser regression failed before the fix; pending requests now abort on case change/refresh/unmount and updates also check the selected case. Both profiles passed the targeted regression, then the entire local suite passed again with **16** browser tests as recorded above. Current threat-model documentation covers governed writes, concurrent changes, local demo authority and non-durable audit.

Final application commit **b726332771a72627574bf8ebd7e512f005a78b16** passed the full [Actions run](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43700581725), including the audit correction:

| Hosted job                                                                                                  | Actual result                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [Windows / windows-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43700581725/job/132770605594) | Setup, all required gates and browser evidence upload passed; 105 backend, 1 contract-drift, 8 frontend and **16 browser** tests |
| [Linux / ubuntu-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43700581725/job/132770605883)    | Setup, all required gates and browser evidence upload passed; identical counts                                                   |

Both hosted logs report Node **24.22.2**, Python **3.14.10** and `PASS: all required DIS-OS gates completed.` No required tests/gates were skipped or retried; the Windows Linux-only dependency step is intentionally inapplicable. No CI failures occurred. Remote clean-runner setup is verified for these commits, distinct from founder fresh-machine/path-with-spaces acceptance. This closing documentation-only checkpoint records observed results; its final commit ID and corresponding CI outcome are supplied in the closing report. No application changes followed the verified code commit.

### Windows founder acceptance

1. Use Python 3.14, uv and Node 24. Run `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\setup.ps1`, then `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` (test ports 18000/15173 must be free). Expect 105 backend, 1 contract-drift, 8 frontend and 16 browser tests plus the final PASS line above. Normal demo processes can remain running during tests; stop/restart them before using the new app code. No Docker, model account, microphone or GPU is required.
2. In separate terminals run scripts/run.ps1 api and scripts/run.ps1 web; open http://127.0.0.1:5173/?view=cases. Confirm the local demo/reset/confidential-data warning and Analyst session label. Create a case with its question, two options and a constraint. Reload/revisit it from the case list; edit the question with a change reason.
3. Add a manual source title/reference and consent/permission reference with future review/expiry dates (UTC). Confirm a draft source, owner/version/provenance details and no fetched page. Mark extracted with a reason as Analyst. Switch to Steward, then explicitly mark validated and canonical with separate review reasons. Confirm the record remains not eligible for factual support.
4. Capture an excerpt from that reviewed source, including page/section locator. Link it to a proposed factual claim: expect rejection and guidance. Save it as an explicit assumption instead. Review the excerpt through extracted/validated/canonical as Steward. Confirm the assumption retains the selected excerpt version and is never silently converted into a fact. A source changed after capture requires a new excerpt before further review; there is no silent rebinding.
5. Load case audit as Steward/Auditor; confirm case-only changes/review reasons, actor/time/version and transition states. Switch to Viewer: verify no edit/review controls or retained audit contents. Restricted cases/records must be concealed from Viewer. Unknown case links should show a denied state with a way back to accessible cases.
6. Exercise keyboard navigation, native details, visible focus and required inputs. The prior founder-accepted Sprint 0 skip sequence is preserved; new workflow keyboard/axe automation does not imply new screen-reader or manual zoom acceptance. Test an interrupted API request and retry, and simultaneous stale edits (reload is required after conflict). Stop/restart API only when prepared to lose all demo data.

### Limits and next gate

No production identity, confidential-data approval, persistence, durable audit, retention/revocation UI, per-person case assignments, cross-case sharing, uploads, model/synthesis, engines, external research, voice, autonomous agents or graph infrastructure. Relation labels record intent; they do not automatically change the target lifecycle. Case/claim old snapshots are retained internally and event versions are inspectable; full historical case/claim content browsing is not added. Local role membership and approval are explicit simulations. Source markers alone cannot authenticate wholly forged metadata; real-data use remains prohibited.

Screen-reader, founder fresh-machine, path-with-spaces and manual zoom checks remain unverified. Previously accepted manual keyboard evidence is preserved. Founder Sprint 1 workflow acceptance is pending. After local and remote checks pass, review this sprint's acceptance steps and risks; request Sprint 2 separately. Do not claim improved decision accuracy or start Sprint 2 automatically.

## Sprint 1 acceptance findings and bounded corrections — 16 November 2026

Status: Sprint 1 acceptance fixes engineering complete; full local and Windows/Linux CI passed. Human/founder acceptance limits below remain separate. This is Sprint 1 follow-up only. Baseline main/origin main was 004ff6c9c96d0dd6379262c1b7d8e563e058c20f with a clean working tree. No unrelated changes were present. Founder API/web listener PIDs 23056/4124 on 8000/5173 were recorded and preserved; tests own 18000/15173, refuse reuse and never call the founder API. Reference repositories/folders remain untouched. Sprint 2 has not started.

Read AGENTS, the architecture amendment, Sprint 1 prompt, operating guide, HANDOVER, current policies/schema/testing strategy and the prior `.cache/acceptance-20261116/REPORT.md`; inspected original screenshots before writing code. The prior automated acceptance passed 16 browser tests plus functional/keyboard/narrow/native-200% checks, but a wording-only revision changed an excerpt link from v1 to current v4, historical content had no inspection control, and canonical retirement guidance displayed a premature-expiry message. Those are observed browser findings, not founder or screen-reader acceptance.

Changes (ADR 0004): ClaimUpdate preserves stored exact links when evidence_change is omitted/null. Explicit compare-and-replace requires previous/replacement ID/version tuples, expected claim version, scoped target checks and a reason; the audit event records actual old/new links and claim versions, and the adapter verifies its delta before committing. Legacy evidence arrays on updates now fail 422; regenerate clients from projection 1.2/OpenAPI. Creation still accepts its original exact evidence array. The editor selects composite ID/version values, retains historical saved options and sends a replacement only after selection changes.

The existing in-memory immutable versions already suffice: a new claim-bound inspection endpoint returns the exact linked excerpt and captured source/version/reference after tenant/workspace/case/role plus both current/historical record ACLs pass. Missing/denied history returns no partial content and never substitutes latest. The read-only inspector includes keyboard focus/return, loading, error/retry and abandoned-request cleanup; Viewer can inspect allowed links without gaining write/audit permissions. Computed expiry_status is separate from action guidance, so authorized retirement remains clear before expiry. Transition prerequisites and reasons remain enforced.

Durable evidence location: `docs/testing/evidence/sprint-1-acceptance-2026-11-16/` as documented in TEST_STRATEGY.md. Its README, local-results.json, ci-results.json, native zoom measurements, original defect and corrected fictional screenshots are committed with the fixes; ignored caches and expiring Actions artifacts are supplemental only. Visually inspected exact-history, v1-preservation, native-zoom and retirement screenshots confirm readable content, correct labels and visible focus.

Targeted verification: three independent backend regressions failed before fixes, then passed; nine focused preservation/history/ACL/expiry/replacement/audit regressions passed. All four final desktop/mobile functional and native-zoom cases passed before the full suite. Browser development corrected a prefilled textarea locator to use its accessible textbox name and made the separate native-zoom window explicitly desktop rather than inheriting iPhone emulation. A combined two-browser test hit the existing 30-second limit under full-suite load; its independent native-zoom coverage was split into a separate test with all assertions retained. Timeouts, retry settings and checks were not relaxed. One earlier full invocation stopped at formatting during test edits. These preliminary failures are not closure evidence.

Final command: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` with process-local Node 24 PATH, exit **0**, ending **`PASS: all required DIS-OS gates completed.`** All mandatory gates executed; no skips or automatic retries. Actual local environment: Windows NT 10.0.26300.0, Windows PowerShell 5.1.26100.9818, Python 3.14.7, uv 0.11.31, Node 24.22.3, npm 11.6.2, Playwright 1.65.0 and Chromium 158.0.8127.18. Existing locked installations were used; no dependency/lock or system tool changes. Setup on a fresh machine was not exercised locally.

| Final local gate                             | Actual result                                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| PowerShell setup regressions                 | PASS: five boundaries and native invocation                                                                                     |
| Python format/lint/strict types              | PASS: 18 files                                                                                                                  |
| Backend unit/API/authorization/history/audit | **114 passed**, no skips                                                                                                        |
| Live OpenAPI and generated TypeScript drift  | PASS                                                                                                                            |
| Deliberate incompatible temporary schema     | **1 passed**: rejected drift, restored intended schema and preserved committed bytes                                            |
| Frontend format/lint/types                   | PASS                                                                                                                            |
| Frontend unit                                | **9 passed**                                                                                                                    |
| Vite production asset build                  | PASS: 33 modules                                                                                                                |
| Desktop/mobile Chromium                      | **20 passed**, including all retained regressions and new exact-history/explicit-replacement/keyboard/narrow/native-200% checks |

The browser flows prove v1 remains after wording-only save and reload while current excerpt content is v4; exact v1 text and captured source v4 are inspectable even when current source is retired v5; a denied response displays no old content; an explicit v4 selection survives reload and audit records actual v1 → v4. Viewer can read the permitted history without edit/review/audit access. At native zoom, chrome.tabs.getZoom returned 2, a 1280px window exposed a 640px CSS viewport with devicePixelRatio 2 and scrollWidth 640, keyboard inspection/close and wording-save/reload preserved v1. Narrow 320px inspection had no horizontal overflow. Axe found no violations in the tested open-history states. These are automated browser observations, not human screen-reader acceptance. The existing NO_COLOR/FORCE_COLOR notice was not suppressed.

Verified application commit **f6f3f0dce4d3956a4c53e761268433f2e07a0146** was pushed normally to the existing private origin/main. [Actions run 43890409299](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43890409299) completed successfully on both operating systems:

| Hosted job                                                                                                  | Observed result                                                                                                             |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [Windows / windows-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43890409299/job/133379754166) | Locked setup, all required gates and evidence upload passed; 114 backend, 1 contract-drift, 9 frontend and 20 browser tests |
| [Linux / ubuntu-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43890409299/job/133379753991)    | Locked setup, all required gates and evidence upload passed; identical counts                                               |

Both hosted logs report Node 24.22.2, Python 3.14.10 and the final `PASS: all required DIS-OS gates completed.` Native zoom tests passed in both matrix jobs. The Windows-only inapplicability of Linux Chromium library installation is not a skipped validation gate. No hosted failures, retries or assertion changes were needed. Existing major-tag action-runtime deprecation notices are unchanged. This verifies clean-runner setup/CI, not founder fresh-machine or path-with-spaces acceptance. Closing documentation records these observed code-commit results; the final documentation commit/CI outcome is supplied in the closing report. No application code changed after the verified commit.

Founder recheck: preserve any current demo data until ready to lose it. The old API process is deliberately not restarted; it will not implement the new route/contract until you explicitly restart it. With Node 24/Python 3.14/uv available, run `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` using free ports 18000/15173; expect 114 backend, 9 frontend, 1 contract-drift and 20 browser tests, plus the final PASS line. When ready, restart API/web for the new code, create fictional source/excerpt and an assumption linked at v1, advance the excerpt, revise wording only and reload: the link must remain v1. Inspect it to see the old excerpt and captured source version, then explicitly choose current v4 and save with a reason; audit must show v1 → v4. Check Viewer read-only history, focus/close/retry, narrow/200% layouts and independent expiry/retirement labels.

Limits unchanged: public local demo identity, synthetic-only factual boundary, loopback-only operation, in-memory process-lifetime snapshots/audit and restart reset. No production authentication/storage, real data, automatic promotion or new Sprint 2 features. Human screen-reader, founder fresh-machine, path-with-spaces and manual accessibility/zoom sign-off remain unverified. Automated browser/axe/native zoom results do not establish human screen-reader acceptance.

## Sprint 2 — deterministic engines and quantitative lineage — 16 November 2026

Scope: Sprint 2 only. Recovery baseline **bb996a8975b71d9ded71efba4acf34cbc684efe9** was HEAD/main/origin main and the starting working tree was clean. Read the required instructions, architecture amendment, Sprint 2 prompt, operating guide, current handover, schema/governance and testing documents before coding. No unrelated changes or reference repository edits. Existing demo identity, backend layout, case/evidence workflows and locked dependencies are retained. Test servers own 18000/15173 and refuse reuse; no founder service/data was restarted or reset. No listeners on founder ports 8000/5173 were present when this sprint began.

### Working behavior and decisions

ADR 0005 records the bounded choices. Four pure engines now support weighted benefit-oriented option comparison, risk-neutral EMV/backward-induction trees, seeded independent-sum Monte Carlo with Uniform/Triangular/Bernoulli variables, and explicit binary-likelihood or beta-binomial updates. Model cards in `docs/models/` define applicability, formulas, assumptions, required inputs, resource limits, rounding and examples. Missing/inconsistent/non-finite/out-of-bound values are declined. There is no supplied prior, probability, distribution, exchange rate or silent normalization; weight normalization requires an explicit choice.

Private Decimal precision 40/half-even, six-place canonical outputs and independently two-place currency display replace floating-point ambiguity. Simulation records stdlib random.Random/MT19937/getrandbits(64), Python/Decimal/libmpdec versions, ordered distribution parameters, sample count, seed and nearest-rank percentile method. Replay guarantees cover the same specification/formula/runtime; new UUID/time/actor/audit and contextual warnings may differ. Resource caps reject rather than truncate workloads/history.

QuantitativeInput is a governed synthetic ContextRecord specialization with exact case snapshot, explicit acknowledged numeric assumptions, units/currency/horizon, exact evidence references, owner/consent/freshness/retention and immutable revisions. Every run appends a schema-2.0 CalculationResult containing input/case/evidence/source snapshots, engine/formula/runtime/configuration lineage, outputs/warnings, actor/time and audit reference. Changing input/evidence/case data never rewrites an old result. Current/historical ACLs still apply to retained content. Reaching the input review boundary warns on a new illustrative run; it never enables factual support. No calculation promotes any record or supports real-world claims.

Case-scoped typed routes, QuantitativeStore and the existing in-memory adapter boundary enforce server identity, tenant/workspace/case/role and record/evidence access before computing or returning data. Analyst/Steward prepare/revise/run; Viewer/Auditor inspect allowed records/results only. Revision reasons/CAS conflicts, scoped read/write/denial audit, append-only results and atomic audit failure are tested. Shared exact-reference evidence inspection preserves Sprint 1 historical links. OpenAPI/generated frontend contracts and deliberate mismatch protection remain mandatory.

The existing browser style now includes Quantitative analysis: choose a model, enter explicit parameters or explicitly load a labelled fictional worked example, acknowledge assumptions, save a versioned input, separately run with a reason, inspect retained parameters/captured case/evidence and revisit immutable history. Results show ranges/contributions, sensitivity/trade-offs, “what would change this” and conditional-model warnings. Loading, validation, denied/read-only and retry states are provided. Synthetic probabilities, preference scores and simulation percentiles are never labelled measured confidence.

### Verification and durable evidence

Full local `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` completed with exit 0 and **`PASS: all required DIS-OS gates completed.`** All mandatory gates ran; none skipped, disabled, weakened or automatically retried. Actual environment: Windows NT 10.0.26300.0; checking shell Windows PowerShell 5.1.26100.9818 (automation host PowerShell 7.6.9); Python 3.14.7; uv 0.11.31; process-local Node 24.22.3/npm 11.6.2; Playwright 1.65.0/Chromium 158.0.8127.18. Existing locked installations were reused; no system/dependency/lock changes or fresh-machine setup were performed locally.

| Required local gate                          | Observed result                                          |
| -------------------------------------------- | -------------------------------------------------------- |
| PowerShell boundaries/native invocation      | PASS                                                     |
| Python format/lint/strict types              | PASS, 25 files                                           |
| Backend unit/API/authorization/history/audit | **177 passed**                                           |
| Live OpenAPI/generated frontend drift        | PASS                                                     |
| Intentional temporary incompatible schema    | **1 passed**, rejected drift and restored intended state |
| Frontend format/lint/strict types            | PASS                                                     |
| Frontend unit                                | **13 passed**                                            |
| Production asset build                       | PASS, 36 modules                                         |
| Desktop/mobile browser                       | **32 passed**, including native 200% zoom                |

`docs/testing/evidence/sprint-2/` retains local results, exact worked-example JSON, fictional screenshots, native zoom measurements and separately observed CI evidence. The ignored `.cache/sprint2-final-gates.log`, Playwright reports/traces and expiring hosted artifacts are supplemental. Known-answer, normalization/probability, half-even/extreme/zero/missing, dimensional mismatch, monotonicity, private Decimal context, concurrent seeded replay, bounded workload, exact review/expiry boundaries and immutable case/input/evidence/result regressions passed. Existing freshness, approval, synthetic provenance, role and historical-denial regressions remain intact.

Browser flows exercise each engine from case creation through save/run/reload and read-only Viewer inspection. A history scenario changes input values and evidence while the old output and exact linked v1 remain. Native zoom factor 2 yielded CSS width/scrollWidth 640 and devicePixelRatio 2, with keyboard rerun, a new result and visible heading focus. Forms/results passed 320px no-overflow checks and tested result states had zero axe A/AA violations. Screenshots were visually inspected. These are automated browser observations, not human screen-reader or founder acceptance.

Preliminary full-suite native-zoom failures occurred in Chromium context closure after assertions passed. Two-worker concurrency bounds process/disk contention; all four retained native-zoom tests then passed together. Existing timeouts, assertions and zero retries are unchanged. Screenshot review corrected shared inspection wording to “saved link” for calculation use and added a regression; the closing full gate covers it. Existing NO_COLOR/FORCE_COLOR notices remain unsuppressed. These preliminary failures are not closure evidence.

### Observed Sprint 2 hosted CI

Application commit **30dac1a82d0f147cc726ddd1348caa2132807454** was pushed normally to the existing private DIS-OS origin/main. [Run 43908101425](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43908101425) completed successfully. Both jobs performed locked setup, every required gate and evidence upload, with **177 backend, 13 frontend, 1 contract-drift and 32 browser tests**, and the final PASS line. Hosted versions: Python **3.14.10**, Node **24.22.2**. No hosted failure/retry or scope expansion was needed.

| Hosted job                                                                                                  | Observed result                                                |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [Windows / windows-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43908101425/job/133442318449) | Success, including all native-zoom/keyboard/history cases      |
| [Linux / ubuntu-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43908101425/job/133442317972)    | Success, including Chromium OS libraries and all browser cases |

Durable `ci-results.json` records job steps and selected observed logs. The Linux-only library install is inapplicable on Windows, not a skipped test gate. Existing action-runtime deprecation notices are unchanged. Hosted clean-runner setup is verified; founder fresh-machine/path-with-spaces acceptance remains separate. The closing documentation commit adds only these observed results; its final SHA and CI outcome are reported in the closing response. No application code changed after the verified application commit. Sprint 2 engineering implementation is complete; founder acceptance remains pending. Stop before Sprint 3.

### Simple Windows founder acceptance

1. Preserve any demo information you need before intentionally restarting services: **all in-memory data/history resets on API restart**. With Python 3.14, uv and Node 24 available, run `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` with 18000/15173 free. Expect the counts above and final PASS. Then start current API/web through the existing run scripts when ready; use only fictional data.
2. Open Decision cases as Analyst, create a fictional case with options A/B, then open **Calculations and quantitative inputs → Prepare a new quantitative scenario**. Choose Weighted, explicitly load its fictional worked example, acknowledge assumptions, save, enter a run reason and run. Expect B=72/A=68 and illustrative warnings. Reload/reopen the calculation.
3. Revise A's Value rating from 80 to 90 with a revision reason/acknowledgement; save v2 and run with a new reason. Expect A=74. Open the first calculation: it must still show B=72/A=68 and input v1. Select historical input v1 and rerun: a new result retains v1 values. Inspect retained case context, parameters and any exact linked excerpt/source version.
4. In separate scenarios use the EMV worked example (Risky=10/Safe=15), Monte Carlo seed 42/N=1,000 (currency display p05=5.45/p50=48.75/p95=94.42), and binary Bayes (0.666667). Model-card JSON records six-place results. For beta-binomial explicitly enter alpha=2, beta=2, successes=3/trials=4: expect 0.625000. No values are inferred from text/evidence.
5. Try weights that do not sum to one, missing priors, inconsistent leaf currency/horizon or an excessive sample count: save must decline. Weight normalization is opt-in. Switch to Viewer: allowed results/history remain readable and preparation/revision/run controls disappear. Steward/Auditor case audit shows scoped reasons/actors/input revisions/calculation IDs. Calculations never change evidence lifecycle/authority.
6. Check Tab/Shift+Tab/Enter, visible focus, disclosures, narrow screen and 200% browser zoom. Human screen-reader, founder fresh-machine, path-with-spaces and manual accessibility/zoom sign-off remain open; automated axe/native zoom does not complete them.

### Limits, risks and stop boundary

Public demo identity, loopback-only in-memory storage/audit, synthetic inputs and restart/reset remain explicit. No persistence, production authentication, real data, automatically inferred numeric parameters, FX/discounting, correlation fitting, Bayesian credible intervals, LLM synthesis, agents, research, voice, graph, game theory, ABM or Sprint 3 functionality. Arithmetic is conditional on model/input suitability, not evidence verification or improved decision accuracy. The model cards identify assumptions that can invalidate usefulness. Founder acceptance remains separate; Sprint 3 requires a new request.

## Sprint 2 acceptance findings: bounded fixes — 17 November 2026

Recovery baseline **01a076f6d9a52962a17128565615c5b18ef765b8** was HEAD/main/origin main and the starting working tree was clean. No unrelated changes were present. Read AGENTS, the required architecture/prompt/operating documents, current handover/model/schema/testing documents and the named independent review before editing. Scope is only findings F1/F2; no optional winner explanation, tie label or Sprint 3 work. Founder-OS, BOLT and reference folders were untouched. No founder listeners were present on 8000/5173 at the start; no founder services/data were restarted or reset. All browser tests used their isolated 18000/15173 servers and refused reuse.

### Independent review evidence, retained as history

The 16 November review of baseline01a076f reported P2 incorrect Bernoulli support at probabilities0/1 and P3 obsolete Bayesian errors after an engine switch. It separately checked independent arithmetic/replay, history, scopes and usability. Its report, original fictional screenshots, rational/sampling oracle, observed responses and preservation/zoom/axe evidence are now preserved in `docs/testing/evidence/sprint-2/independent-review-2026-11-16/`, with source and repository-LF checksum provenance. The original cache is unchanged. These remain **review observations from before the fix**, not new successful tests. Earlier Sprint 2 evidence above is also historical and preserved.

### Fixes and version policy

ADR0006 records the choices. Bernoulli support now uses only low at p=0, only high at p=1 and both endpoints for interior probabilities. It applies coefficients before taking min/max, then adds independent contributions; negative coefficients reverse the bounds and zero contributes zero. Mathematical support remains separate from sample extrema and percentiles. The sampling loop, draws, generator, sample statistics, seed ordering and rounding are unchanged.

New Monte Carlo results explicitly use **engine1.1 / formula monte_carlo-1.1**; other engine families remain1.0 and schema remains2.0. Reproducibility accepts old1.0 and current1.1, with synchronized OpenAPI/generated frontend types. Stored1.0 results retain their original outputs/runtime/version, including the known old support defect; reads never recompute or repair them. A rerun appends a separate1.1 result. Three genuine baseline1.0 fixtures demonstrate unchanged sample metrics/details, and an API regression retains an old1.0 result while reading it alongside a corrected1.1 rerun.

Engine selection now aborts the prior editor request and clears error/busy status. Only the active submission can update its state; the signal reaches save/revise, list refresh and parent selection. Late errors/successes cannot populate the new engine or clear a newer pending status. Unmount aborts too. A request already accepted by the server may still have created its explicitly submitted input/audit; client cancellation is not rollback or deletion. This limitation is intentional and documented.

### New actual verification

Before correction, ten new backend regressions failed against the baseline (five support-value failures, five expected-version failures) and the browser regression failed on the stale alert. After correction, **78 targeted backend tests** and **eight targeted desktop/mobile browser cases** passed. The latter covers stale beta error removal, invalid/valid Monte Carlo recovery, held real201/422 responses while a new submission is pending, corrected p=0/p=1 signed support, unchanged prior result and reload/narrow history.

Final complete command: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1`, exit **0**, ending **`PASS: all required DIS-OS gates completed.`** No required gate, assertion or earlier regression was skipped, disabled or weakened; timeouts/two-worker concurrency/zero retries remain unchanged. One exploratory mypy invocation from the root lacked the backend project configuration; the documented backend invocation and complete gate passed. This is not an application defect or closure evidence.

Actual local environment: Windows NT10.0.26300.0, Windows PowerShell5.1.26100.9818 for checks, Python3.14.7, uv0.11.31, process-local Node24.22.3/npm11.6.2, Playwright1.65.0/Chromium158.0.8127.18, decimal1.70/libmpdec4.0.0. Existing locked installations were reused; no system/dependency/lock changes or local fresh-machine setup. Existing NO_COLOR/FORCE_COLOR notices were not suppressed.

| Required local gate                          | Actual result                                                |
| -------------------------------------------- | ------------------------------------------------------------ |
| PowerShell boundaries/native invocation      | PASS                                                         |
| Python format/lint/strict types              | PASS,25 files                                                |
| Backend unit/API/authorization/history/audit | **192 passed**                                               |
| Live OpenAPI/generated TypeScript drift      | PASS                                                         |
| Temporary incompatible-schema negative       | **1 passed**, intended state restored                        |
| Frontend format/lint/strict types            | PASS                                                         |
| Frontend unit                                | **13 passed**                                                |
| Production asset build                       | PASS,36 modules                                              |
| Desktop/mobile browser                       | **40 passed**, including retained keyboard/native200% checks |

New evidence belongs in `docs/testing/evidence/sprint-2/acceptance-fixes-2026-11-17/`: README, local results, fixed-state screenshots and separately observed code-commit CI. Ignored `.cache/sprint2-fixes-final-gates.log`, Playwright reports/traces and hosted artifacts are supplemental. Independent support answers include p0/p1/interior, signed/zero coefficients, near-boundary positive probabilities, rare outcomes missed by the finite sample and a mixed independent sum with support[31,47]. These are mathematical tests, not real-world confidence or decision-accuracy evaluation.

### Observed hosted CI after synchronization

Hosted follow-up: the first fix commit4b0b4a9 passed all Linux gates and all eight new Windows fix cases. Windows failed a retained Sprint1 history test (39/40) because the test changed roles before its source save completed. Artifact trace timing showed the new-role case read started25ms after the source POST began, before the76ms POST completed; the snapshot had no source. The test now explicitly waits for its existing Saved UI before role switching, preserving every assertion, timeout and zero-retry policy. Both targeted profiles passed, followed by a new complete local gate. No application behavior beyond F1/F2 changed. Final hosted results are recorded separately after observation.

Verified code/test commit **c28622a59aa5958ac646d71f38ae24bf7ea32452** (application fixes in parent **4b0b4a98470e5baa14056e0deb94aaeb6132bd06**) was pushed normally to the existing private origin/main. [Run44007814993](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44007814993) completed successfully. Both hosted jobs performed locked setup, all mandatory checks and artifact upload, reporting **192 backend,13 frontend,1 contract-drift and40 browser tests** plus the final PASS line. Actual hosted versions: Python **3.14.10**, Node **24.22.2**.

| Hosted job                                                                                                  | Observed result                                                                |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [Windows / windows-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44007814993/job/133787269628) | Success: all40 browser cases, including the synchronized retained history test |
| [Linux / ubuntu-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44007814993/job/133787269829)    | Success: all required gates and browser cases                                  |

`acceptance-fixes-2026-11-17/ci-results.json` retains job steps and selected observed logs; `ci-race.json` retains the earlier failure/diagnosis. The Linux-only OS-library install is inapplicable on Windows, not a skipped validation gate. Existing action-runtime notices remain. Hosted setup success is separate from founder fresh-machine/path-with-spaces acceptance. This closing documentation changes no application code; its final commit/CI is reported separately after following it to completion. Both confirmed findings are engineering-resolved; founder acceptance remains separate. Stop before Sprint3.

### Founder recheck and limits

1. Preserve any demo information before intentionally restarting the API: all in-memory records/results/audit reset on restart. When ready, start updated services with the existing run scripts; use fictional inputs only.
2. Prepare Monte Carlo with one Bernoulli variable low0/high100, coefficient1, probability0, samples100, seed0 and explicit assumptions. Save/run with a reason. Expect percentiles/mean **0** and support **[0,0]**. Inspect lineage for **1.1 / monte_carlo-1.1 / schema2.0**.
3. Revise probability to1 and coefficient to−2 with a reason. Run: expect support and all sample values **−200**. Reopen the first result and reload; it must still retain the earlier inputs/output. Existing1.0 records retain their old version/outputs; append a1.1 rerun rather than expecting a historical repair. Mixed-variable mathematical examples are in MONTE_CARLO.md.
4. Prepare Bayesian beta-binomial with alpha0/beta5/successes0/trials0. Save to show the expected error. Switch Engine to Monte Carlo: obsolete error/status must disappear. Invalid samples20001 must show a Monte Carlo error; samples100 with otherwise valid explicit inputs must save and run. Changing engines during a slow request must not display the old error or select the old input when its response arrives.
5. Run the full check command above with18000/15173 free; expect192 backend,13 frontend,1 contract-drift and40 browser tests plus final PASS. Recheck keyboard/narrow/zoom independently if signing off manually.

Limits remain public demo identity, loopback-only in-memory snapshots/audit, synthetic-only data and restart reset. Human screen reader, founder fresh-machine, path-with-spaces and manual accessibility/zoom sign-off remain unverified. Browser/axe results do not establish human acceptance. No optional UI improvements, production infrastructure, new models, promotion, research, synthesis or Sprint 3 capability was added. Stop before Sprint 3.

## Sprint 3 implementation and acceptance — 17 November 2026

Recovery baseline **00fee0c05fcbca791a4fd160e8ec8222ce99ebf8** was HEAD/main at a clean start and remains in history. Only DIS-OS was changed; no unrelated changes, founder listeners on8000/5173 or reference-folder activity were present. All tests used isolated servers18000/15173 with reuse refused. Existing locked dependencies and process-local Node24 were reused; no SDK, provider credentials, system installation, live external call or production deployment was added.

Implemented registry1.0, team/run schema3.0, provider output1.0 and business-1.3 server verification. Seven roles include mandatory Risk, Verifier and Advisor plus editable/removable preparation roles. The browser proposes teams with exact selected snapshots, explains roles/capabilities, saves bounded team revisions, requires approval/reason, shows progress/failures, cancels further work, inspects scoped history and explicitly links amended reruns. Snapshot case/evidence/source/calculation/input/assumption versions never silently advance. Team/control expected versions and scoped idempotency prevent duplicate acceptance. Terminal events/history are immutable, with audit binding enforced in the adapter.

Risk forms initial dissent before peer conclusions; shared simulator/inputs are not statistical independence. Registered tools are internal read-only scoped capabilities. The server independently validates exact eligible quotations, explicit assumptions and saved calculation metrics, rejects raw/stale/synthetic/forged support, unlineaged numbers, injected fields and Advisor reintroduction, and rechecks historical disclosure. No specialist can upgrade authority or automatically promote evidence. All council records remain synthetic/unverified and ineligible as factual support.

Exact limits/failure policies and contracts are in `docs/architecture/SPECIALIST_REGISTRY.md`; design choice ADR0007; model card `docs/models/COUNCIL_SIMULATOR.md`. Default run bounds: two global attempts/two active runs, 10s run deadline, 1s role deadline, one transient retry, 32768 simulated units and40000 simulated micro-USD. Full per-attempt allowances are reserved conservatively; external spend is zero. Optional operational failure permits labelled partial output only if mandatory checks pass; any invalid candidate blocks Advisor. Cancellation prevents later output acceptance, does not undo accepted audit/proposal writes, and is best effort for in-flight work. The simulator cooperates; no remote-provider cancellation claim is made.

### Verification status

Targeted council checks and the complete local gate results are recorded in `docs/testing/evidence/sprint-3/README.md` after execution. Browser/axe checks are automated acceptance, not human screen-reader acceptance. Windows/Linux CI must be followed separately after the implementation push; exact links/results are recorded with the closing evidence. No unperformed check is accepted by inference from test counts.

### Founder Windows acceptance

1. Use fictional data only. Preserve any information before intentionally restarting your API: all cases, inputs, results, council runs and audit reset. When ready, run existing API/web scripts from `C:\DIS-OS`; this work never restarts founder services.
2. As Analyst, create a fictional Stay/Expand case with a budget constraint. Add a manual synthetic source/excerpt; optionally save/run a quantitative example. In Specialist council, explicitly select the excerpt version and saved calculation, enter a proposal reason and propose the team.
3. Inspect exact captured inputs and role explanations. Remove/re-add an optional role, edit focus or lower a bound, enter an edit reason and save. Risk/Verifier/Advisor remain mandatory. Check approval, enter an execution reason and run. Expect bounded progress, server verification, separated assumptions/calculation references/uncertainties/counterarguments/actions and a visibly simulated Advisor. Synthetic evidence must yield no supported factual claim.
4. Inspect run events and exact snapshot/source/calculation/input versions. Reload and reopen the saved run. Newer source/case/input versions must not replace these snapshots.
5. Propose an explicit amendment. Set optional Librarian simulation to synthetic_claim with a selected synthetic excerpt, save and approve. Expect blocked verification and no Advisor. A different amendment with optional Business Analyst fail should be partial and clearly incomplete, not a complete recommendation.
6. On a new amendment, set Risk simulation slow, save/approve and cancel with a reason while running. Expect cancelled state, retained earlier events and no later released output. A new run needs a new explicit amendment/approval. Switch to Viewer: permitted history is readable and write/approval/cancel controls are absent.
7. Tab/Enter through proposal, role controls, approval, history and snapshot disclosure. Inspect320px and native200% zoom. Automated checks passed only where the evidence says so; founder manual zoom/sign-off, human screen-reader, fresh-machine and path-with-spaces checks remain outstanding.
8. With18000/15173 free, use Node24 and run `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1`; every required gate must run, with the final PASS line.

### Limits and provider readiness

Configured/simulated: deterministic fixed templates, exact saved assumptions/metrics, failure injection and bounded orchestration. Browser-tested: approved teams, verified/blocked runs, cancellation/amendment, history/lineage, Viewer, keyboard,320px,axe and native200% zoom. Live-provider verified: **none**. Focus text is retained but the simulator does not reason about arbitrary instructions. Free-form synthesis/semantic entailment, real token pricing, provider consent/redaction/credentials, live cancellation and operational evaluation remain unconfigured and require a separate approved integration. Public demo identity and process-local audit/storage are not production protection or durability. No accuracy improvement is claimed. Human screen reader, founder fresh-machine/path-with-spaces and manual accessibility/zoom sign-off remain unresolved. Stop before Sprint4.

### Actual Sprint 3 local closure evidence

Final complete `scripts/check.ps1` invocation exited0 with **214 backend**, **13 frontend unit**, **1 temporary contract-drift negative** and **46 desktop/mobile browser tests**; format, lint, strict typing, live OpenAPI/client synchronization, PowerShell setup boundaries and production build passed. Final line: **PASS: all required DIS-OS gates completed.** No required assertion, gate, timeout or earlier regression was weakened, disabled or skipped; browser workers2 and retries0 remain unchanged. The drift-negative check intentionally rejects an incompatible temporary schema and verifies the intended files are restored.

Environment actually checked: Windows NT10.0.26300.0, gate Windows PowerShell5.1.26100.9818 (automation host7.6.9), Python3.14.7, uv0.11.31, process-local Node24.22.3/npm11.6.2, Playwright1.65.0/Chromium158.0.8127.18. Existing locked installs were reused, with no system-wide change. NO_COLOR/FORCE_COLOR notices were not suppressed. Founder fresh-machine/path-with-spaces setup and live providers were not tested. Automated native zoom is not founder manual acceptance.

All22 targeted council regressions passed. Six new desktop/mobile browser cases verify Tab/Space/Enter proposal/edit/approval, team edits, verification, cancellation/amendment, exact case/excerpt/source/calculation versions after revisions, Viewer, history, axe,320px and native200%. Visual inspection found a history label stuck on queued after completion; polling now updates the history entry before teardown. A regression requires the completed history label and read-only consumed-team controls. Per-role reservations now conserve aggregate usage including retries, with explicit assertions; cancellation signals on the event loop. Durable screenshots, measured zoom JSON, runtime/count manifest and full final gate transcript are in `docs/testing/evidence/sprint-3/`. CI is followed after the implementation push and recorded separately below.

### Sprint 3 remote closure

Implementation commit **798ef163a4dc99769144be09efd6e34aa1666eeb** was normally pushed to existing private `origin/main`, retaining the recovery baseline. [Run44032418159](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44032418159) completed successfully on both [Windows](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44032418159/job/133867247130) and [Linux](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44032418159/job/133867246803). Each ran the full required command:214 backend,13 frontend unit,1 drift-negative and46 browser tests, ending with the required PASS. Hosted Node24.22.2/npm11.19.1 differed from the separately recorded local patch versions; locked dependencies were retained. Linux-only Chromium OS-library installation is inapplicable on Windows, not a skipped validation gate. Existing action-runtime deprecation notices were not suppressed or mistaken for application failures.

`docs/testing/evidence/sprint-3/ci-results.json` retains observed job steps and selected count/PASS logs. No secrets or unexpected local data were found in the filename-only pre-push review; all12 committed browser artifact hashes match the durable manifest. The working tree was clean after the implementation push. This closing documentation commit changes no application behavior; its own final commit/CI is reported after following it to completion. Sprint3 engineering scope is implemented and simulated/browser/hosted checks passed. Founder manual acceptance and the previously listed human/environment/provider gaps remain separate. No live provider or accuracy claim is made. Stop before Sprint4.

## Sprint 3: four acceptance findings corrected — 17 November 2026

Recovery baseline **9a40af4d4e3e6f67d232a039d9f0dada66cc6fe1** was HEAD/main/origin main at a clean start and is retained in history. No unrelated changes were present. Work is limited to the four confirmed findings; no optional focus improvement, live provider, permission/promotion workflow or Sprint4 feature was added. Founder-OS, BOLT and reference folders were not accessed or modified. Founder services/data were preserved. Standard gates used isolated18000/15173 with reuse refused; separate actual fixture rechecks used18231/15231 and were stopped afterward.

### Changes and immutable-history policy

1. Selected history now uses one abort/epoch request owner. Refresh withholds analysis immediately, loads current history and fetches the selected run again afterward. Denied/unavailable access clears the selected run and cached council snapshots. Stale successes/failures cannot restore quotations, specialist output, Advisor content or old alerts, nor clear a newer failure. Polls cannot supersede a manual operation. Unknown/inconsistent release state is withheld. A successful history retry clears its obsolete read error while preserving unrelated action failures.
2. Provider input/tool contract1.1 uses a numerical whitelist and recursive domain checks. Quantitative Analyst gets numeric specification, explicit assumptions, outputs/reproducibility/time and exact references, without embedded evidence/source/consent/approval/owner metadata. Other calculation readers get the same restricted DTO. Full authorized lineage remains unchanged in user-facing historical records. References do not confer retrieval capability. Tool/member/selection and tenant/workspace/case/role checks remain, including reauthorization after waiting for provider capacity.
3. New run envelope3.1 records verification not_started/running/passed/failed/interrupted. Passing requires completed mandatory roles, server checks, Advisor membership checks and a final transactional complete-set recheck at one evaluation time. Expiry while Advisor is running can reject publication. A failed/interrupted check releases no output; an optional operational failure may produce partial output only after mandatory verification completes. Started attempts are interrupted/cancelled after start; unstarted work alone is described as not started.
4. The view/UI separates execution-time verification from current release eligibility and checked time. Current withholding never overwrites original outcomes. Legacy3.0 reports remain immutable; a bare historical passed flag is not certified without completed mandatory witnesses, a final Advisor and completed/partial status. The UI labels unrecorded history conservatively. No early-terminated run receives a new false positive report.

ADR0008, registry/schema/architecture/governance/model documents describe the refinement. Existing case/quantitative endpoints, model formulas, role grants and limits are unchanged. OpenAPI/generated frontend contracts are synchronized. Verification still means supported quotation/eligibility/label/metric checks, not semantic truth or independent expert consensus. Simulated units/reservations are not real tokenization, billing caps or remote cancellation guarantees. No live provider has been configured, installed or tested.

### Evidence separation and verification method

The original independent review is preserved unchanged under `docs/testing/evidence/sprint-3/independent-review-2026-11-17/`, with original-byte/repository-LF checksums and a portable evidence index. Its findings remain historical review evidence. New results/screenshots are separate under `acceptance-fixes-2026-11-17/`.

Backend regressions inspect complete nested provider payloads/tool responses, deny excluded domains/reference bypasses and queued dispatch after revocation, retain full user lineage, verify original reports/Advisor redaction and ACL revocation, and cover legacy early passes, timeout before/during verification, partial failure, cancellation and expiry during Advisor. Unit request-race tests deliberately ignore abort to check epoch ownership. Browser transport fixtures test stale/denied display and response races; separate actual browser/API rechecks use the review's isolated positive-eligibility/revocation adapter and custom provider with normal simulation selectors. These fictional eligible fixtures are never shipped or promoted through HTTP.

The actual recheck observed stale quotations and Advisor removed on refresh/reopen, denied history removed, recovered outage alert cleared, numerical provider payloads excluding evidence while full user lineage remained, and timed-out verification not started with a truthful interrupted attempt. Browser regressions retain keyboard,320px and native200% zoom checks. None of these results is human screen-reader acceptance. Final complete gate results and hosted CI are recorded after observation below.

### Actual local closure checks

The complete `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` finished with exit **0**, ending **`PASS: all required DIS-OS gates completed.`** All mandatory format/lint/strict-type, API/generated-contract, authorization-negative, unit, build and browser gates ran: **225 backend tests,22 frontend unit tests,1 temporary incompatible-schema negative and54 desktop/mobile browser tests passed**. New targeted regressions passed:11 backend,9 request-race unit and8 desktop/mobile browser cases. No required gate/assertion was skipped, disabled or weakened; browser timeouts/two workers/zero retries remain unchanged.

The first complete attempt found formatting in the new browser test; Prettier corrected it and all gates were rerun. After the final queued-dispatch authorization guard/regression, the full suite was run again for the counts above. OpenAPI/generated types match the intended schema; the drift negative restored it. See the new evidence README, local-results.json and full-gates.txt for actual results, methods and screenshots.

Actual local environment: Windows NT10.0.26300.0, Windows PowerShell5.1.26100.9818 gate/PowerShell7.6.9 automation host, Python3.14.7, uv0.11.31, process-local Node24.22.3/npm11.6.2, Playwright1.65.0/Chromium158.0.8127.18. Existing locked dependencies were reused without a system-wide installation. These results do not complete fresh-machine, path-with-spaces or human accessibility acceptance. Hosted CI is recorded separately after observation.

### Observed hosted correction CI

Implementation commit **25944cd2178a10755761eee84c9ba72a64a11fef** was pushed normally to the existing private origin/main. [Run44084170494](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44084170494) completed successfully. Both [Windows](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44084170494/job/134042125580) and [Linux](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44084170494/job/134042125022) performed locked setup, every required gate and artifact upload: **225 backend,22 frontend,1 contract-drift and54 browser tests**, with the final PASS line. Hosted Node24.22.2 was observed. The conditional Linux OS-library installation is inapplicable on Windows, not a skipped check. Job steps/selected logs are in the new evidence ci-results.json.

No hosted failure required a fix. This closing evidence update changes no application code; its final commit/CI is reported separately after completion. The native200% full-page screenshot is cropped by Chromium, so it is not complete visual/manual acceptance; native-zoom heading/keyboard assertions passed, with separate readable status and320px captures. Human screen-reader, founder manual zoom, fresh-machine and path-with-spaces acceptance remain outstanding.

### Founder Windows recheck

1. Use fictional data only. Preserve any information before intentionally restarting an updated API: all in-memory cases, results/runs and audit reset. This task does not restart founder services. Update API and web together when ready; an older API missing current eligibility fields must not be treated as permission to display analysis.
2. Create a fictional case and manual synthetic source/excerpt, optionally save a quantitative result, then propose/edit/approve a team. Expect visibly simulated execution, an execution-time pass only when verification completes, and a separate current release-eligibility check/time. A normal demo has no supported factual claims; eligibility of its labelled notes is not real-world truth.
3. Reopen the run and use Retry / refresh council history. Observe loading/checking before current analysis is shown. An unavailable API must clear council analysis; after recovery a successful retry must remove its obsolete outage alert. Permission-denied history must not retain the old selected content. Formerly eligible quotations becoming stale are verified with isolated test fixtures because shipped HTTP demo data intentionally cannot become factual evidence.
4. Use optional Business Analyst fail to see an explicitly partial result that can pass mandatory verification. Use a slow/timeout required role or a lowered whole-run deadline to see not-started/interrupted verification, no false pass and no Advisor. Cancel during activity with a reason: started work is identified as cancelled/interrupted after start, accepted audit events remain and no rollback is claimed.
5. Inspect saved calculation/input/evidence versions through authorized history. Full lineage must still be available to the user while the numerical provider sees only its allowed projection/references; recursive payload assertions and captured request evidence cover that internal boundary.
6. Run `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` with18000/15173 free under Node24. All gates must run. Keyboard/narrow/native zoom browser checks do not replace founder manual accessibility/zoom sign-off.

Remaining limits: public demo identity, loopback-only in-memory storage/audit and reset on restart; template specialists; no semantic entailment/accuracy or independent-consensus claim; provider SDK, credentials, actual billing/token limits and remote cancellation unconfigured/unverified. Human screen-reader, founder fresh-machine, path-with-spaces and manual zoom/accessibility acceptance remain outstanding. Optional focus work was deliberately not implemented. Stop before Sprint4.
