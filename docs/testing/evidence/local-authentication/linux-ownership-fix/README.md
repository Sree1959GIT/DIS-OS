# Linux fixture ownership correction

2 December 2026. Feature branch only, baseline a8385aa6bbfc23d59312316d91cce858bf32a9ff. The independent review is preserved separately in original-review/. No authentication/production code, native-zoom cleanup, Windows Job implementation, forwarding, test deadlines, workers, retries or original functional assertions changed.

## Implementation and coverage

ADR0021 specifies the Linux supervisor/session-anchor/subreaper strategy. The caller writes a private control channel; it never signals a cached PID/group. The live anchor signals its own group. Both target-parent and adopted descendants must be reaped before success; terminal natural cleanup can safely precede the first stop call. The shared promise retains concurrent, terminal and failed outcomes. Setup/spawn and missing-confirmation failures remain explicit, with no numeric fallback.

Supported Linux fixture descendants must not deliberately escape the session/group or sabotage the supervisor. Such behavior cannot be reported as confirmed cleanup; arbitrary hostile process containment is not promised. Windows retains its independently verified kernel Job Object. No WSL, security changes or dependencies were installed.

Mandatory test:harness runs on both matrix platforms through scripts/check.ps1, with no platform skips. Real child-process tests cover normal shutdown, target-parent exit with a surviving child, unrelated sibling survival, natural completion before delayed cleanup, concurrent/repeated promise identity, failed target spawn, unregistered rejection and original cleanup error combinations. The parent-first test now asserts descendant absence on Linux too. Deterministic VM probes separately inject missing supervisor confirmation and supervisor spawn error, verify retained rejection and one control command, and record zero numeric process/group signals. These probes are not Linux kernel execution.

## Attempt ledger

Bound declared before implementation: one targeted batch, specific failure follow-ups only, then one complete required local gate. No unchanged full-suite retries.

1. Initial Windows targeted batch:11 passed,5.09s. Includes original Windows real-process cases plus new lifecycle/VM cases.
2. Supplemental Python lint found BLE001 on a broad anchor exception handler. Narrowed to OSError; direct Ruff check passed. Added explicit unsupported-platform failure and supervisor-spawn-error VM coverage.
3. Final targeted lint and strict frontend types passed; harness11 passed,4.70s. This verifies the added spawn-error branch. No Linux runtime is available locally; actual Linux execution remains unverified pending the relevant CI gate.
4. Single full scripts/check.ps1 attempt: results recorded below after completion. No timeout/worker/retry/assertion changes.

## Founder checks and limits

From C:/DIS-OS with the documented Node24 environment: npm --prefix frontend run test:harness. Expect11 tests, no skips. On Linux the same command launches real supervisor/anchor/target processes; the surviving-child and unrelated sibling assertions must pass before claiming Linux execution verified. Full gate is scripts/check.ps1. No founder process, database or service is used or terminated.

Historical EBUSY lock holder and cold-start/context-close uncertainty remain unchanged. Prior independent P1/P2 authentication and supplemental recovery acceptance remain applicable; no new authentication assurance is inferred. Real provider/MFA/recovery, human/environment acceptance and production/default-path release remain unverified or blocked. No PR/merge or recovery-tag changes.


## Final local results

First sandbox full invocation:366 backend passed,71 setup errors/245.39s; WinError5 accessing the OS pytest temp root. It stopped before frontend gates. Preserved excerpt: verification/sandbox-failure.txt. No code assertion failed in that attempt.

Permission-corrected complete invocation: backend437 passed/297.69s; frontend91 passed; harness11 passed; format/lint/types/API generated drift/intentional mismatch/build passed. Browser161 passed,1 failed/9.3minutes; scripts/check.ps1 exit1. Desktop SQLite mode-switch failed at unchanged startup5000ms. Startup snapshot records one first SQLite launch, supervisor alive/no exit, empty stderr and stdout ending at "before actual API import" (91.60ms) at5002.41ms; this establishes unready-at-deadline, not the root cause or resource contention. No mode switch had occurred. No new termination error was reported. Windows Job code is byte-unchanged. Mobile mode-switch and the other browser checks passed. No repeat was attempted. Full output and startup-failure.json are tracked; trace/error snapshot retained under .cache/linux-ownership-fix/retained-browser-failure. This task does not establish full local closure or resolve historical startup reliability.

Environment: Windows PowerShell7.6.9, Python3.14.7, process-local Node24.22.3. Linux kernel execution remains unverified locally; mandatory real-process tests will run on Ubuntu CI. One-time hosted status is supplied in the completion report; no waiting or retry. A small evidence-writing attempt initially used the Windows default encoding for HANDOVER and failed to decode its Unicode; explicit UTF-8 succeeded without content loss.
