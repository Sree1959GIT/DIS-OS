# Independent cleanup acceptance recheck

2 December 2026. Exact checkpoint a8385aa6bbfc23d59312316d91cce858bf32a9ff on feature/local-authentication-foundation. Focused read-only review; no production/source/documentation edits, installations, commits, pushes, PR, merge, full suite or workflow rerun.

**Verdict: the three original Windows failure paths PASS. Controlled cross-platform merge is not yet supported: a new P2 non-Windows process-group reuse gap was found, and the one-time CI snapshot has no completed conclusion.** This does not overturn prior P1/P2 authentication or supplemental recovery acceptance.

## Results

| Boundary | Result | Fresh evidence |
| --- | --- | --- |
| Windows parent exits before surviving child | PASS | Real detached child39100 was alive after parent25024 exited. stopOwnedProcess terminated child in21.1ms; unrelated sibling10480 remained alive. Repeated stop and rejecting the real unregistered sibling preserved it. |
| Windows failed setup / ownership | PASS tested invalid executable; PASS inspected handle design | Nonexistent target failed with WinError2, supervisor exit1, and cleanup explicitly unconfirmed. Job is unnamed/non-inheritable, target is suspended before assignment, descendants cannot break away, zero active job membership precedes success, handles close in finally. Assignment/ResumeThread failure paths inspected, not individually runtime-injected. |
| Non-Windows cleanup | FAIL by inspection and controlled source-branch probe | Unchanged non-Windows branch issued SIGKILL to the same old group twice after root close. See new finding below. No Linux kernel execution/PID reuse was attempted. |
| Native configure failure before return | PASS | Actual persistent context close event, zero pages, auxiliary context close event, zero auxiliary-browser contexts, stopped owned HTTP service, closed forwarding listener/unreachable port and disposed APIRequestContext. |
| Native navigation failure before return | PASS | Same actual resource observations after ERR_UNSAFE_PORT navigation rejection. Original navigation failure propagated. |
| Browser-close failure / fixture failure / combined | PASS | All independent steps executed in each case; original Error is AggregateError.cause and first errors entry, remaining cleanup errors preserved; service confirmed stopped; no unhandled rejection observed. |
| Authentication/recovery/forwarding preservation | PASS by diff inspection | No backend/src, frontend/src, playwright.config.ts or check.ps1 change. P1/P2 and recovery code unchanged. Existing per-instance forwarding, transport disposal, TLS/origin checks and native pre-navigation configure ordering remain. Successful restart integration was not freshly rerun in this failure-path review. |
| Deadlines/coverage | PASS inspected | Existing startup5000ms, browser30000ms,2 workers,0 retries and original assertions/journeys retained. Added coverage, no replacement with instant-success behavior. |

## New P2: non-Windows repeated cleanup can target a reused process group

File: C:/DIS-OS/frontend/tests/stop-owned-process.mjs:48-53 (root-close state recorded at32, completion at56-73). Authentication retains every child in Fixture.children at authentication.spec.ts:179 and stops them again in Fixture.close at274-278, including processes already stopped during restart and naturally completed fixture commands.

The non-Windows branch unconditionally invokes process.kill(-child.pid, 'SIGKILL'). It does this when state.closed is already true and on every subsequent stop. It records no completed group-cleanup state or stable retained group ownership. Unlike Windows Job handles, a numeric process-group ID can be reused after the original group disappears. Thus delayed/repeated cleanup can target a newly unrelated group. This is separate from the documented limitation for arbitrary POSIX daemonizers: it also affects completed non-detaching fixture groups.

Independent reproduction: execute the exact current helper source in a Node VM with platform=linux, a fake spawned ChildProcess and a signal-recording sink; emit close0, then invoke stop twice. Observed signals: [-34567,"SIGKILL"],[-34567,"SIGKILL"]. No real signal is sent by this probe. This proves the unconditional stale-ID signal selection; actual kernel PID recycling and collateral termination remain unverified and are not claimed. The probe's expectation of zero signals after root-close is stricter than necessary when descendants still exist; the decisive defect is that repeated/delayed calls have no lifecycle/ownership distinction even after earlier successful cleanup. Static inspection establishes the missing protection.

Baseline0dee2d8 had an already-exited return and used ChildProcess.kill for the live non-Windows root. The current group implementation changes that boundary. A follow-up should establish safe group ownership and terminal cleanup semantics without restoring the erroneous assumption that parent exit proves descendant closure. No fix made here. Treat this as a bounded harness safety blocker before a cross-platform controlled merge, not a production authentication defect.

## Reproduction and evidence

Declared budget: one independent failure-path batch and at most one diagnostic follow-up for an inconclusive observation. Both completed; no full suite.

Run from C:/DIS-OS with the existing process-local Node24 and PLAYWRIGHT_BROWSERS_PATH=C:/DIS-OS/.cache/playwright:

1. `C:/DIS-OS/.cache/node24/node_modules/node/bin/node.exe .cache/independent-cleanup-a8385aa/probe.mjs`
2. Only diagnostic follow-up: same executable with `.cache/independent-cleanup-a8385aa/native-diagnostic.mjs`.

The independent native probe transpiles the actual native-zoom.ts function with installed TypeScript. It supplies only a test.info output-path shim and a Chromium allocation observer; the function body and cleanupAll are unchanged. Real Chromium, a real second context, real APIRequestContext, real loopback forwarding server and an owned child HTTP service are allocated. The proxy returns fictional content before injecting configure failure or navigation to Chromium's blocked port1. Cleanup is checked through close events/counts, closed transport operations, service PID absence and unreachable forwarding listener, not callback invocation alone.

Initial results.json has two provisional FAIL entries because the reviewer expected the disposed-transport rejection to contain the word "disposed". Other resources were already confirmed closed. The single follow-up records actual error text: "apiRequestContext.get: Target page, context or browser has been closed" and passes both paths. Both attempts are preserved; no application change or unchanged full-suite retry occurred.

For cleanup combinations, browser failure is intentionally injected before close, leaving a real context open. This is observed and reported, not falsely claimed closed; the reviewer then explicitly closes its owning browser and confirms disconnected/zero pages. Fixture failure is injected after actual process closure, analogous to a later fixture cleanup failure. In all combinations remaining independent steps run, errors are retained, and every real review resource is subsequently released. No unhandled rejection was observed during the batch and its final event-loop observation. Actual Chromium failure-to-close or unkillable OS processes are not claimed reproduced.

Artifacts: probe.mjs, probe.log, results.json; native-diagnostic.mjs/.log/.json; configure-acquired.png, navigation-acquired.png and diagnostic equivalents. Screenshots show allocated fictional blank browser contexts before failure; JSON resource observations, not the images alone, prove cleanup. Source refs: owned-job.py:121-197, native-zoom.ts:51-77, cleanup.mjs:1-16, authentication.spec.ts:140/274/396/539/657.

## CI snapshot (existing hosted run, not a new test)

Inspected once, no waiting/trigger/rerun. Run46834041377, attempt1, head a8385aa6bbfc23d59312316d91cce858bf32a9ff, feature/local-authentication-foundation: in_progress, conclusion null.

- Run: https://github.com/Sree1959GIT/DIS-OS/actions/runs/46834041377
- Linux job143297916211: in_progress, conclusion null, required-checks step running. https://github.com/Sree1959GIT/DIS-OS/actions/runs/46834041377/job/143297916211
- Windows job143297916842: in_progress, conclusion null, required-checks step running. https://github.com/Sree1959GIT/DIS-OS/actions/runs/46834041377/job/143297916842

Both had started and completed setup/dependency installation. Linux-only OS-library step is skipped on Windows as configured. No explicit quota block appeared in this snapshot; account quota/billing was not inspected. ci-snapshot.json preserves the response. No hosted pass inferred from historical local437 backend/91 frontend/7 lifecycle/162 browser results. Those counts are implementation evidence, not tests run in this review.

## Preservation and remaining limits

Local HEAD remains exact reviewed commit, clean working tree. Main local/remote remains7fa55635ecd5e7e2242fd2d0e998453dafcad12a. Recovery tag object local/remote remains0d723d825a5c98b2e4f270b9938ebf695390e1f5 and peeled commit934cd0cb266fc020e1be067f98963d5f7dedbea2. Remote refs verified through GitHub connector after sandbox git network access was unavailable; remote annotated-tag object was also read. No protected ref changed.

All new files are ignored .cache review artifacts. Founder processes/data were not targeted. Review-spawned service/process closure and actual browser/forwarding closure are recorded. A supplementary whole-machine CIM inventory was unavailable under sandbox permissions; no machine-wide no-process claim is made from that failed inspection.

Prior independent P1/P2 authentication and supplemental audit/reservation recovery results remain applicable to this diff; not repeated or rebranded as fresh results. Historical EBUSY holder, cold-start/context-close reliability cause remain unknown and are not newly required to disappear for acceptance. Passing targeted failures do not guarantee general reliability. Real provider/MFA/recovery/production security, human/environment acceptance and real default-path release remain outside this fictional offline foundation. No merge performed; no new feature work.
