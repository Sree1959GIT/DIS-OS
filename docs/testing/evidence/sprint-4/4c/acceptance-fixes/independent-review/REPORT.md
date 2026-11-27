# DIS-OS Stage 4C independent acceptance review

**FAIL overall.** Six reproducible findings remain at `ed1e986bb0c818054da41c56dbde6d2aa120426c`. The principal acceptance blockers are historical information entering a blinded comparison after its declared cutoff and incorrect pass/fail decisions at both exact fixture thresholds. Real default-path release stayed blocked throughout.

Reviewed on 26 November 2026 in `C:\DIS-OS`, branch `main`. The repository was clean at entry and exit. New scripts, observations and screenshots are in this ignored review directory. Earlier evidence and founder services were preserved.

## Verdict by area

| Requested area | Verdict | Independent observation |
| --- | --- | --- |
| 1. Chronological leakage | **FAIL** | The rolling forecast scores used eligible development observations. The paired comparator read a later case question, and an as-of report exposed later lineage for an excluded origin. |
| 2. Independent metrics and immutable reports | **FAIL** | Brier, MAE, RMSE, scored denominators, revised cohorts and immutable history passed. Unavailable baselines disappeared from the baseline exclusion totals and rows. |
| 3. Actual blinding | **PASS for fixture label blinding** | The assessor received stable opaque response IDs, neutral labels and identical text. An early unblind returned 422. Authorized adjudication disclosed the mapping after both assessments. Content-time integrity is a separate failure in area 1. Real study blinding is **UNVERIFIED**. |
| 4. Promotion and rollback | **FAIL** | Explicit binding, concurrent updates, rollback ancestry checks exercised here, duplicate handling and historical pins held. Recovery after parent revocation and the response to a post-commit audit fault failed. |
| 5. Gate arithmetic and honesty | **FAIL** | Both inclusive thresholds failed on exact boundary counts. Zero denominators, zero baseline, ceiling effects, missing human evidence and real default release stayed blocked or unverified as applicable. |
| 6. Limits and overrides | **PASS** | Deep rejected 14,999 and 15,001 ms and accepted an explicit 15,000 ms. The server enforced independent unit, simulated cost and concurrency budgets. Approval bound the edited team version and effective limits. |
| 7. Scope and browser behavior | **FAIL for release recovery and error reporting** | Scoped access, withheld aggregates, Viewer restrictions, delayed-response protection, keyboard controls and layout checks passed. The Steward recovery form displayed no activation and submitted a value the server could never accept in that state. |

## Confirmed findings, ranked by severity

### 1. High — the paired comparator can read a case revision from after the common cutoff

1. Create a fictional case and retain its original question. Advance the fixture clock and change the question to include a marker.
2. Freeze a dataset at the later case version, then create a split whose as-of time precedes the edit. Generate a report and a blinded pair.
3. Read the pair as Analyst. Both responses quote the later question. In the API reproduction the declared cutoff was **23 December 2026**, while the case edit was **26 March 2027** on the fictional clock. The browser reproduction used a second fixture with a cutoff of **13 November** and an edit on **22 November**.

The assignment records a cutoff and gives both arms identical context, but the context contains the current-at-capture case. A comparison purporting to test what was knowable earlier can include the eventual result directly in the prompt. Both arms remained label-blinded. [Dataset capture](C:/DIS-OS/backend/src/dis_os/evaluation_service.py:415) · [Comparator context](C:/DIS-OS/backend/src/dis_os/evaluation_service.py:668) · [Question used in output](C:/DIS-OS/backend/src/dis_os/evaluation_comparator.py:33) · [API observation](cutoff.json) · [Browser screenshot](finding-cutoff.png)

### 2. High — both inclusive arithmetic thresholds can falsely fail at equality

1. Create a pair and submit two independent fictional annotations. For the retrieval-first arm use 20 unsupported claims out of 31 and 1 valid citation out of 11. For Decision Memory use 17 out of 31 and 21 out of 110. The probe assigns counts by neutral position and uses the authorized *subsequent* mapping to interpret them.
2. Calculate with exact fractions. Relative unsupported-claim reduction is `(20/31 − 17/31) / (20/31) = 3/20 = 15%`. Citation precision increases by `21/110 − 1/11 = 11/110`, exactly **10 percentage points**.
3. Adjudicate. The API and UI mark **both fixture gates failed**. Rounding each input ratio to 40 decimal digits before comparing can push an exact equality below its threshold.

This changes a decision at the documented boundary. The real default gate correctly remained blocked. [Ratio and relative comparison](C:/DIS-OS/backend/src/dis_os/evaluation_service.py:763) · [Percentage-point comparison](C:/DIS-OS/backend/src/dis_os/evaluation_service.py:790) · [Exact oracle and observed states](gates.json) · [Screenshot with counts](finding-threshold.png)

### 3. Medium — a Steward cannot recover a withheld active release through the release form

1. Activate a valid fixture configuration. Prepare a separately accessible replacement dataset, report and configuration. Narrow the old dataset's ACL in the disposable adapter to model revocation for Steward.
2. Open the case as Steward. The old report, dependent releases and metrics are correctly withheld. The workspace returns `active: null` and displays “Active demo activation none.”
3. Explicitly approve the accessible replacement. The browser submits `expected_active: null` and receives **409**. Refreshing leaves the same state. In the API probe, the same eligible replacement succeeded only when supplied with the actual old activation ID retained by the review harness.

The compare-and-swap guard prevents an overwrite. The ordinary recovery workflow has no usable concurrency token after revocation. [Filtered pointer](C:/DIS-OS/backend/src/dis_os/evaluation_service.py:247) · [Server comparison](C:/DIS-OS/backend/src/dis_os/evaluation_service.py:893) · [Form submission](C:/DIS-OS/frontend/src/EvaluationWorkspace.tsx:811) · [API evidence](release.json) · [Browser conflict](finding-recovery.png)

### 4. Medium — missing baseline predictions disappear from the exclusion count

1. Freeze two observed, scoreable held-out forecasts with no compatible development history and select the last-observed baseline.
2. Inspect the all-held-out and final-period baseline scores. The forecast section shows **2 scored**. The baseline section shows **0 scored, 0 exclusions**, and its exact-pairs list is empty.
3. Inspect origin lineage. Both forecasts are present and each explains that eligible development history was unavailable.

Abstention and the zero scored denominator are correct. The exclusion totals and row list understate attrition by two, which matters when comparing coverage. [Held-out row construction](C:/DIS-OS/backend/src/dis_os/evaluation_math.py:133) · [Final cohort handling](C:/DIS-OS/backend/src/dis_os/evaluation_math.py:308) · [Summary display](C:/DIS-OS/frontend/src/EvaluationWorkspace.tsx:307) · [Rows and origin reasons](screens-fixtures.json) · [Screenshot](finding-exclusions.png)

### 5. Medium — an activation can return HTTP 500 after it has committed

1. With a valid Steward activation and a fresh key, inject a failure only for the mutation audit event. HTTP 500 leaves records, key reservations and pointer unchanged.
2. Restore the mutation audit sink, reuse the unconsumed key, and inject failure only for the read audit event during response assembly. The client again receives **500**, now with one new activation, one reserved key, one successful mutation audit and the new active pointer.
3. Restore the sink. Replaying the same key returns **201** and the already-committed activation ID.

The second response miscommunicates the outcome. The accepted write itself is internally consistent and the retry creates no duplicate. The broad audit-failure atomicity guarantee in ADR0014 does not cover what the caller actually sees. This was a targeted disposable-adapter fault injection, not an observed outage of a production audit service. [Write and pointer ordering](C:/DIS-OS/backend/src/dis_os/evaluation_store.py:128) · [Subsequent response read](C:/DIS-OS/backend/src/dis_os/evaluation_service.py:373) · [Read audit](C:/DIS-OS/backend/src/dis_os/evaluation_service.py:202) · [HTTP responses and exact mutation audit](access-audit.json)

### 6. Medium — excluded future forecasts still disclose post-cutoff training references

1. Capture a dataset containing a final forecast issued on **16 February 2027** and a development outcome correction entered on **24 January 2027**. Run a split with as-of **25 December 2026** on the fixture clock.
2. Inspect the final forecast's origin in the saved report. It correctly says the forecast was unissued as of the cutoff and leaves its point null. Its training list nevertheless contains the exact later correction ID/version.
3. Check the score denominator. This reproduction scored zero forecasts. The error concerns historical lineage and chronology of disclosure, not contamination of a numeric score.

The function constructs training history at each forecast's issuance before checking whether that issuance lies beyond the report cutoff. The UI renders the resulting training references. [Training lookup](C:/DIS-OS/backend/src/dis_os/evaluation_math.py:82) · [Cutoff check](C:/DIS-OS/backend/src/dis_os/evaluation_math.py:97) · [Origin output](C:/DIS-OS/backend/src/dis_os/evaluation_math.py:151) · [Exact dated API reproduction](post-cutoff-origin.json)

## Checks that passed

**Forecast chronology.** A development value of 40 was eligible at the validation forecast and its revision. A correction to 44 entered later and became eligible for the final origin. A backfilled value of 999 entered after both origins appeared in neither training list. A development target overlapping validation was purged. Increasing the embargo to 480 hours removed otherwise eligible training and produced an abstention. Held-out observations did not train the final origin. A split beyond dataset capture returned 422. Code inspection confirmed identity preprocessing without fitting, tuning or imputation. Final observations are excluded from training; the demo allows exploratory creation of additional split/report records, so it cannot establish a prospectively untouched human study. [Chronology, row IDs and purge evidence](chronology.json) · [Rolling-origin implementation](C:/DIS-OS/backend/src/dis_os/evaluation_math.py:57)

**Independent metrics and history.** For original forecasts 75 and 79 against outcomes 80 and 67, MAE was **8.500000** and RMSE **9.192388**, each with denominator 2. A revised forecast of 73 against 77 scored separately with denominator 1 and MAE/RMSE **4.000000**. One unmatched forecast was excluded with an explicit missing state. Binary probabilities 0.75 and 0.50 against 1 and 0 gave Brier **0.156250**, denominator 2. An exact constant forecast of 67 against 67 produced **0.000000** for both error metrics. Development outcomes 0, 1 and 1 gave a frozen base rate of **0.666666666667** and final Brier **0.111111**, consistent with the independent fraction 1/9. A binary cohort rejected last-observed, and mixed counts/EUR rejected a common constant. A later correction, new dataset, rubric and configuration left the original report record exactly equal on reread. [Forecast and score evidence](chronology.json) · [Base-rate oracle and dimension rejection](baseline.json)

**Blinding.** Repeated authorized reads preserved response order, UUIDs and text. General pair reads omitted the raw record, mapping, nonce and seed. Neutral response labels, identifiers, identical output text, history names and the inspected assessor UI disclosed no arm assignment. The evaluation region contained zero download links; inspection found no evaluation download route. An early adjudication returned 422. Duplicate response scoring returned 409. Auditor could unblind a completed pair; Analyst direct-ID access to that adjudication returned 404. Role switching remains available in the demo. A person intentionally operating both demo sessions is outside the label-blinding result. Representative arm outputs could contain their own identifying clues. [API observations](gates.json) · [Browser observations](browser.json) · [Assessor screenshot](assessor.png) · [Evaluation routes](C:/DIS-OS/backend/src/dis_os/evaluation_routes.py)

**Release and limits.** Missing report, foreign report, incompatible configuration, absent affirmative approval, real-default target, unregistered model reference, stale producing report and revoked evidence all failed the exercised checks. An exact duplicate produced one activation and one matching write audit. Two competing requests from the same pointer produced one 201 and one 409. An invalid rollback left the records, reservations and pointer unchanged. Valid rollback appended history. A previous completed Deep run retained its exact producing pin. The fixture records remained illustrative and factual-support ineligible. [Release, rollback and audit evidence](release.json) · [Store implementation](C:/DIS-OS/backend/src/dis_os/evaluation_store.py:128)

Deep rejected lower, higher, string-valued and independently underfunded or over-concurrent settings. The browser retained the Deep draft after 14,999 ms and displayed the 15,000 ms requirement. At 15,001 ms it displayed the upper bound. Explicit 15,000 ms succeeded with the existing 32,768-unit, 40,000 simulated micro-USD and concurrency-2 limits. A separately approved Quick team could override the default. A conflicting pair of adaptive/team limits returned 422. An edited 6,300 ms team rejected stale approval with 409, absent approval with 422 and attempted run-time limit override with 422. Approval of the new version returned 202 and completed with the exact 6,300 ms limit. [Limits and pins](release.json) · [Exact approval](approval.json) · [Retained draft](deep-retained.png)

**Scope, audit and browser.** Thirty-nine valid-body, unauthorized role/scope requests exercised all nine evaluation mutation routes. All returned 403 or 404 and left evaluation records, reservations and active pointers unchanged. Six record identities were also tested against another case, tenant and workspace. After revocation the protected dataset, reports and aggregates disappeared; an authorized Analyst still read the original immutable report. The mutation audit bound owner, case, resource ID, version and reason. The browser journey created dataset, rubric, split, configurations, reports and a pair, scored both responses, adjudicated, activated twice, rolled back and reopened history as Viewer. Viewer had zero writable forms and no adjudication history button. A delayed successful read released after a newer simulated 403 restored zero protected articles. Browser network faults were injected only into the disposable session. [Role matrix and audit](access-audit.json) · [Browser journey](browser.json) · [Viewer history](viewer-rollback.png) · [Withheld view](withheld.png)

Keyboard Enter opened the evaluation section, submitted focused forms and inspected history. The report's 320 CSS-pixel viewport had scroll width 320. Chromium's native tabs zoom API returned factor 2, with a 640 CSS-pixel viewport and scroll width 640. [320 px screenshot](report-320.png) · [Native 200% screenshot](report-zoom.png)

## Evidence boundaries and reproduction

- **Fresh review.** API probes used new fictional data in disposable FastAPI applications. Test helpers supplied upstream case, selection and forecast setup. Independent arithmetic used literal inputs, integer fractions and square roots. No existing regression result supplied the expected values. Browser checks used a fresh source build under this cache directory, isolated Chromium profiles, and loopback ports 25743/25744. The defect screenshots came from a second disposable fixture server. IDs and clock dates can differ between the API and screenshot reproductions.
- **Scripts.** [Shared setup](common.py), [chronology](chrono.py), [binary baseline](baseline.py), [gates and release](release.py), [scope and audit faults](access_audit.py), [exact approval](approval.py), [browser journey](browser.cjs), and [finding screenshots](screens.cjs) with their [fixture server](finding_server.py) and [disposable web server](web.mjs). Browser scripts check that both review ports are free. The cutoff clocks are fictional. Retry runs during harness setup addressed browser startup and locator selection; the reported journeys completed successfully.
- **Historical implementation evidence.** The baseline records 354 backend tests, 68 frontend unit tests, one intentional contract drift rejection and 100 browser tests. The previously completed Windows/Linux run is historical. This independent acceptance review used focused probes and did not rerun the full suite or CI. [Committed verification](../../docs/testing/evidence/sprint-4/4c/configuration-bounds/README.md) · [Historical CI](https://github.com/Sree1959GIT/DIS-OS/actions/runs/45809000060)
- **Unverified real-world evidence.** Both comparators emit identical synthetic fixture text. Human task time, comprehension, screen-reader acceptance, representative comparator behavior, live-provider behavior, real longitudinal outcomes and agreed real sample adequacy/noninferiority margins remain unverified. In-memory data and audit reset on restart. A fixture mechanics pass provides no basis to change the real default or claim better decisions.


