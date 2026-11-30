# Browser investigation — 30 November 2026

Baseline117fcfd1e5fedd993247daf26b02ed5b69b4e4a3, initially clean. Test-only changes, owned isolated services/fictional databases. No founder process restarted, no application/prototype behavior changed, no dependency added.

## Diagnostic plan and actual findings

Maximum two diagnostic attempts before verification:1 instrumented target at existing bounds;2 one owned import-profiled API observed for at most15seconds (diagnostic observation, not a changed acceptance timeout). No unchanged full-suite retry.

Retained failures did not capture stdout/child exit. New baseline diagnostic captured alive:true, exit:null and no output at failed readiness. An independently import-profiled process eventually bound at6.39seconds; it did not naturally exit, had no bind/database-open error, and emitted normal Uvicorn startup. It was terminated only by its owned cleanup (recorded exit before/after in startup-diagnostic.json). Importtime shows interpreter/import/model construction before binding; no single application error is established and no contention cause is asserted. No wrong-address evidence: health succeeded on the assigned loopback port once bound.

The old expect.poll default samples stopped near4.1seconds although the bound was5seconds. Continuous stderr bind-event observation now covers that remaining window within the same5000ms bound, followed by an actual HTTP health200 assertion. Every start saves PID, address, cwd, elapsed, natural exit/signal, alive state and both output streams, even on failure. Future genuinely slow/exiting startup still fails clearly.

Focus traces showed tabTo always focused Reload case before every target, traversing unrelated controls for a close button in an already-focused history panel. It now anchors only when document.body owns focus, then retains real Tab traversal, document.hasFocus assertions and the original120-key bound. No direct focus jump to target. A separate two-context focus probe returned true/true before and after bringing pages front: it did NOT prove competing ownership. Workers remain2; no serialization or resource-contention claim.

Council team/history's old trace reached late Viewer/history assertions then its whole30second deadline; no business assertion failure was established. Both diagnostic and post-fix targets passed it, including mobile near30seconds. No council/application change justified; remaining reliability depends on the recorded complete run, not passing targeted reruns alone.

## Verified harness corrections

Baseline target8 passed/6 failed (both evidence-history cases and owned startup on both projects). After continuous binding observation and focus preservation:13 passed/1 failed in2.6minutes; desktop storage completed its four real API starts but the combined restart/mode-switch/axe/native-zoom test exceeded30seconds. Evidence-history and council checks passed both layouts. This identified an over-combined test boundary, not a license to increase timeouts.

Split storage into two independently isolated tests: restart/history/accessibility (2 process starts), and same-address SQLite→memory→SQLite plus outage/recovery (3 starts). All existing assertions remain, including320px/axe/native200%, audit, actual termination/restart, denied-case recovery, late responses and no document refresh during mode changes. The case-to-audit setup is repeated independently. Each retains30seconds and5second bind, no retry/skip, same2 workers. Test counts are bookkeeping, not a quality ranking.

Final targeted storage6/6 passed in1.1minutes. Actual mode switches passed desktop19.2s/mobile20.0s; restart/accessibility desktop26.5s/mobile23.2s; race checks passed. Per-process output and screenshots are in final-target/. No production startup acceleration, authentication, persistence, live provider or new feature was implemented.

Complete required local gates are run once after these changes and recorded at closure. Human screen-reader, fresh-machine, future migrations, Linux held-reader reset and historical reliability conclusions remain separate. No hosted wait or job retry. CI pending until 1 Dec if unavailable.

## Single full-gate result — remaining blockers

One scripts/check.ps1 invocation at final test code exited1. Backend format/lint/mypy,382 backend tests in496.34seconds, live OpenAPI, frontend format/lint/generated contract/drift-negative/type,77 unit tests and build passed. Full browser:137 passed/3 failed in14.3minutes;2 workers,0 retries, unchanged deadlines and assertions. No rerun of the complete suite.

Final actual process journeys PASS in that full run: desktop SQLite→memory→SQLite22.6s and restart/history27.7s; mobile mode-switch18.8s and restart/history22.3s. Both late-response tests passed. Per-start PID/port, stdout/stderr/alive/exit are in full-storage/. No wrong port, natural exit, bind failure or corrupt SQLite error observed in successful final starts. The event-based readiness correction does not guarantee every future cold import finishes inside5seconds.

Three remaining UNVERIFIED reliability blockers prevent full acceptance:

- Mobile council team/history test at council.spec.ts:91 exceeded30seconds after its late Viewer/history assertions; trace then ends before native-zoom work completed. Desktop passed25.6s, focused mobile passed26.7s; those passes do not resolve the full-run deadline.
- Mobile council injection/cancellation/amended-rerun test at council.spec.ts:213 exceeded30seconds while awaiting the final amended run's completed display. Earlier cancellation-position and cancellation assertions succeeded. Its focused26.9s pass does not establish whole-suite reliability.
- Mobile evidence edit/audit test at evidence-history.spec.ts:276 exceeded30seconds at the final Viewer linked-v4 inspection click, after replacement audit assertions. The previous repeated-focus traversal defect is corrected (native history passed both projects; this test passed desktop26.1s and focused mobile24.7s), but its end-to-end deadline still blocks this run.

No confirmed new application failure or resource-contention cause is established for these remaining deadlines. No safe further application fix was justified by the bounded diagnostics; no timeouts/retries/skips/assertions were changed to obtain green. Concrete follow-up: isolate the late council/native-history and post-audit Viewer phases into independently seeded bounded workflow tests while retaining cross-phase lineage checks, with per-phase timings, or profile the remaining slow actions before changing application code. That work and a fresh full closure would be needed for an overall pass. This delivery is partial engineering progress with explicit blockers, not complete reliability acceptance.

Actual Python3.14.7/SQLite3.50.4/Node24.22.3/Playwright1.65.0 on Windows; existing tools only. A default-shell log-read launcher failed once (CreateProcessWithLogonW error2); explicit PowerShell7 reads succeeded and the test process continued unaffected. No environment-causation claim follows. Human screen-reader/fresh-machine/path-with-spaces, future numbered migrations and Linux held-reader reset remain unverified. Real release stays blocked. Hosted CI is checked once after normal push, with no wait/retry; CI pending until 1 Dec if unavailable.

Raw import profiling output is tracked as startup-importtime.txt; the .log original remains in ignored diagnostic artifacts. This evidence-only follow-up changes no code or test outcomes.
