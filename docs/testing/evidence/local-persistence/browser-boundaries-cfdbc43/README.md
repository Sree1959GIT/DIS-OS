# Bounded browser scenarios —30 November2026

Baseline cfdbc4303aab4521921d996daf0ef2f77027b7ad, initially clean on main. Only tests/evidence/HANDOVER change. No production behavior, fixtures used by founders, services, dependencies, thresholds, workers or retries changed. Existing30second deadlines,2 workers and0 retries retained.

COVERAGE.md was recorded before edits and contains the full assertion/dependency mapping. Raw AST pre-edit capture has67 assertion expressions plus3 enclosing test-call containers. assertion-map.json proves all67 original expressions remain with whitespace normalized; new real-API and exact-run-ID assertions are additive. Helper create/propose/save/start keyboard and role checks remain. No assertion was replaced with a weaker condition.

Boundaries reflect recorded deadline endpoints: team test timed out after Viewer checks before native zoom; cancellation test reached final amended completion; evidence test reached Viewer v4 inspection after replacement audit. New tests separate core approval/completed-history, Viewer history/axe/nativezoom, verifier rejection, cancellation/amended rerun, manual source lifecycle setup, evidence wording/replacement/audit/current Viewer, and historical Viewer/denial/retry. The existing native200% exact-history and version-preservation test remains. Browser interaction remains for each behavior under test. Real API prerequisites create new scoped cases and execute actual simulated pending/completed/blocked runs; no instant-success mocks. The prior blocked run is retained in cancellation's three-record history, and browser explicit amendment links to its predecessor. Original denial transport fixture remains404 without stale content; no authority upgrade.

The new test-only phase-timing helper records per-phase monotonic durations and final cleanup/remainder even on failure, attaches JSON to Playwright and writes phase-timings.json. Setup timings are separate from browser interaction. Timings measure this Windows execution, not a proven resource-contention explanation or provider estimates.

## Attempts before full closure

Static preparation caught one unused test locator; it was removed. Typecheck and ESLint passed. No browser assertion failure or unchanged-suite retry occurred in this task.

Targeted invocation: npm run test:e2e -- tests/council.spec.ts tests/evidence-history.spec.ts —18/18 passed in1.4minutes, both desktop/mobile. All67 retained assertions, negative checks, integration chains, axe,320px and native zoom assertions ran. Complete measurements are targeted-timings.json and targeted/*/phase-timings.json; screenshots accompany them. No count-based quality claim.

One full scripts/check.ps1 gate follows these justified harness changes. Its actual results will be appended below, including failures if any; no unchanged full retry for green. Remaining single-action slowness is reported rather than split away.

Human screen-reader/comprehension, fresh-machine/full-project-path-with-spaces, future migrations and Linux held-reader reset remain unverified. No identity/live provider/research/voice/Sprint5, production readiness or decision-accuracy claim. Hosted CI is observed once after normal push; no waiting/retries, CI pending until 1 Dec if unavailable.

## Full closure — single required invocation

The one scripts/check.ps1 run exited0 and ended PASS: all required DIS-OS gates completed. Backend format/lint/mypy,382 backend tests in214.67seconds, live OpenAPI, frontend format/lint/generated contracts/intentional drift-negative/type,77 unit tests, production build and148 browser tests in7.5minutes all passed. No skipped required gates, unchanged full rerun, retries or timeout/worker changes. New boundaries add8 browser test instances to the prior140 while retaining original assertions and workflow coverage; counts are bookkeeping, not quality ranking.

In the full mobile run, core council editing/approval/completed history passed6.0s; Viewer council history/axe/nativezoom10.6s; rejection8.3s; cancellation→explicit amendment9.8s; manual source lifecycle/revisions8.2s; wording/replacement→audit→Viewer5.0s; historical Viewer/keyboard/denial/retry6.0s. Full desktop/mobile per-phase values and exact raw records are FULL_TIMINGS.md, full-timings.json and full-run/*/phase-timings.json. Earlier targeted measurements remain TIMINGS.md, targeted-timings.json and target-1.txt. Browser/setup/screenshot operations were all executed; no single-action failure was subdivided away.

Remaining uncertainty: this run resolves the requested oversized boundaries with preserved coverage, but does not establish universal timing reliability, a resource-contention cause, or human screen-reader/comprehension acceptance. Future-schema migrations, Linux held-reader reset, fresh-machine/full-project-path-with-spaces and real default-path release remain unverified/blocked as previously recorded. Production app/prototype/API algorithms, identity and storage were not modified. Founder services/data were preserved.

Windows recheck: from C:\DIS-OS\frontend with documented project-local Node24, run npm run test:e2e -- tests/council.spec.ts tests/evidence-history.spec.ts. It creates scoped fictional cases on the isolated Playwright services, not founder APIs. Inspect phase-timings.json and report/trace artifacts; complete project gate remains scripts/check.ps1. No manual product behavior changed.

Delivery: commit only task tests/timing/evidence/HANDOVER and push normally to DIS-OS. Hosted CI is observed once without waiting/retries; results are separate from this local pass. CI pending until 1 Dec if hosted execution is unavailable. Stop before identity/live-provider/Sprint5.
