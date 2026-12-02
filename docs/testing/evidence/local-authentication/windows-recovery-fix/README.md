# Recovery inspection and Windows verification fixes

2 December 2026, feature/local-authentication-foundation, starting d476476cda59200a99e43bc65770713977159eba. The original independent P1/P2 passes and process API evidence are preserved in original-recheck/. No production authentication behavior changed.

## Supplemental recovery inspection

The previously blocked inspection executed normally with approval against the earlier owned disposable authenticated restart database. Repeating interruption was unnecessary because exact retained records were available. Seven row-level checks passed; verification/row-checks.json contains safe fictional observations.

- One run UUID, one council_keys key/digest-to-run mapping and one consumed exact team/version approval.
- Run versions1/2 have zero usage; version3 has1536 simulated token units and1536 cost microunits; interrupted version4 retains both. Reloaded reserved_tokens/reserved_cost are1536. No refund or automatic re-execution. These are simulated accounting units, not provider charges.
- Exactly one start audit and one recovery-finish audit. Original business events retain authenticated user/session/membership/version/epoch; recovery uses system UUID9000. Self-service logout truthfully distinguishes initiator and affected session.
- Reopening terminal storage adds no business/security audit, run, identity or state rows; no duplicate execution, usage or reservation. Prior independent API probes observed same-key/same-run replay and revoked-session replay/read401.

An inspection assertion initially expected actor_context.mode; the actual contract is actor_context.realm. Correcting that expectation passed without an application change. No database, key, cookie, profile or private config is committed.

## Retained CI diagnosis and corrections

Inspected run46639813537 attempt1 artifact15485863518: startup JSON, error snapshots and desktop/mobile traces. Private archives/profiles remain ignored.

1. Authentication taskkill: root PID5992 was already absent during the first API stop (only one API startup is recorded); old code treated every nonzero result as failure and waited only for launcher exit. New registered-process helper captures Windows descendant handles, verifies their exit, then waits inherited stdio close. It accepts already-exited outcomes only after all captured processes exited; active-process/meaningful errors fail. Regression covers descendant termination, natural exit/repeated stop and unregistered-process rejection.
2. Missing desktop heading: replacement API bound and health200 at2342.26/1533.11ms. The trace records forwarding GET /api/cases ECONNRESET; page says Cases unavailable. A shared APIRequestContext crossed server incarnations. Each launch now has a fresh transport; old transport is disposed before shutdown and forwarding explicitly has maxRetries0. Native-zoom forwarding is installed before first navigation to the exact historical case. This corrects transport ownership, not a proven heading-rendering defect.
3. Mobile EBUSY: failed deletion is established; the historical lock holder is unknown. Captured descendant-handle/stdio exit now precedes deletion. Nested finally prevents a failed blank navigation from skipping owned API shutdown. No claim that contention or one shared cause explains all failures.

All existing assertions, startup5000ms/browser30000ms bounds, two workers and zero retries remain. The process wait is a bounded cleanup check. test:harness is mandatory in scripts/check.ps1. No unrelated PID or founder data is terminated/deleted.

## Bounded attempt ledger

Declared plan: one unchanged targeted desktop/mobile invocation, one post-fix invocation, then one full final gate; no automatic retries or unchanged suites for green.

- Download plumbing initially selected the wrong connector field (undefined URL); corrected file_uri retrieval downloaded the artifact. Console trace projection required UTF8. Neither was an application test.
- Unchanged targeted6:5 passed, desktop storage failed30.7s during blank-navigation teardown. Auth desktop19.3s/mobile16.4s; mode desktop15.4s/mobile10.1s; storage mobile15.9s. Trace records redundant first native-window navigation10466.5ms; pre-navigation forwarding removes that unnecessary operation.
- Post-fix6 passed53.7s: storage desktop16.0s/mobile13.2s; auth17.0s/16.5s; mode12.4s/12.7s. Final nested cleanup/native first-navigation/Linux fixture refinements were completed while this invocation was running: only the full final gate verifies all final refinements together.
- Lifecycle regression batch3 passed; strict frontend types passed. Wrong-directory formatting failed before a corrected invocation succeeded. An evidence-writing console encoding failure was corrected; no application behavior changed.
- Final full gate: results appended below when complete. No skipped required gates.

## Windows acceptance and limits

Use the documented process-local Node24 environment. From C:\DIS-OS run scripts/check.ps1. Focused frontend checks: npm run test:harness, then npm run test:e2e -- tests/storage.spec.ts tests/authentication.spec.ts -g "SQLite|actual API restart". Expect exact history after restart, SQLite-to-memory-to-SQLite notices without document refresh, native200% case/focus/geometry and safe temporary cleanup.

Original independent P1/P2 evidence is retained separately; the full gate reruns those regressions. No founder store/service was restarted/reset. Historical cold-start/context-close cause, human screen-reader/fresh-machine/path-with-spaces checks, live-provider/MFA/recovery and production readiness remain separate. Real default-path release stays blocked. No PR, merge or Sprint5.

The first full invocation passed437 backend tests in303.59s and live contract drift, then failed frontend Prettier on stop-owned-process.mjs before browser execution. The formatting correction passed a direct format check; the corrected full invocation is recorded separately, not an unchanged-suite retry. No assertion or deadline changed.

## Final verification

Corrected complete scripts/check.ps1 exited0: PASS: all required DIS-OS gates completed. Backend437 passed289.87s; frontend91 passed; lifecycle3 passed; browser156 passed10.4minutes. Format/lint/strict types/live OpenAPI/generated-client drift/intentional drift-negative/build all passed, no required skips/retries. See verification/full-gate-final.txt. Windows PowerShell7.6.9, Python3.14.7, process-local Node24.22.3; no installation or system tool change.

Final full gate timings: desktop storage restart18.1s/mode16.8s, authentication restart17.1s, Viewer/native20016.2s, P1 management12.6s; mobile storage restart17.0s/mode15.8s, authentication restart18.4s, Viewer/native20016.7s, P1 management13.1s. Native200 and mode-switch screenshots are in verification/. This is automated browser acceptance, not human screen-reader or comprehensive reliability acceptance.

All three reported Windows failure classes did not recur in this corrected complete local invocation. This supports the bounded lifecycle/transport corrections; it does not identify the historical EBUSY lock holder or prove a general reliability guarantee. Prior independent P2 attribution/rollback evidence is preserved; all backend regressions reran. P1 desktop/mobile regressions reran and passed.

Hosted CI is inspected once only after normal feature push and reported separately in the completion report. No waiting/retry or assertion weakening. Main/recovery targets are verified separately at delivery. Real-release/human/environment/provider gates remain blocked or unverified as described above.
