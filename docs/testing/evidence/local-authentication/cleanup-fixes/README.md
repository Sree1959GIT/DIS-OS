# Three harness cleanup corrections

2 December 2026, feature/local-authentication-foundation, baseline0dee2d839b88dedef4b3cda165fd1180fafe7d3c. Original independent FAIL and safe probe results are preserved in original-review/. New results are separate in verification/. No production source, security contract, fixture authority, provider or application behavior changed.

## Ownership and parent exit

Windows spawnOwnedProcess uses the existing venv Python with a standard-library ctypes supervisor. CreateProcessW creates the target suspended; it is assigned to a new unnamed Windows Job Object before ResumeThread. No breakaway is allowed. Kernel job membership survives target-parent exit, including detached descendants. The supervisor retains the non-inheritable job handle and kills the job on control-channel shutdown; it waits for zero active job processes before reporting closure. KILL_ON_JOB_CLOSE provides failure containment. A supervisor failure without closure confirmation fails cleanup. No PID/name/port discovery or PID-based taskkill remains. An arbitrary ChildProcess cannot be registered after the fact. Windows kernel job membership/handles avoid PID reuse as ownership evidence. No dependencies or system configuration changes.

A real regression observes the target parent gone and its child alive, stops the owned supervisor, verifies child termination and confirms an unrelated sibling survives. Natural exit/repeated stop and unregistered-process negative checks remain. Linux retains isolated process-group shutdown for the existing non-detaching fixtures; Windows job/detached-child semantics are not claimed for arbitrary POSIX daemonizing programs.

## Partial native setup

Immediately after persistent-context acquisition the helper owns its cleanup. Worker/configure/navigation/zoom failures execute all registered extra-resource cleanups and context closure. configure receives a register callback for any forwarding context/service it acquires; register immediately after acquisition. On successful return the caller owns returned resources; existing callbacks create no extra service in this helper. On failure original and cleanup errors are retained. Extension/profile evidence files are intentionally retained, not treated as live browser resources.

Real Chromium regressions inject configure failure after acquiring a second context and navigation failure after setup. They verify closed page/context counts, not only calls. Another regression injects a close failure before context closure: API/process cleanup still completes, the original error and cleanup failure remain visible, and the still-open context is honestly observed before the test owner releases it.

## Independent cleanup and truthful failures

cleanupAll attempts every independent cleanup in order. AggregateError preserves the original test error as cause/first error and all cleanup failures. Every authentication resource-owning test now uses it for context/browser and fixture cleanup. Fixture.close attempts all child stops even if one fails. Database/private-directory deletion is dependent on successful process cleanup, so it is intentionally withheld if closure is unconfirmed. Resources never acquired are safe optional no-ops; errors are not swallowed or reported as successful closes. No automatic retries.

## Bounded attempts

Declared one adversarial lifecycle batch, one focused desktop/mobile browser batch, then one complete local gate. A specific defect permits targeted diagnostic follow-up; no unchanged suites for green.

- Initial lifecycle batch6/7 passed: natural target exit exposed supervisor exit3221225477 while its daemon stdin reader remained active. Removed that reader in favor of nonblocking Windows pipe inspection. This was a failed diagnostic attempt, not acceptance.
- Corrected lifecycle batch7/7 passed. Final lint/type checks exposed and removed one unused import; final lifecycle7/7 passed again after adding explicit zero-active-job confirmation. No production workaround.
- Focused browser12/12 passed57.3s: desktop/mobile native configure/navigation failures and real resource counts, browser-cleanup error plus actual owned fixture stop, auth restart/logout, P1 held-success/newer-denial/recovery and SQLite/memory/SQLite. The final fault regression was strengthened afterward to fail before close and observe the still-open resource; final full gate covers it.
- Full scripts/check.ps1 results are appended after completion. Existing5s startup,30s tests,2 workers,0 retries, assertions and all prior integration coverage preserved. New tests add coverage.

## Acceptance / limits

Prior independent P1/P2 and seven supplemental recovery checks remain applicable: no production implementation changed. Existing restart forwarding and per-instance request contexts remain. Original historical EBUSY lock holder and earlier cold-start/context-close causes remain unknown. A pass is not a reliability guarantee. Provider/MFA/recovery/production identity, human screen-reader, fresh-machine/path-with-spaces and real release remain unverified/blocked. Founder stores/services, main and recovery tag are preserved. No PR/merge or new feature.

Windows focused check: npm --prefix frontend run test:harness, then npm --prefix frontend run test:e2e -- tests/cleanup-faults.spec.ts tests/authentication.spec.ts tests/storage.spec.ts -g "native setup|failed browser cleanup|actual API restart|SQLite mode-switch|Management newer". Expect all owned resources confirmed closed on successful cleanup; injected cleanup errors must remain reported and cannot prevent independent fixture attempts. Full closure command remains scripts/check.ps1.

## Final local gate

The single complete scripts/check.ps1 invocation exited0: PASS: all required DIS-OS gates completed. Backend437 passed282.12s; frontend91 passed; lifecycle7 passed; browser162 passed7.5minutes. All format/lint/strict types/live and generated-contract drift/intentional mismatch/build gates passed, no skips or retries. The final browser-close-before-closure fault, actual resource counts, native partial setup, orphan/sibling regression and all existing auth/storage/P1/P2 checks are included. See verification/full-gate.txt. Windows PowerShell7.6.9, Python3.14.7, process-local Node24.22.3. No installations/system changes.

ADR0020 records the ownership choice. This is fix verification, not an independent acceptance verdict or general reliability guarantee. Main/recovery refs are verified at delivery; hosted Windows/Linux CI is inspected once after feature push and reported separately. No merge or PR.
