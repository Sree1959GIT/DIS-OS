# Focused independent Windows harness acceptance review

2 December 2026. Exact local/remote feature checkpoint: 0dee2d839b88dedef4b3cda165fd1180fafe7d3c. Read AGENTS, latest HANDOVER, prior independent authentication acceptance, windows-recovery-fix evidence and correction diff/tests. No source/committed-documentation edits, installations, commits, pushes, PRs, merges, full-suite or CI reruns.

**Verdict: FAIL for this harness acceptance. Not ready for a controlled merge at this checkpoint.** Three confirmed cleanup gaps remain. They do not overturn prior P1/P2 functional acceptance or establish a production authentication vulnerability.

## Requested checks

| Area | Verdict | Fresh observation / limit |
| --- | --- | --- |
| Only owned processes; already-exited handling | FAIL overall; normal path PASS | Normal live tree terminated and unrelated sibling survived. Confirmed live detached descendant survived successful stop after parent exit. |
| Database cleanup after closure | PASS normal mode-switch paths; FAIL general guarantee | Both real SQLite/memory/SQLite browser paths passed including cleanup. Exited-parent shortcut cannot prove descendants/handles closed; authentication browser-close failure skips API cleanup. No new database lock-holder injection was performed. Historical EBUSY holder remains unknown. |
| Restart forwarding and pre-navigation installation | PASS tested paths / inspected boundary | Fresh desktop and mobile mode-switch journeys passed; new request context per incarnation, old context disposed, maxRetries0. configure precedes page.goto. No production TLS/origin/auth code changed. Full authenticated cookie/session transport fault matrix was not rerun. |
| Deadlines/retries/workers/assertions/coverage | PASS inspected preservation; cleanup coverage incomplete | Existing30s tests,5s startup,2 workers,0 retries and assertions retained. Functional journeys remain. New tests omit surviving descendants after root exit and cleanup failures. |
| Controlled merge readiness | FAIL | Resolve the three cleanup gaps below and independently recheck bounded failure paths before merge. |

## Findings ranked by priority

### P1: successful early return can conceal a running owned descendant

File: C:/DIS-OS/frontend/tests/stop-owned-process.mjs:15. trackOwnedProcess records only the root close promise. When root.exitCode/signalCode is set, stop awaits that root's stdio close then returns without invoking descendant discovery. Closed root stdio does not prove independently redirected/detached child exit.

Fresh reproduction (exited-parent.mjs, exited-parent.json): registered a disposable Node parent; it spawned a detached child with ignored stdio, then exited0. Child independently wrote its readiness marker. Confirmed child28784 alive before stop. stopOwnedProcess(parent) resolved successfully; child28784 remained alive afterward. Reviewer then terminated exactly that owned child in finally. No founder process was touched.

Consequence: callers may treat cleanup as successful while a worker/database holder remains active. This contradicts the required already-exited guarantee. The existing natural-exit regression spawns no child, so misses it. Fix must retain safe ownership/identity tracking or fail clearly when descendants cannot be proven gone; do not infer tree death from parent close or chase unrelated reused PIDs. No fix implemented here.

An initial non-detached fixture did not retain a live child: its nominal PASS in probe-results.json is inconclusive for this boundary. The explicitly declared diagnostic correction confirmed a live detached child before the stop; that result supersedes the initial fixture for the exited-parent verdict.

### P2: native-zoom setup failure leaks a real browser context

File: C:/DIS-OS/frontend/tests/native-zoom.ts:34 (creation), :53 (new configure callback), :67 (ownership returned). No catch/finally closes the context before successful return. storage.spec.ts:256 assigns the helper result before entering its caller cleanup try; a rejected helper yields no context to that caller.

Fresh reproduction in probe.mjs: transpiled the actual helper with the installed TypeScript compiler, preserving its function body; supplied only a test.info outputPath shim pointing into this review directory and intercepted Chromium launch to retain the diagnostic handle. Used real installed Chromium. Injected rejection from the newly supported configure callback. Error propagated, but one real page remained open. Captured leaked-context.png; reviewer explicitly closed the context. This was real browser allocation, not a mocked close result. Browser blank screenshot alone is not the proof; the retained live page/context observation is in probe-results.json.

Consequence: setup/navigation/zoom failures before return can strand owned browser/profile resources. Existing happy-path assertions do not cover this. A helper that owns allocation must clean up when handing ownership to its caller fails.

### P2: authentication cleanup skips services if browser close throws

File: C:/DIS-OS/frontend/tests/authentication.spec.ts:388 (also analogous finally blocks at134,527,639). The finally executes browser.close then fixture.close sequentially. A browser-close rejection prevents fixture.close; fixture.close itself also stops children sequentially without attempting remaining children after one failure.

Fresh deterministic fault injection: extracted the exact actual restart-test finally body (without changing its order); provided a browser whose close throws and a fixture close marker. The error propagated and fixture marker remained false. Evidence: probe-results.json. This is direct execution of the source cleanup body, not a claim that a real Chromium close failure occurred during this review. The native setup probe above separately used a real browser.

Consequence: a browser teardown failure can leave authenticated issuer/API processes and storage resources running. The nested cleanup improvement in storage.spec.ts does not cover authentication's finally blocks. This is a pre-existing gap left unresolved by the claimed lifecycle acceptance; it is not alleged to have been newly introduced by the diff.

## Forwarding, authorization and coverage assessment

Fresh command: npm --prefix frontend run test:e2e -- tests/storage.spec.ts -g "SQLite mode-switch" --reporter=list --output=../.cache/independent-harness-0dee2d8/mode-results. Two tests passed,41.5s total; desktop27.8s/mobile28.5s, without retries or deadline changes. mode-run.txt and screenshots/startup evidence under mode-results/. These are fresh executions of existing integration tests, explicitly distinguished from independent adversarial probes above. They exercise actual isolated API replacement at one address, an outage, memory mode, then persistent SQLite recovery. Their closeness to30s is an observation, not a reliability conclusion.

Source inspection: storage.spec.ts:50 disposes transport before stopping its API; :59 creates a new APIRequestContext on launch. No old storageState/cookies are supplied. forward sends the original request method/body/headers (Host removed so the loopback upstream gets its actual authority), maxRetries0, and lets real API responses reach the page. The transport remains explicitly loopback demo mode; no ignoreHTTPSErrors/auth bypass was added. Authenticated HTTPS flows continue to use their existing fixture SPKI policy and actual issuer/API, with unchanged security enforcement. Server origin/auth/RBAC remain unchanged. Failure catch aborts the browser request; assertions still fail if data cannot load. It does not invent success.

NativeZoomWindow configure runs before first page.goto, as required; success-path ownership works. Failure before ownership transfer remains the finding above. Storage's nested finally does attempt API stop after failed main-page navigation/unroute, but this is not a universal cleanup guarantee.

Diff confirms no backend/src, frontend/src or playwright.config.ts changes. All original functional assertions remain; transport setup/redundant navigation and shutdown mechanics changed. test:harness adds coverage rather than replacing tests. Root30s/startup5s bounds/workers/retries preserved;5s process-handle wait is a new cleanup bound, not raised application assertion timeout. No evidence that tests were deliberately weakened. The actual early-return success is nonetheless insufficient evidence of full cleanup.

## Prior acceptance and CI remain separate

P1 management-response ownership and P2 audit attribution code are untouched. Prior independent passes remain applicable to those functions. Supplemental recovery row inspection also remains applicable: no business/storage/recovery implementation changed. This review did not repeat those audits; recorded seven row checks and prior revoked-session replay/read evidence were read. Affected additional boundaries needing checks are test-resource ownership, exception-safe teardown and detached/exited-root identity handling.

Existing hosted run46811745076, exact SHA above, attempt1: Windows job143223417084 and Linux job143223417450 both completed success, required checks and artifact uploads successful. Read-only job snapshot confirmed those existing results; no workflows triggered/retried. URLs:

- https://github.com/Sree1959GIT/DIS-OS/actions/runs/46811745076
- https://github.com/Sree1959GIT/DIS-OS/actions/runs/46811745076/job/143223417084
- https://github.com/Sree1959GIT/DIS-OS/actions/runs/46811745076/job/143223417450

Existing local437/91/3/156 pass is historical implementation evidence. Passing full suites do not exercise every exceptional lifecycle branch and do not negate these focused failures. Historical EBUSY lock holder/cold-start causes remain unknown; non-reproduction is not a reliability guarantee.

## Budget, preservation and limits

Declared one lifecycle batch, one injected native setup failure and one desktop/mobile mode-switch invocation. One explicitly declared diagnostic fixture correction made the exited-parent child demonstrably survive. No full suite or repeated green-seeking run. Cleanup targeted only reviewer-spawned PIDs/context. Final review-process inventory found none referencing this review directory.

Working tree clean. Local/remote feature remain0dee2d839b88dedef4b3cda165fd1180fafe7d3c. Main local/remote unchanged7fa55635ecd5e7e2242fd2d0e998453dafcad12a. Recovery tag object0d723d825a5c98b2e4f270b9938ebf695390e1f5 and peeled934cd0cb266fc020e1be067f98963d5f7dedbea2 unchanged. All writes confined to new ignored artifacts and disposable fixture resources. No source/docs edits or publication.

Real-provider interoperability, MFA/recovery, production identity/security/storage, human screen-reader/comprehension and fresh-machine acceptance remain unverified. This is offline fictional engineering. No production merge/release readiness follows; controlled merge should wait for these bounded cleanup corrections and acceptance.
