# Independent Sprint 2 acceptance review

Baseline: 01a076f6d9a52962a17128565615c5b18ef765b8. Review date: 16 November 2026 (Asia/Calcutta). Scope: read-only source/document/evidence inspection and fictional browser/API acceptance. No fixes, commits, pushes, dependency installations or Sprint 3 work.

## Assessment

Two confirmed findings: one P2 numerical explanation defect and one P3 usability defect. Core independent arithmetic, exact seeded replay, historical preservation and tested authorization paths passed. Recommend correcting the P2 support-range defect before unconditional Sprint 2 acceptance. This is not evidence of improved decision accuracy.

## Confirmed findings, by severity

### F1 — P2: Bernoulli probability boundaries display impossible model-support endpoints

Reproduce in Decision cases → Calculations and quantitative inputs → Prepare a new quantitative scenario:

1. Choose Seeded Monte Carlo, currency USD, horizon 6 months, 100 samples, seed 0.
2. Add one two-outcome (Bernoulli) variable with low 0, high 100, coefficient 1, high-outcome probability **0**. Explicitly acknowledge these fictional assumptions, save and run with a reason.
3. All percentiles/mean correctly equal 0, but **Model support maximum is 100**. The actual support is only {0}, so its maximum is 0.
4. Change the explicitly entered probability to **1**, save as another scenario and run: all percentiles/mean correctly equal 100, but **Model support minimum is 0**. Actual support is {100}.

This affects claimed attainable range, not the observed percentile/mean arithmetic. A nontechnical user could believe an impossible payoff remains in the supplied model. The model card calls these mathematical support bounds; the UI calls them model support minimum/maximum. If the intended feature is only a conservative enclosure from entered low/high, that limitation is not expressed in these labels.

Code: backend/src/dis_os/engines.py lines 158–168 accumulates unconditional low/high bounds before examining the Bernoulli probability; lines 203–204 expose them as model support. docs/models/MONTE_CARLO.md line 15 makes the support claim.

Evidence: [p=0, including retained parameters](08-bernoulli-zero-support.png), [p=1](09-bernoulli-one-support.png); observed.json → observations.mcZero / mcOne. Both cases were entered and run through the browser.

### F2 — P3: Obsolete validation message remains after selecting a different engine

1. Choose Bayesian update → Beta prior and Bernoulli counts; enter alpha=0, beta=5, successes=0, trials=0 with the common required fields and acknowledgement. Save.
2. Observe the appropriate rejection: “Beta-binomial needs positive explicit alpha/beta and 0 <= successes <= trials”.
3. Switch Engine to **Seeded Monte Carlo** and fill its parameters. Before submitting, the old beta-binomial error remains in the Monte Carlo form. It clears only on another save attempt.

This is misleading recovery guidance; invalid data was not accepted. Code: frontend/src/QuantitativeEditor.tsx lines 523/534 retains error state until submission, while the engine selector at lines 574–575 resets only the parameter draft.

Evidence: [Monte Carlo form with the stale Bayesian error](05-stale-validation-after-model-change.png), observed.json → observations.staleValidation. [Sample-limit validation](07-sample-limit-validation.png) and [impossible-event validation](04-impossible-observation.png) otherwise show appropriate rejections.

## Independent numerical checks

Expected answers were calculated in oracle.py using Python Fraction arithmetic, with no DIS-OS application/test/client imports. The application was then exercised through real browser forms. Shipped model-card examples and existing pass counts were evidence to inspect, not arithmetic oracles.

| Scenario | Separately computed expectation | Observed |
| --- | --- | --- |
| Weighted benefit/cost-transformed preferences | Lean=0.7×60+0.3×90=69; Full=0.7×90+0.3×40=75 | 69 / 75, Full first |
| Explicit normalization of weights 1/1 | Lean=(60+90)/2=75; Full=(90+40)/2=65 | 75 / 65; unflagged normalization rejected |
| Exact tie under equal weights | Lean=(80+60)/2=70; Full=(60+80)/2=70 | 70 / 70, stable input order |
| Nested chance/decision tree | Expand=.6×200+.4×−50=100, versus Hold70; Operate=.5×60+.5×−40=10, versus Exit20; Adaptive=.4×100+.6×20=52, versus Fixed45 | Root52; intermediate100/10 and chosen Expand/Exit/Adaptive correct |
| Binary Bayes | (.3×.75)/(.3×.75+.7×.25)=.225/.4=.5625 | 0.562500 |
| Beta-binomial | Beta(3,5), 4 successes/7 trials → Beta(7,8), mean7/15 | 0.466667 |
| Zero-trial beta-binomial | Beta(3,5), 0/0 → prior mean3/8 | 0.375000 |
| Bayesian prior endpoints 0/1 with nonzero event likelihood | Posterior0 / posterior1 | 0.000000 / 1.000000 |

Weighted cost handling was explicit: affordability=100−cost in the chosen comparison units, with costs Lean10/Full60 mapped to scores90/40. No automatic minimization or inferred conversion was assumed. The UI describes benefit-oriented scoring and the result explains that costs need an explicit user-defined transformation. Contributions make the Full advantage inspectable: Benefit +21, Affordability −15, net +6.

Tree units were EUR over 6 months at every leaf. Its displayed terminal range −50..200 explicitly includes unchosen branches; this is documented and is distinct from F1. Screenshots: [weighted](01-weighted.png), [nested tree](02-nested-tree.png), [binary](03-binary.png), [tie/normalization](12-tie-and-normalization.png).

### Monte Carlo: exact replay versus reasonableness

Local application runtime matches the recorded CPython **3.14.7**, decimal1.70/libmpdec4.0.0; browser Chromium158.0.8127.18, installed Playwright1.65.0. Vite was launched with the existing project-local Node24 path. No installation occurred.

The independent sampler uses fresh stdlib Random(integer seed) and getrandbits(64), forming **exact Fraction(bits,2^64)** for each draw. It independently constructs Uniform and Bernoulli samples, sorts them and selects nearest-rank order statistics using ceil(pN/100). For N=1,000 these are the 50th/500th/950th samples, not interpolated quantiles. Parameter ordering and one draw per variable/sample were inspected in code. Triangular inverse-CDF/square-root logic was read against its model card; a missing-mode negative was executed, but no independent positive triangular replay was run.

- Recorded Uniform(0,100), coefficient1, seed42, N1,000: independent p05/p50/p95 **5.452602 / 48.754994 / 94.418782**, mean **49.930168**. A new application run from the recorded configuration matched all four values. The expected values came from oracle.py, not the evidence file's outputs.
- New two-variable browser scenario: −2×Uniform(10,30) + Bernoulli(high100, low0, p=.25), independent variables, seed17, N1,000. Independent and application p05/p50/p95: **−56.740543 / −33.047639 / 71.905198**; mean **−14.279248**; support −60..80. Rerunning the exact saved input produced identical output and a new result ID.
- Separately, the novel model's theoretical mean is −15, variance2008.333333 and sample-mean standard error about1.417157 at N1,000. The observed mean is about0.509 standard errors from −15: statistically reasonable for this fictional model. This diagnostic does not prove the sampler or validate real-world assumptions; exact seeded agreement is a distinct reproducibility check. Simulated percentiles need not equal theoretical distribution quantiles.

Evidence: independent-expected.json retains rational derivations, first five draws/rank positions and reasonableness calculations; observed.json retains server responses/configuration metadata. [Negative-coefficient simulation](06-monte-carlo-negative.png).

## Browser history and governed access

- Created a case through the browser; manually prepared/saved/ran all four engine families, including both Bayesian models, without using the app's worked-example fill button. Synthetic source/excerpt fixtures and some negative/scoped fixtures were arranged through the same isolated API.
- Initial weighted result retains inputv1/casev1/excerptv1/captured sourcev1. Source and excerpt metadata/text advanced to v4 and the case to v2. Exact historical UI inspection still displays original v1 text/reference, with explicit current-v4 labels. The complete original result JSON remained byte-for-byte equivalent after reread.
- Opening the quantitative editor selected the saved composite excerpt ID:v1 and labelled it historical beside currentv4. A title/wording-only revision with a reason saved inputv2 and preserved evidencev1. Refresh/reopening retained the link. A later explicit score change saved inputv3 and returned Lean97/Full75; the original result remained Full75/Lean69. A new run captured casev2, while the original retained casev1.
- Viewer could inspect allowed historical content and results; preparation, revision and run forms/buttons were absent. Viewer direct-ID access to a restricted result returned a denied state without protected title/content; restricted history was omitted.
- **53 new authorization probes** covered all four roles from another tenant and another workspace, direct historical input/result/evidence/audit IDs, cross-case IDs/computation, readonly role writes/revisions/runs, Viewer audit denial, client identity-field injection and restricted input/result reads. All denied as expected (concealed404, permission403, or input-schema422 for forbidden identity fields); no protected historical content leaked.
- Case audit bound calculation ID/version, actor, scope and the supplied reason; it contained the wording-revision reason and relevant same-scope denials. Audit is process-local, not production-durable. Existing snapshot/CAS and shared audit-port checks were inspected read-only; this review did not newly inject audit-store failure or run a concurrency/CAS race.
- A synthetic factual-claim attempt was rejected422. The reviewed evidence remained draft/unverified and factual-ineligible after calculation runs; all 18 inspected review results explicitly remained illustrative and factual_support_eligible=false. Output text distinguishes model percentiles/posteriors/preferences from measured real-world confidence.

Evidence: [historical excerpt/source](10-exact-evidence-and-source-v1.png), [wording revision](11-wording-revision-preserves-link.png), [Viewer history](13-viewer-historical-read.png), [Viewer denied ID](14-viewer-direct-id-denied.png).

## Applicability and invalid inputs

**18 new invalid-input fixtures** returned422 without adding a successful calculation: negative/all-zero weights; NaN score; tree currency/horizon/unit mismatch; chance probabilities not summing to1; missing prior, impossible observation, negative probability; negative alpha, successes exceeding trials, negative trial count; sample count20,001; negative seed; 120,000 total variable draws; unsupported correlated_sum model; triangular distribution without mode. Browser validations additionally covered the weight-normalization opt-in, impossible event, invalid alpha/probability and sample cap. Valid prior0/1 and zero trials passed. Negative simulation coefficients and mixed independent distributions passed. Units are labels with explicit comparison horizons; no FX or discounting is introduced.

The lower sample boundary, fractional sample counts, simulation-specific unit mismatch and a stale-version request were not separately executed in this review; an optional final extra-probe attempt occurred after closing the request context and sent no requests. Their validators/CAS were read, and prior evidence reports them, but that is not new acceptance evidence. No full scripts/check.ps1 or hosted CI rerun was performed for this read-only review.

## Usability, limits and optional improvements

Confirmed: keyboard skip link on a fresh workspace focuses main with a visible3px outline. Case-result navigation intentionally focuses the result heading; Tab from that state enters result controls rather than the page's skip link. At320px both historical result/evidence and the new depth-five nested editor fit with document scrollWidth320 and no overflowing elements. The nested form had zero axe A/AA violations in the tested state. These checks cover selected states, not exhaustive accessibility.

Native200% was set through a test-only Chrome extension in a separate disposable profile; chrome.tabs.getZoom returned2. At physical1280×900, CSS viewport640×450, DPR2, document scrollWidth640. Shift+Tab/Tab/Enter reached run-reason/run controls, appended a historical-v1 rerun and returned visible focus to the result. Tab/Enter opened the exact linked historical evidence with a visible3px outline. [Native screenshot](18-native-200-keyboard-history.png), native-zoom.json; [320px history](15-narrow-history.png), [320px nested editor](16-narrow-nested-tree-form.png), [skip link](17-keyboard-skip-focused.png).

Optional improvements (not confirmed functional failures):

- Add a short driver sentence, e.g. “Full gains21 Benefit points but loses15 Affordability points, finishing6 ahead,” so a nontechnical reader need not open contributions and perform subtraction. Current contributions/sensitivity are inspectable; actual user comprehension was not measured.
- Explicitly label exact ties/shared rank rather than relying on equal values, a zero gap and input order. The tie arithmetic is correct.
- Include field names/paths in generic numeric validation (for example the sample-cap message currently says only “Input should be less than or equal to20000”).
- Match the beta-binomial UI warning's “exchangeable independent” wording to the more precise model-card statement: conditionally independent given the unknown probability.

Documented design limitations: independent additive simulations only; risk-neutral EMV; benefit scores require manual cost transformation; no correlation fitting, FX, discounting or Bayesian credible intervals; runtime/version-scoped replay; two-place currency display while canonical API outputs retain six places. No source text is converted automatically into probabilities or facts. In-memory demo identity/storage/audit resets on restart. Human screen reader, founder fresh-machine, path-with-spaces, manual accessibility/zoom sign-off and nontechnical participant comprehension remain unverified. None is relabelled complete by this browser review.

## Preservation and artifacts

All117 tracked source/configuration/documentation/existing-evidence files match the pre-review SHA-256 snapshot. Git remains at the requested baseline with a clean working tree. New artifacts are only in this .cache folder. Founder ports8000/5173 had no listeners at review start and end; they were never called or restarted. Review API20328 and Vite used18000/15173 and were stopped afterward; review browsers were closed. No reference repositories were touched.

Artifacts: oracle.py, independent-expected.json, observed.json, before.json, preservation.json, native-zoom.json, axe-nested.json, this report and18 screenshots. server.py contains only isolated fictional identity wiring. Browser profiles/extensions are review-local supplemental artifacts. Harness locator/timing corrections were distinguished from application findings; the successful acceptance observations above were rerun against settled UI states.
