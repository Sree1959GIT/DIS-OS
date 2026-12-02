# Independent authentication-fix acceptance recheck

Fresh probes performed 1 December 2026; report finalized 2 December 2026 (Asia/Calcutta). Checkpoint: `d476476cda59200a99e43bc65770713977159eba`, `feature/local-authentication-foundation`.

## Verdict

**P1 PASS. P2 PASS. Interrupted-process behavior PASS for the observed API boundaries; supplemental durable audit/reservation row inspection UNVERIFIED. Hosted CI FAIL overall: Linux passed; Windows failed.** No new functional defect was reproduced in the two fixes. This is scoped independent evidence, not comprehensive authentication certification, production approval or a reliability guarantee.

Read AGENTS.md, current HANDOVER, both preserved original authentication reviews, the fixing-commit verification README, and relevant loader, authentication, transaction and browser-harness implementation. No source, committed documentation or existing evidence was changed. No installation, full suite, workflow trigger/retry, commit, push, PR or merge. All new artifacts and fictional stores are in this ignored directory. Only owned disposable processes were terminated; founder services/data were not accessed or restarted.

## 1. P1 — PASS

Fresh browser evidence: `browser-attempt2.json` and `browser-attempt2.mjs`. Two separate Chromium profiles used the actual offline HTTPS issuer and API with explicitly provisioned fictional managers. Certificate trust was limited to the fixture's SPKI.

Reproduction:

1. Sign in both managers. Obtain an actual authorized management response through Chromium and hold its delivery to the first Inspect request.
2. Manager two disables manager one through the real CSRF-protected API.
3. A newer Inspect reaches the server and is denied. The management form, directory and security-history block disappear and the current denial is visible.
4. Release the older authorized response. The form remains absent and the denial remains visible. The inspected screenshot also confirms the security-history block is absent.
5. Reload account status, explicitly re-enable the account as manager two, sign in again and Inspect. Authorized management access recovers.
6. Hold another authorized response, sign out through the browser, and release it: protected management content remains absent.
7. Sign in as the multiple-workspace fixture, enter an unsaved Analyst case title, switch to Viewer: the draft and create controls disappear. Logout-all clears workspace controls.

Twelve fresh browser assertions passed, including native 200% geometry and keyboard focus. No human screen-reader acceptance is claimed. Scope switching was freshly checked for draft clearing; every possible delayed-body/scope combination was not independently exhausted.

Screenshots: [denial after old success](management-old-success-withheld.png), [authorized recovery](management-recovered.png), [native 200% Viewer controls](native200-viewer.png). `management-new-denial.png` captures the denial before releasing the held response.

Implementation references: `frontend/src/management-loader.ts:7` (request sequence, exact auth-snapshot ownership, checks after fetch/body parsing, disposal); `frontend/src/AuthenticatedAccess.tsx:25` (actual ManagementControls wiring). The probe exercised this UI, not an extracted replacement loader.

## 2. P2 — PASS

Fresh independent API/storage probes: `audit.py`, `audit-results.json`. Fifteen checks passed. The script created a new authenticated SQLite fixture and used direct fixture session issuance only as setup; this batch is not additional OIDC protocol evidence. Administrative and self-service mutations used the actual API. Eviction exercised the authentication service inside the same transaction boundary used by login.

- A manager removed Steward membership, then disabled a separate Analyst account. Each target had two sessions. Every session_revoked event identified the manager's user/session as initiator, the actual affected user/session separately, the affected session's next version, and the exact supplied reason.
- Self-service logout-all identified the calling session as initiator for both affected sessions, including the other session.
- A sixth login evicted the oldest of five sessions: actor/session were null for the system initiator; affected user/session identified the victim; reason was exactly `System session-limit eviction`.
- Injecting sqlite3.IntegrityError when the required session_revoked audit was saved made membership removal/account disable return503. All identity-table rows remained identical and target sessions stayed valid. Corrected retries succeeded.
- The same required-audit injection during session-limit eviction rolled back both eviction and new login.
- Original versioned row payloads stayed byte-identical through later operations. Closing/reopening the database retained the exact final identity/audit rows.

Implementation references: `backend/src/dis_os/auth_service.py:85` (event projection), `:237` (login/eviction), `:281` (revocation), `:295` (self-service), `:351` (membership), `:397` (account changes); `backend/src/dis_os/auth_storage.py:52` (append-only inserts). This review does not assert that older pre-fix events were retrospectively corrected; they remain immutable.

## 3. Interrupted-process recovery — PASS observed behavior; supplemental inspection UNVERIFIED

Fresh script/results: `process-restart.py`, `process-results.json`. Eleven checks passed against an actual owned TLS API and a fresh authenticated SQLite file.

1. Prepare the fixture and an authorized Steward session, start API, create a fictional case, propose/edit/approve an exact Quick council team with registered Risk timeout simulation.
2. Observe run running, Risk running with attempts1, peers queued. Terminate only this API's owned process tree.
3. Restart the actual API using the same database path. Read the original run: status failed, verification interrupted, output collection empty, Advisor null; queued and interruption history events retained.
4. Replay the original idempotency key/team approval:202 returns the same failed run identity; listing contains exactly one run. No automatic resumed or duplicate execution was observed.
5. Revoke the session using the real logout endpoint. Both replay and historical read then return401, so a retained reservation does not bypass current authorization.

Health readiness was observed at4884.06ms and4740.73ms, inside the unchanged five-second bound. Owned termination exit1 is expected for deliberate taskkill, not a spontaneous application crash. Retained stdout/stderr and process observations are in the JSON.

Run/event history and effective idempotent replay were independently observed through the API. A subsequent proposed read-only inspection of stored business-audit rows, run versions and reservation counts did **not execute**: automatic approval review failed because workspace credits were exhausted. Therefore exact row-level business-audit/reservation inspection for this restarted store remains UNVERIFIED. P2's separate durable identity-audit inspection did complete. No claim of a newly completed comprehensive storage-fault matrix follows.

## 4. GitHub Actions and quota — exact-commit snapshot

Evidence: `ci-snapshot.json`, `windows-failure-excerpt.txt`. Inspected via read-only GitHub connector; no waiting, rerun or workflow trigger.

[Sprint gates run46639813537](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46639813537), run number51, **attempt1**, push on feature/local-authentication-foundation, exact SHA above. Completed **failure**. Started2026-12-01T11:47:22Z; updated12:03:55Z.

| Job | Attempt | Actual execution | Conclusion |
| --- | --- | --- | --- |
| [Linux / ubuntu-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46639813537/job/142615708514) | 1 | 11:47:25–12:01:34 UTC, 1 Dec | success |
| [Windows / windows-latest](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46639813537/job/142615709063) | 1 | 11:47:26–12:03:54 UTC, 1 Dec | failure |

Windows logs:437 backend passed,91 frontend unit passed,153 browser passed and3 failed. Failed required-check step; artifact upload succeeded. Linux required-check and artifact-upload steps succeeded. Local results were not substituted for hosted evidence.

Windows failures:

1. `frontend/tests/authentication.spec.ts:303`: actual API restart/logout scenario; taskkill reported PID5992 could not be terminated because there was no running instance. Established: process-termination command failure. The log excerpt alone does not locate this precisely between restart stop and final cleanup or establish the process-exit cause.
2. `frontend/tests/storage.spec.ts:269`: desktop native-zoom page did not show the expected Fictional restart desktop heading within5000ms. Established assertion failure, not merely cleanup. Underlying route/data/timing cause remains unverified.
3. `frontend/tests/storage.spec.ts:42`: mobile SQLite restart scenario; EBUSY unlink of its temporary demo.sqlite3. Established file-removal/cleanup failure; lock holder and underlying lifecycle cause remain unverified.

These remain reliability/CI blockers. No contention cause is asserted. Successful local or Linux runs do not explain them. No new full-suite reproduction was attempted.

Both jobs actually started and completed; artifact uploads succeeded. No explicit quota, storage-quota or billing blocking message was found in the inspected Windows log. The connector rejected the check-runs annotations endpoint as unsupported; no gh executable was found, so annotation-specific coverage is unavailable. **Account billing/quota balances are inaccessible.** This successful execution/upload does not prove unlimited or future capacity, and the calendar date was not used as evidence of a quota reset. The later local approval-review credits error is separate from GitHub Actions quota.

## Attempt ledger and limitations

- Browser attempt1: fixture prepare exceeded the review harness's five-second bound at5043.55ms, child had no observed natural exit and stdout/stderr were empty. No issuer/API/browser interaction occurred. Owned child was stopped. `browser-attempt1.json` preserves this setup failure.
- One predeclared diagnostic retry, using a new fixture: prepare3619.42ms, issuer3463.13ms, API4600.76ms;12 browser checks passed. Context closes658.81/900.64ms. This is non-reproduction of the startup problem, not proof of resolution.
- Audit batch: one invocation,15 passes, no retry.
- Interrupted-process batch: one invocation,11 passes, no retry.
- Supplemental restart database row inspection: blocked before execution by automatic approval review's exhausted-workspace-credits error. Not bypassed or represented as completed.
- The earlier committed full local gate437/91/156 pass is historical implementation evidence only. It was read, not rerun here.

No new functional fix defect was confirmed. Remaining blockers/unknowns: Windows CI failures and historical reliability cause; supplemental restart business-audit/reservation row inspection; broader untested auth race/fault permutations; human/environment acceptance; real-provider/MFA/recovery and production readiness. Real default-path release remains blocked.

## Repository preservation

Local HEAD and remote feature ref resolve to d476476cda59200a99e43bc65770713977159eba. Latest read-only local/remote check:

- main: `7fa55635ecd5e7e2242fd2d0e998453dafcad12a`, unchanged.
- checkpoint/pre-authentication tag object: `0d723d825a5c98b2e4f270b9938ebf695390e1f5`, unchanged.
- peeled recovery code: `934cd0cb266fc020e1be067f98963d5f7dedbea2`, unchanged.
- git status clean; no tracked diff. Final owned-process inventory found no Python/Chromium process referencing this review directory.

These were observed on1 December before report finalization, not a claimed new remote poll on2 December. Private fixture certificates, environment material, browser profiles and databases remain ignored local resources; do not publish them. Only this report and safe screenshots/JSON/log excerpts are suitable for sharing.
