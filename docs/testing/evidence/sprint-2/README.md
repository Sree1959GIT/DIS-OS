# Sprint 2 functional verification — 16 November 2026

Subsequent bounded work: the [original independent review](independent-review-2026-11-16/REPORT.md) is archived separately from [17 November acceptance-fix verification](acceptance-fixes-2026-11-17/README.md). Earlier results below remain historical. New Monte Carlo outputs use version1.1 for corrected Bernoulli support; prior1.0 results are preserved.

Recovery baseline: bb996a8975b71d9ded71efba4acf34cbc684efe9. Fictional local inputs only. This is deterministic calculation/workflow verification, not decision-accuracy evaluation or human acceptance.

The full `scripts/check.ps1` command runs every mandatory gate. `local-results.json` records the actual environment, counts and selected final output; `worked-examples.json` contains exact specifications, outputs, warnings, sensitivity and runtime/configuration metadata from direct engine execution. CI results and links are recorded separately after observing the pushed commit. Ignored logs/reports and expiring Actions artifacts are supplemental.

## Observed examples

| Model         | Explicit example                                                           | Result                                                     |
| ------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Weighted      | Weights Value 0.6/Ease 0.4; A 80/50, B 60/90                               | A=68, B=72; B first under these preferences                |
| EMV/tree      | Risky 0.25×100 + 0.75×−20; Safe 15; USD/12 months                          | Risky=10; risk-neutral decision selects Safe=15            |
| Monte Carlo   | USD/12 months, independent Uniform(0,100), coefficient 1, seed 42, N=1,000 | p05=5.452602; p50=48.754994; p95=94.418782; mean=49.930168 |
| Binary Bayes  | Prior 0.2; event likelihoods 0.8 given H / 0.1 given not-H                 | Posterior=0.666667                                         |
| Beta-binomial | Explicit Beta(2,2), 3 successes / 4 trials                                 | Posterior Beta(5,3), mean=0.625000                         |

Currency display independently rounds to two places; canonical outputs retain six. Model cards in `docs/models/` specify applicability, formula, required inputs, limits and precision. These numbers depend on user assumptions; percentiles/posteriors are not measured real-world confidence. Arithmetic never promotes evidence or makes a fact.

## Browser observations

The desktop/mobile suite creates each model through the browser, acknowledges fictional assumptions, validates bad weights, saves exact input versions, runs and reloads results, and verifies Viewer read-only access. A separate scenario revises input values while retaining the earlier result and inspects linked excerpt v1 after the excerpt advances to v2. API regressions separately cover canonical excerpt v4, captured source versions, scope denials, stale-version rejection, freshness boundaries and append-only audit integrity.

Committed `calculation-{weighted,decision_tree,monte_carlo,bayesian}-desktop.png` screenshots show results at **320 CSS pixels** in the desktop profile. They were visually inspected: readable wrapping, ordered cards, explicit warnings and sensitivity/trade-off text. The filename identifies the originating profile, not a wide desktop viewport. `calculation-evidence-history-desktop.png` shows exact retained historical content and source reference/version. Long result pages require vertical scrolling; disclosures hold detailed parameters/contributions.

`calculation-native-200-{desktop,mobile}.png/json` record separate disposable **desktop Chromium windows** invoked from both profiles. Native `chrome.tabs.getZoom` returned 2; CSS width=640, height=450, devicePixelRatio=2, scrollWidth=640 at a physical 1280×900 window. Shift+Tab/Tab/Enter operated the run form, a second result was appended and focus returned to the result heading with a 3px visible outline. CDP viewport capture preserves actual native zoom. Native zoom is not CSS scaling or mobile pinch emulation. Form/results at 320px had no horizontal document overflow; tested result states had zero axe A/AA violations.

Preliminary full-run failures: three native-zoom cases timed out during Chromium context closure after their assertions passed, with one worker teardown timeout. Traces localized the waits to browser shutdown; limiting concurrency to two workers made all four retained native-zoom cases pass together, consistent with contention. Every assertion, existing 30-second test timeout and zero-retry policy remains. Earlier development caught locator ambiguity and numeric validation copy; regressions were corrected rather than skipped. The final full run is recorded independently in local-results.json. Screenshot review also corrected shared inspection text from “claim link” to “saved link,” with a calculation-specific regression.

## Hosted application-commit verification

Application commit **30dac1a82d0f147cc726ddd1348caa2132807454**, [run 43908101425](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43908101425): both [Windows](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43908101425/job/133442318449) and [Linux](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43908101425/job/133442317972) completed successfully with locked setup, all gates and artifact upload. Both logs report 177 backend, 13 frontend, 1 contract-drift and 32 browser tests, Python 3.14.10, Node 24.22.2 and the final PASS line. `ci-results.json` retains selected observed logs and job steps. No hosted failure/retry was needed. The closing documentation commit records these results; its own CI is separately followed and reported in the closing response.

## Limits

Only isolated ports 18000/15173 and fictional fixtures were used; no founder service was restarted. No changes to dependencies, lockfiles or system installations. Node 24 was selected only through the existing project-local cache/PATH. Local setup reused locked installations; hosted CI exercises clean-runner setup separately. Fresh founder machine, path with spaces, human screen reader and manual accessibility/zoom acceptance remain unverified. The previous founder keyboard acceptance stays historical, not renewed by automation.

Cases, historical snapshots, inputs, results and audit disappear on API restart. Demo bearer identities are public and not production authentication. No real data, durable audit, correlation model, FX, discounting, credible intervals, synthesis, research, agents or later-sprint capability was added.
