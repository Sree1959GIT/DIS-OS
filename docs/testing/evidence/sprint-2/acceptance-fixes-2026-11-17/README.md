# Sprint 2 acceptance fixes: 17 November 2026

Scope is only independent-review findings F1 and F2. Recovery baseline: **01a076f6d9a52962a17128565615c5b18ef765b8**. The separate ../independent-review-2026-11-16/ archive retains the original report and evidence. This directory records **new fix verification**, not a relabelling of the review or older successful gates.

## F1: Bernoulli attainable support

New Monte Carlo engine/formula **1.1** collapses p=0 to the low outcome and p=1 to the high outcome before signed coefficient multiplication. Interior probabilities retain both endpoints, and aggregate bounds add independent min/max contributions. Zero coefficients contribute [0,0]. The sample loop, seeded generator, draw order, percentiles, sample extrema and arithmetic are unchanged. Model support describes the supplied distribution, not observed extrema or percentile estimates. Other engine families remain 1.0; schema remains 2.0.

Independent tests derive support from low=−3/high=7: coefficient −2 gives [6,6] at p=0, [−14,−14] at p=1 and [−14,6] at interior probabilities. The zero coefficient gives [0,0]. A mixed Bernoulli/Uniform/Triangular sum independently totals 6 + 30 + [−5,4] + [2,6] + [−2,1] + 0 = **[31,47]**. Very small positive probability can retain [0,100] support even if this fixed sample's extrema/percentiles are all zero.

Genuine pre-fix outputs were captured from the recovery baseline in backend/tests/fixtures/monte-carlo-1.0.json. New tests compare all sample metrics/details and configuration/generator metadata with those historical outputs; corrected support is checked separately against independent mathematical answers. The API regression retains a 1.0 result, including its old incorrect support/version/runtime, while a separate 1.1 result uses corrected support. No old result is migrated or recomputed on read.

## F2: engine-specific validation and asynchronous state

Engine selection clears obsolete error/busy state and aborts the previous submission. The request signal reaches save/revise, parent list refresh and selection; aborted responses cannot set errors, clear the newer busy state or select the old input. Cleanup aborts on unmount. A server write accepted before cancellation may still appear on a later authorized refresh; cancellation does not erase input or audit history.

The real-browser regression triggers invalid beta-binomial validation, switches to Monte Carlo and requires the error to disappear. It then rejects an invalid sample count without recording a calculation, accepts valid inputs and runs them. Two separate delayed-response scenarios hold real 201 and 422 responses from the previous engine while the new Monte Carlo submission is pending; neither is allowed to corrupt the new state.

## Verification provenance

The first hosted run for commit4b0b4a9 passed Linux and all eight new Windows fix cases, but Windows finished39/40 because a retained Sprint1 source/history test switched roles before its source save completed. The trace showed POST starting02:55:22.703Z and completing about76ms later, while the new-role case read had already started at02:55:22.728Z; the resulting page said “No sources yet.” The retained test now waits for its existing “Saved. The current version is shown below.” UI before changing role. All history assertions, the30-second timeout and zero retries remain. Both targeted profiles passed after synchronization. No application source was changed for this CI race. Wait for save confirmation before switching demo identities.

Before the fix, the browser regression failed because the obsolete alert remained after switching engines. Ten new backend cases failed against the baseline: five on support values and five on the required new version identity. After correction, all 78 targeted backend tests and eight new desktop/mobile browser cases passed. The authoritative full-suite/environment results are in local-results.json; remote code-commit checks are separately recorded in ci-results.json after they complete.

Fixed-state screenshots include p=0 support [0,0], p=1 with coefficient −2 support [−200,−200], Monte Carlo invalid/valid recovery and the completed delayed-response scenarios. The support workflow also revisits/reloads the earlier unchanged result, with a narrow 320px no-overflow check. The full gate retains existing keyboard/native-200% tests and every earlier scope/audit/synthetic-history regression.

No optional winner-explanation or tie-label work, dependency/system changes, production identity/storage, real data or Sprint 3 capability was added. All inputs are fictional and test servers use isolated ports18000/15173. In-memory snapshots/audit reset on API restart. Legacy1.0 support may remain incorrect by design in preserved history; rerun to append1.1 without destroying the original record. Human screen-reader, founder fresh-machine, path-with-spaces and manual accessibility/zoom sign-off remain open. Automated browser/axe/zoom checks do not establish human acceptance or decision-accuracy improvements.

## Observed corrected hosted gates

Code/test commit **c28622a59aa5958ac646d71f38ae24bf7ea32452**, [run44007814993](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44007814993): [Windows](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44007814993/job/133787269628) and [Linux](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44007814993/job/133787269829) both succeeded with **192 backend,13 frontend,1 contract-drift and40 browser tests**, all other required gates, locked setup and artifact upload. Logs identify Python3.14.10 and Node24.22.2 and end with the final PASS line. Application changes are in parent4b0b4a9; c28622a adds only the retained-test synchronization and verification evidence. `ci-results.json` records these observed results; `ci-race.json` records the earlier Windows failure rather than hiding it. The closing documentation commit's own CI is separately followed and reported in the final response.
