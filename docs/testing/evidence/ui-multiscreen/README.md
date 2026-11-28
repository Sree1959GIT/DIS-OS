# Direction A multi-screen prototype verification — 28 November 2026

The founder selected Direction A. This evidence covers the isolated connected prototype; it does not establish production permissions, live specialist judgment, human comprehension or release readiness. Baseline: `6f49cf540b5d47953ff949f0e2c463529f419e18`, clean main at task entry. Existing app/API/backend/locks and retained test deadlines/workers/retries remain unchanged. No dependency/font/kit/skill installed. Private research remains ignored and is not part of this evidence.

## Actual browser attempts

1. [Initial targeted pass](targeted.txt): 6 passed, 6 failed. The failing axe assertion identified visible logo content disagreeing with its accessible name. The decorative letter mark was removed and the visible logo now reads DIS-OS Home. No axe rule/assertion was disabled.
2. [After logo correction](targeted-label-fix.txt): **12 passed**, desktop/mobile. This includes the complete exact-version → divergent-choice → risk-review journey, connected global screens, route history, role preview and light/dark screen/320px axe checks.
3. [Expanded focused verification](targeted-expanded.txt): **4 passed**, desktop/mobile. Added storage-denied fallback and all global screens/six stages at actual native200% in both themes. Same functional assertions, zero retries, unchanged deadlines/workers.

## Complete local gates

One full `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/check.ps1` run returned **exit0 / PASS: all required DIS-OS gates completed.** [Full transcript](full-gates.txt): setup regression, format, lint, backend types, **363 backend tests**, live OpenAPI, frontend formatting/lint, generated-client drift, **1 intentional contract-mismatch negative**, frontend types, **71 unit tests**, both-entry build and **114 browser tests** (including all twelve new prototype tests). No skipped gates, automatic retries, changed deadlines or green-seeking full rerun. The two previously failed mobile council scenarios passed locally; that is non-reproduction, not a reliability resolution. Hosted CI is a separate post-push result, reported with exact run links at task closure.

Actual local environment: Node24.22.3, Python3.14.7, Playwright1.65.0, Windows kernel10.0.26300.0, Windows PowerShell5.1.26100.10068 for the full gate (interactive host PowerShell7.6.9). No system-wide installations changed. Root build retains app-RRA4xTKb.js/app-BwzPKAnK.css/shared client-BaUToD7D.js; prototype has a separate JS/CSS entry. Existing root app assets and locked dependencies are unchanged. Fresh-machine/path-with-spaces checks were not performed.

## Observed behavior

- Five global screens and six case stages have meaningful stable hash routes. Refresh/deep-link/Back/Forward resolve the selected case/stage/exact reference. Unknown paths offer explicit Home recovery. No wording, reason, evidence text or role is in a URL.
- Shared in-memory fixtures connect Home, Decisions, References, Activity and the case journey. Linking historical excerptv1 preserves captured sourcev1 after navigation/currentv3 inspection. Explicit choice can differ from the immutable simulated recommendation; its reason/version and risk-review activity remain linked. Role changes clear drafts; reload clears all work.
- Viewer preview retains readable local history and inspection, with link/choice/risk-review controls absent. This is a UI preview, not backend authorization.
- Default System follows OS media changes. Light/Dark override it; refresh retains only the appearance enum. Invalid/denied storage is handled explicitly; no work/drafts are persisted.
- All eleven screen/stage states pass desktop/320px overflow and axe checks in both themes. Keyboard skip/main focus, mobile navigation/context Escape/return, route focus, desktop collapse and visible critical warnings are exercised. Exact-reference dialog axe and keyboard behavior pass. Native zoom uses the existing disposable Chromium profile/extension, reports factor2, innerWidth640/dpr2/scrollWidth640, and checks every screen/stage in both themes. These tests establish labelled landmarks/control semantics available to assistive technology, **not human screen-reader acceptance**.
- Analysis is static and visibly simulated. No specialists run, no live provider/tool/budget/verification claim, and repeated simulated Standard/Deep conclusions are disclosed. No scores, confidence, forecasts or outcomes are invented. Activity fixture acknowledgements keep approval pending; a local risk review is not approval.

## Screenshots

Desktop captures include the intentional main focus outline following keyboard/hash navigation.

| Screen / stage            | Light                                                          | Dark                                                         |
| ------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------ |
| Home                      | [Light](screens/light-home-desktop.png)                        | [Dark](screens/dark-home-desktop.png)                        |
| Decisions                 | [Light](screens/light-decisions-desktop.png)                   | [Dark](screens/dark-decisions-desktop.png)                   |
| References / historicalv1 | [Light](screens/light-references-meridian-1-desktop.png)       | [Dark](screens/dark-references-meridian-1-desktop.png)       |
| Activity                  | [Light](screens/light-activity-desktop.png)                    | [Dark](screens/dark-activity-desktop.png)                    |
| Settings                  | [Light](screens/light-settings-desktop.png)                    | [Dark](screens/dark-settings-desktop.png)                    |
| Overview                  | [Light](screens/light-decisions-meridian-overview-desktop.png) | [Dark](screens/dark-decisions-meridian-overview-desktop.png) |
| Evidence                  | [Light](screens/light-decisions-meridian-evidence-desktop.png) | [Dark](screens/dark-decisions-meridian-evidence-desktop.png) |
| Analysis & council        | [Light](screens/light-decisions-meridian-analysis-desktop.png) | [Dark](screens/dark-decisions-meridian-analysis-desktop.png) |
| Compare                   | [Light](screens/light-decisions-meridian-compare-desktop.png)  | [Dark](screens/dark-decisions-meridian-compare-desktop.png)  |
| Your choice               | [Light](screens/light-decisions-meridian-choice-desktop.png)   | [Dark](screens/dark-decisions-meridian-choice-desktop.png)   |
| Roadmap & outcomes        | [Light](screens/light-decisions-meridian-roadmap-desktop.png)  | [Dark](screens/dark-decisions-meridian-roadmap-desktop.png)  |

Representative320px: [Home light](screens/light-home-320.png), [Home dark](screens/dark-home-320.png), [Evidence light](screens/light-decisions-meridian-evidence-320.png), [Evidence dark](screens/dark-decisions-meridian-evidence-320.png), [Choice light](screens/light-decisions-meridian-choice-320.png), [Choice dark](screens/dark-decisions-meridian-choice-320.png).

Native200%: [Evidence light](screens/light-native-200.png), [Evidence dark](screens/dark-native-200.png), [Settings light](screens/light-settings-native-200.png), [Settings dark](screens/dark-settings-native-200.png), [measured geometry](screens/native-200.json). These are native viewport captures and can show the current scrolled main content rather than a full-page image. [Divergent local choice / risk review](screens/journey-roadmap.png).

Manual visual inspection of dark Home, light Evidence, dark320px Choice and dark native200% Settings confirmed readable contrast/spacing, unwrapped stage numerals, usable form controls and compact question headings. Automated scans cover more states; no human comprehension or screen-reader claim.

## Known baseline Windows failures

[Preserved closing report](baseline-windows/CLOSING_CI_REPORT.md), [unfinished-operation extraction](baseline-windows/closing-unfinished.json), [trace inspection](baseline-windows/closing-trace-inspection.json) and the two fictional traces/error contexts under baseline-windows/traces preserve the prior failure. Run46111506004 passed Linux but failed two retained mobile council scenarios on Windows. All four original prototype tests passed on both platforms. One trace includes unfinished Close context; another history-button click started after visibility/stability/scroll checks but did not finish before the30s deadline. Neither demonstrates a production assertion defect or proves resource contention/causation. The earlier100ms backend phase-entry failure remains separately preserved in ../ui-prototype/ci-diagnostic. **Reliability cause remains UNVERIFIED.** New results, whether passing or failing, do not erase these observations.

## Limits and review gate

See [founder review steps](../../../design/PROTOTYPE_REVIEW.md) and [navigation/state contract](../../../design/NAVIGATION_AND_SCREENS.md). Human screen-reader/comprehension, founder manual zoom, actual-device testing, fresh-machine/path-with-spaces remain unverified. No live provider, real calibration/outcome study, production identity/storage/durable audit or real default-path release readiness is established. Existing real-release blockers remain. Stop at multi-screen prototype review; no full migration, infrastructure or Sprint5.

## Source CI and bounded new-test correction

Source commit `da60cee379ee00e046f8e201fb22e8a0d4da789d`, run [46117346187](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46117346187): [Linux140894014744](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46117346187/job/140894014744) and [Windows140894014981](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46117346187/job/140894014981) **both failed**. Both passed363 backend,71 frontend units and112 browser tests, with two new batched mobile theme tests exceeding30s. [Linux excerpt](source-ci/linux-job-excerpt.txt) reports light setViewportSize after deadline closure and dark screenshot timeout; [Windows excerpt](source-ci/windows-job-excerpt.txt) reports the same theme-test deadlines. Desktop theme groups completed in23–26s; no failed content/axe assertion is reported. These are new test workload failures, distinct from prior council context/phase failures. The older council scenarios passed on both platforms in this source run; their root cause remains unverified. No resource-contention cause is established.

Correction: preserve every screen/layout/axe/overflow/stage-number/screenshot assertion and split each theme into global-five and case-six groups. The30s per-test default, workers2 and retries0 are unchanged. No application code, timeout, production budget or retained assertion changed. [Focused grouped verification](grouped-targeted.txt):8/8 passed. This adds four test cases to the full matrix (118 total) while retaining the same functional coverage. One new complete required run follows the evidenced test-harness correction; it is not an unchanged full-suite rerun. The failed jobs were not rerun.

[Operational trace timing extraction](source-ci/trace-timings.json) and each OS/test's preserved `test.trace` and error-context document distinguish workload expiry from cleanup. Linux reached10 of11 routes and19 equality/axe assertions with no assertion error; contexts closed in13.1/20.2ms. Windows reached all11 routes and22 equality/axe assertions with no assertion error, but still exceeded the aggregate test deadline; contexts closed in11.9/13.6ms. These traces do not show the prior stalled context close. They support reducing the new scan batch size while retaining its work, not increasing the timeout or claiming general contention.

Only four selected failure entries per OS were retrieved using bounded HTTP ranges from artifacts15252736465 (Linux,162604858-byte archive) and15251814052 (Windows,142004874-byte archive).25,522,855 and26,971,284 bytes were transferred respectively. Selected ZIP-entry CRCs were validated; whole-archive SHA was not recomputed. Raw ZIPs remain in .cache/ui-multiscreen-20261128/source-ci; durable operational event streams, timing extraction, error contexts and job excerpts retain the relevant evidence without bulky generated screenshot resources. No credentials were printed or committed.

## Post-correction complete local gates

[Full grouped transcript](full-gates-grouped.txt): **exit0 / PASS**,363 backend,71 frontend unit,1 intentional drift-negative and118 browser tests, all mandatory setup/format/lint/type/contract/build gates, no skips or retries. All sixteen prototype cases passed; grouped desktop scans took9.3–14.4s and grouped mobile scans13.4–18.0s in this run. Production UI/assets/API/locks and retained test settings are unchanged from da60cee. The first full local114-pass transcript and failed hosted source matrix above remain preserved rather than overwritten. This second full run followed the specific in-scope test grouping change.

The closing commit includes that harness correction, source-CI evidence and this actual local result. Its automatically triggered Windows/Linux matrix is followed once and reported with exact run/job links in the final task response. No failed job is rerun. Its outcome must not be inferred from either source-run failure or local success. Even a passing closing matrix cannot establish the cause of the earlier council timing/context failures, human acceptance or real-release readiness.
