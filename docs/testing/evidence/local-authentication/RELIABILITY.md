# Windows reliability disposition

Date: 1 December 2026. This is separate from offline protocol and authorization verification. Overall browser reliability is **UNVERIFIED**. No assertion, test deadline, startup bound, worker count or retry setting was weakened.

## Bounded investigation performed

The recorded plan allowed at most three import-only child processes, with no database or service. All three exited successfully; their timings and profiles are in `startup-failures/`. They demonstrated unnecessary eager OIDC/crypto imports in the retained demo composition. Those imports were deferred, with a fresh-process regression. Fixture preparation also preprovisions the private environment key before API launch. These are confirmed dependency-boundary corrections, not evidence that all cold starts now meet five seconds.

Full required gate attempt 3 passed all non-browser gates and 153 browser tests, with one new desktop Viewer/native-zoom deadline. The native screenshot completed 7.339 seconds before timeout; the original broad phase record cannot identify the remaining operation. Inspection found a separate ordering defect in that test: the second browser could refresh before logout-all was committed. It now waits for confirmed anonymous state in both browsers, with separate action and cleanup timings. The focused desktop/mobile run passed both tests; this does not establish reliability under the full workload.

The one final full browser invocation after that test-only change retained the original settings. Its failures and final counts are recorded in the [evidence index](README.md); it was not rerun unchanged to obtain green.

## Final desktop storage deadline

Both owned API starts reached health 200 within the existing bound: 4390.15 and 4369.82 milliseconds. The phase-only real factory recorded actual API import and composition. No bind error, natural child exit, corrupt database or failed assertion was observed in this test.

The retained trace projection shows the native-zoom storage/case/focus/geometry assertions succeeded, the screenshot completed, navigation to `about:blank` succeeded and interception was removed. `zoom.context.close()` at `storage.spec.ts:295` then took 3519.071 milliseconds, spanning the remaining test deadline. Outer cleanup continued. This identifies the operation at expiry, not why context closure took that long or whether a library, environment or project lifecycle defect caused it. It must not be called a functional assertion pass for the entire test: the test itself failed its deadline.

Safe details are in `final-browser-failures/storage-desktop-cleanup/`, including `trace-operation-timings.json`. The raw trace stays ignored locally; browser profiles are not committed.

## Final desktop authenticated startup

Fixture preparation exited 0 in 3961.03 milliseconds; the issuer bound in 3987.60 milliseconds. The owned API child was still alive with no recorded exit and empty stdout/stderr when its 5000-millisecond bound expired (observed at 5016.01 milliseconds). Cleanup completed in 1364.41 milliseconds. No account/browser interaction or native-zoom assertion ran in this failed invocation.

Safe details are in `final-browser-failures/authenticated-desktop-startup/`. There is no evidence establishing a wrong address, bind conflict, database-open failure or resource contention. The exact cold-start delay remains unknown. Other successful actual restart/login runs and the focused Viewer pass do not resolve it.

The desktop OIDC/restart scenario also stopped at its initial API startup, before browser interactions: preparation exited 0 in 3335.63 milliseconds, issuer bound in 3296.39 milliseconds and API reached its deadline at 5011.08 milliseconds with no recorded exit or stdout/stderr. It is retained separately in `final-browser-failures/authenticated-desktop-restart-startup/`. This is a second occurrence of the startup class, not another observed application assertion failure.

## Concrete remaining verification

Do not repeat the full suite until it happens to pass. A subsequent bounded investigation should first add earliest launcher/import/composition timestamps to the owned authenticated API and capture one cold start with exit/stdout/stderr and process timing. Separately capture one native-context close with explicit page/interception/context/browser ownership and timing. Permit at most two attempts for each targeted diagnostic; report non-reproduction honestly. Change lifecycle code only if those observations confirm a project-owned defect, retain all coverage and run affected checks after that justified change. No timeout inflation, automatic retries, assertion removal or production behavior workaround is justified by the evidence here.

Hosted Windows/Linux results, human screen-reader acceptance, fresh-machine/path-with-spaces checks and real-provider readiness remain separate. Founder services and data were not used or restarted.
