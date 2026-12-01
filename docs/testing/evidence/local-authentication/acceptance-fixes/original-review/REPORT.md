# Independent offline authentication acceptance review — completed additional probes

Date: 1 December 2026 (Asia/Calcutta). Reviewed `135678703e9af331a0e7ef516b05f03bb538cdc9` on `feature/local-authentication-foundation`.

**Acceptance: FAIL. Two confirmed defects remain.** This report adds fresh browser, protocol, transaction, concurrency and historical-access evidence to the preserved [first independent review](../independent-auth-1356787/REPORT.md). It does not claim exhaustive security certification. No source, committed documentation or existing evidence was changed; no installation, full-suite rerun, commit, push, PR, merge, hosted-CI action or external-provider call occurred. All writes are new ignored review artifacts/disposable fictional stores. Founder stores/services were not opened, reset or restarted.

## Repository preservation

Read AGENTS, ADR0018, authenticated-access design/schema/acceptance matrix, LOCAL_AUTHENTICATION, HANDOVER and committed authentication evidence/reliability. Final read-only `git ls-remote` confirms:

- Feature HEAD local/remote: `135678703e9af331a0e7ef516b05f03bb538cdc9`.
- Main local/remote unchanged: `7fa55635ecd5e7e2242fd2d0e998453dafcad12a`.
- Recovery tag object unchanged: `0d723d825a5c98b2e4f270b9938ebf695390e1f5`; peeled code checkpoint `934cd0cb266fc020e1be067f98963d5f7dedbea2`.
- Tracked working tree remains clean. Review scripts, certificates, profiles and databases remain ignored; do not publish the private fixture resources. No owned review Python/Chromium service remained in the final process inventory.

## Ranked confirmed findings

### P1 — A late management response restores protected directory data after revocation

Source: `C:/DIS-OS/frontend/src/AuthenticatedAccess.tsx:25–40` (`ManagementControls.load`). Raw fetch has no request ordering/auth-generation guard. A newer denial clears local data, but an earlier success can subsequently set data and clear the error. Explicit account refresh remounts/clears the component; Inspect alone does not.

Fresh browser reproduction:

1. Prepare a new fictional database with two explicitly provisioned managers, each without business membership. Log both in through the actual HTTPS offline issuer in separate isolated browser profiles.
2. Obtain an actual authorized management response for manager one through Chromium. Hold its delivery to an Inspect request using Playwright response scheduling. No invented response data or authority is supplied.
3. Manager two disables manager one through the real CSRF-protected API. The server accepts the change and revokes manager one's session.
4. A newer Inspect request reaches the server and is denied. The management form/directory disappears and an access error appears.
5. Release the earlier authentic allowed response. The directory, membership editor and account controls reappear; the newer error disappears.
6. Explicit Reload account status clears them again.

Evidence: `browser-additional-retry.json`; [new denial screenshot](management-new-denial.png); [stale protected directory restored](management-stale-restored.png). The response scheduling deliberately reproduces network ordering. It is not a claim that the revoked manager can successfully mutate server data. This is a confirmed confidentiality/current-withholding defect.

### P2 — Administrative session revocations name the target as actor

Source: `C:/DIS-OS/backend/src/dis_os/auth_service.py:91`, `:278`, `:389`, `:417`. `revoke(session)` passes the target session to the event constructor, which uses its user as actor, including when a different manager initiated revocation.

Fresh browser-associated database inspection: manager two's account-status change correctly records manager two, but the associated revoked manager-one session's `session_revoked` event names manager one. The original independent membership-revocation probe observed the same problem for three target sessions.

Evidence: `browser-audit-attribution-target.json`, plus prior `../independent-auth-1356787/api-probes.json`. Reproduce by manager-changing another user's membership/status, then inspect the resulting change and session-revocation events. Scope/version revocation enforcement worked; audit attribution is misleading. The preliminary `browser-audit-attribution.json` includes an unrelated legitimate scope-switch revocation; use the target-filtered analysis for this finding.

## 1. Protocol enforcement — PASS for exercised offline boundary

Fresh additional probes exercised the actual issuer authorization ticket, authorization code store, S256 check, signed token creation and application callback/validator. In-process HTTP transport was used for adversarial protocol variants; actual TLS/browser exchange was separately exercised in both review browser sessions. No validator was replaced with a success stub.

Passed: wrong browser-bound state and forged state reject before exchange; consumed-state replay makes no new exchange; foreign redirect and plain PKCE reject; wrong verifier rejects and consumes its code; correct verifier succeeds once; replay rejects; all missing sub/iss/aud/iat/exp/auth_time/nonce reject. Five unknown-key validations inside cooldown made zero extra JWKS requests; after a deliberately elapsed cooldown, exactly one refresh accepted a newly signed key. Earlier independent probes rejected wrong issuer/audience/nonce/azp/signature/expiry/future authentication time and malformed/none tokens.

Evidence: `additional-api-retry.json` (32 checks passed across protocol and other areas), `additional-retry.py`; earlier browser results for real TLS callback and cookie handling. Full hostile slow-drip/oversize network-load behavior and every concurrent key-refresh permutation were not independently exercised. Real-provider interoperability remains UNVERIFIED.

## 2. Mode and identity isolation — PASS for tested paths

Earlier fresh probes: authenticated APIs reject demo bearer identity, Pending and manager cannot read business cases, foreign tenant direct IDs deny, Viewer can read permitted cases but cannot write. Source identity matching is exact configured issuer+subject; email and caller roles do not grant membership. No public/first-login manager.

New checks: Pending/manager/foreign identity denial on nested correction history and evaluation records; Viewer evaluation creation denial; caller-supplied role/tenant fields produce422 with no evaluation mutation. Separate managers in the real browser began without business membership. Fixture provision is explicit; it does not validate real-person identity or make demo mode secure.

## 3. Sessions, CSRF and browser state — FAIL

Passed new API checks: scope rotation invalidates the old cookie and retains original authentication/absolute-expiry time; absolute-expiry equality rejects even when idle timestamp is fresh; logout-all invalidates two sessions; required logout-audit failure rolls back session/event changes. Earlier CSRF, Origin/Host/forwarded-header, idle/recent-auth boundary, cookie flags and logout checks passed.

The P1 management race fails current withholding in the actual browser. Protected browser persistence was absent at earlier inspection; server access logs are disabled and callbacks strip code/state on success and rejection. Review-harness TLS errors exposed ephemeral fixture request details to tool diagnostics; they were not product logs and must not be treated as a product credential-leak finding. Those disposable services were stopped. Safe artifacts omit credential values.

The later additional multiscope draft journey stopped before editing because the reviewer looked for the Create case button inside a closed details section (`CaseWorkspace.tsx:636`). No application defect is inferred; that additional draft/scope/expiry/late-body matrix is UNVERIFIED. Original generation-based protection is visible in `auth-state.ts`; source inspection alone does not certify every race.

## 4. Authorization and concurrent work — PASS for exercised enforcement; FAIL for audit attribution

Fresh independent checks:

- Captured actor cannot commit after concurrent logout (401, no new case).
- Two current writers with the same expected case version produce one200 and one409.
- Session revocation while a deterministic provider is genuinely awaiting a release event leaves a blocked run, interrupted verification, no specialist/Advisor release and a retained system interruption audit. Accepted run history remains.
- A fresh approved case/roadmap/forecast with a three-step observation correction chain is readable by Viewer and contributes exactly one score pair.
- Controlled denial of the older plan, then the older check-in, at the adapter's authorization boundary yields404 for transitive detail, zero score contributions/empty groups and no outcome payload. Authorized exact history remains unchanged. This simulates current ACL revocation without rewriting an immutable row; it is not evidence of a user-facing ACL-edit workflow.
- Foreign tenant, Pending, manager and cross-case direct-ID historical probes deny as expected. Authenticated evaluation reports/replays and Viewer-write negatives pass.

Evidence: `history-results-corrected.json` (22 checks passed), `additional-api-retry.json`. Existing test helpers were used only to construct request fixtures/setup; new expected denials, exact identities, unchanged histories and independent denominator checks were evaluated now. No existing regression result substitutes for these observations.

Unexecuted permutations remain: every endpoint under cross-workspace revocation, revocation at each possible postcommit/response timing and every browser historical aggregate race. The management race is a confirmed counterexample to a blanket late-response-safety claim.

## 5. Transactions, restart and recovery — PASS for tested boundaries; interrupted process check UNVERIFIED

Fresh fault probes: required final session-issuance audit failure after real code exchange leaves no accepted local session/user change, while the login transaction remains consumed. Replaying it rejects; a fresh authorization succeeds. Logout and business required-audit failures roll back durable state/counts. Earlier membership audit injection rolled back membership/session authority. These distinguish external code consumption from local accepted sessions.

A separate postcommit notification fault reached the documented “Write committed” exception path. The review's final Python assertion then erroneously treated the case HistoryMap tuple as a record. A read-only reopen confirmed exactly one business row and one matching audit row (`postcommit-durable-inspection.json`). This is not a claimed successful complete notification/idempotency fault matrix.

Authenticated evaluation same-key replay returns the same report ID, including after storage close/reopen; correction history remains identical. Earlier actual API process restart retained an authenticated session and case. Earlier backup into a new path was quarantined and old sessions rejected after explicit reconciliation. The source restore policy requires an independently reviewed allowlist/revocation ledger; it does not promise automatic knowledge of later revocations absent from an old backup.

The additional actual-process interruption attempt reached TLS authenticated case creation, then its team edit returned422 because the reviewer omitted the existing adaptive configuration. Inspection of `council_service.py:250` establishes that retention requirement. No interrupted run was started. Budget was not extended for another attempt: actual process interruption/reservation replay remains UNVERIFIED in this review, despite passing awaited-revocation and ordinary process-restart checks. See `process-restart.json` and script. Faults in every SQL operation/restore ledger reconciliation permutation were not independently exhausted.

## 6. TLS and operational separation — PASS for local restriction; live operation UNVERIFIED

`auth_config.py` requires fictional-only, exact separate HTTPS127.0.0.1 origins, absolute private paths and explicit allowlists; it rejects operational/nonfictional mode. Browser trust was restricted to the generated certificate's SPKI; Python's real API probe trusted only that fixture CA. No global TLS/security bypass, system certificate change, external issuer, credentials configuration or live provider call occurred. Real-provider signature/key operation, MFA, recovery, external logout and production security are unavailable/unverified, not implemented promises.

## 7. Reliability and visual evidence — UNVERIFIED reliability; inspected native200% controls PASS

Retained implementation failures remain separately classified:

- Two initial API startup deadlines at5011.08 and5016.01ms: children still alive/no recorded natural exit, empty stdout/stderr, before UI interactions. No evidence identifies bind failure, database failure, wrong address or resource contention. Exact cause remains unknown.
- Storage native-zoom test: both API starts healthy at4390.15/4369.82ms. Recorded assertions/screenshot, blank navigation and unroute completed. `storage.spec.ts:295` context.close took3519.071ms across the remaining30s deadline. This is a post-assertion cleanup deadline; its cause is unresolved. The overall test failed even though preceding assertions completed.

New isolated browser retry: issuer2283.37ms, API3509.57ms; contexts closed423.63/445.16ms. Additional TLS API startup3723.00ms. These are **non-reproduction**, not resolution or proof of resource contention. No suite deadlines/workers/assertions/retries were changed. No full suite or hosted CI was run.

The earlier independent review's actual native200% viewport (`../independent-auth-1356787/native200-viewport.png`, zoom geometry JSON) was inspected again: 1280×900 screenshot, zoom2, CSS width640, scrollWidth640. Account refresh, scope and logout controls are visible without horizontal clipping, keyboard scope focus and logout were observed. This is earlier independent evidence from the same checkpoint/day, not a new capture in the supplemental journey. The latest supplemental screenshot documents the real management race. No human screen-reader or comprehension acceptance is claimed.

## Attempt ledger and remaining limits

- Supplementary API attempt1:13 recorded passes, then review clock lagged real issuer token issuance; callback rejected. Diagnostic retry corrected review clock, used fresh database;32 passes. Final notification assertion had the HistoryMap error described above; inspected retained database instead of repeating the batch.
- Browser attempt1: separate Playwright route.fetch transport did not inherit Chromium SPKI trust; self-signed certificate error. No application assertion failed. Owned fixture processes were checked/stopped. Declared retry acquired the real response through Chromium instead;4 passes, confirmed stale-directory FAIL, then closed-details locator blocked later draft steps. Both contexts/services closed.
- History initial/diagnostic attempts: reviewer positional Services arguments accidentally supplied decision store as provider. Diagnostic captured AttributeError at dispatch; no application defect inferred. One further corrected attempt was explicitly declared before running; named adapters, fresh database,22 passes, no retry.
- Actual interrupted-process probe: one attempt only; authenticated create passes, malformed adaptive team edit422 prevents interruption test. No retry.
- No unchanged full suite was rerun for green. All unfinished paths are identified above.

Outstanding: fix/recheck the two confirmed defects; browser draft/scope/expiry and delayed-body permutations; actual interrupted authenticated API run/replay; exhaustive storage faults and restored-grant reconciliation; unresolved Windows cold-start/context-close reliability; human screen-reader/fresh-machine/path-with-spaces checks; all real-provider/MFA/recovery/production security. Engineering offline authentication and persistence do not establish production readiness or decision accuracy. Real default-path release remains blocked (fresh authenticated evaluation report confirmed blocked).
