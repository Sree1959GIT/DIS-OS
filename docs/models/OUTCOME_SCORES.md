# Stage 4B matched outcome scores

Implemented method `outcome-scores-1.0` in `backend/src/dis_os/outcome_scores.py`; contract projection `4b-1.0`. This is deterministic descriptive arithmetic on manually supplied fictional records, **not real-world calibration, causal attribution or evidence of improved decision accuracy**. No model training, backtest, reliability bins, blinded comparison or configuration release is implemented here.

## Applicability and inputs

A frozen, estimable forecast must explicitly declare `binary_event` or `continuous_point` and a resolution rule at issuance. Unclassified Stage4A records remain readable and abstain; their meaning is never inferred retrospectively. Binary forecasts require a probability in [0,1] and a resolved observation exactly 0 or 1. Continuous point scores currently support count or currency units, including zero and negative values. Interval/quantile metrics abstain because no interval/quantile forecast contract exists.

An observation identifies an exact forecast version and exactly matches its metric definition, population, Units (including currency and horizon), target start and calculated target end. No normalization, currency conversion, horizon conversion, imputation or clipping occurs. A final observed/missing outcome is entered only after the window closes. Event/measurement time, information availability and server entry time remain separate. Events cannot precede issuance or fall outside the forecast window; availability cannot precede the event or exceed entry time. A late entry cannot masquerade as knowledge available at issuance. Missing, censored and not-yet-due states require explanations and carry no numeric value.

Only forecasts for the option selected at their issuance accept observed outcomes. Later selection changes do not delete the old forecast, but do not turn initially unchosen scenarios into observed counterfactuals. New forecasts require a current explicit selection. A revision is a new issuance linked by `previous_forecast`, with the same option/metric/population/Units/outcome type/resolution rule; the original values, issuance, assumptions and lineage remain immutable. Wording-only revisions retain exact saved calculation/input/evidence references. Choosing a different supported method or reference is explicit.

Corrections explicitly supersede the latest observation of that exact forecast. Originals stay inspectable; only the latest authorized observation enters a score. Current authorization/eligibility of all historical parents is checked before releasing rows or aggregates. A withheld component contributes neither its values nor a score. The server never falls back to an older visible observation when the latest one is hidden.

## Formulas, grouping and precision

For n matched pairs (forecast p, outcome y):

- Binary Brier = sum((p − y)²) / n. Lower is better; this is a probability scoring rule, not measured confidence in a decision.
- Continuous MAE = sum(abs(p − y)) / n.
- Continuous RMSE = sqrt(sum((p − y)²) / n).

Each group matches exact metric, population, Units, resolution rule and outcome type. Original and revised forecasts form separate cohorts; revisions never improve the original cohort retroactively. Windows are matched individually to their own forecasts, rather than requiring all grouped forecasts to share calendar dates. Denominators count matched forecast/outcome pairs, **not independent people or events**; repeated or overlapping forecasts can be dependent. No sample adequacy or uncertainty interval is claimed.

Inputs use existing bounded ordinary decimal strings: at most 12 fractional places, magnitude at most 10¹², no exponent/NaN/infinity. Private Decimal precision 40 and ROUND_HALF_EVEN apply to arithmetic, with six decimal places at the output boundary and normalized negative zero. Resource/cost validation uses the same private context. The method version, precision, rounding, exact forecast/observation references and as-of authorization time are returned with the computed view. The summary is recomputed on authorized reads; it is not an immutable Stage4C evaluation/release report. Identical authorized entries/as-of time give the same numerical outputs.

At n = 0 no division occurs: no group is emitted and `abstained` is true. Rows show missingness/exclusions: unresolved window, absent observation, censored/missing/not due, unchosen scenario, unclassified/not-estimable forecast, incompatible dimensions/times or withheld content. Visible totals include withheld metadata rows but disclose no hidden metric/value. Empty groups are never displayed as zero error.

## Independent worked examples

Binary probabilities 0.8 and 0.3, observed outcomes 1 and 0:

`((0.8 − 1)² + (0.3 − 0)²) / 2 = (0.04 + 0.09) / 2 = 0.065000`, n = 2.

Continuous forecasts 100 and 80, observations 90 and 100 in matching count units:

`MAE = (10 + 20) / 2 = 15.000000`.
`RMSE = sqrt((100 + 400) / 2) = sqrt(250) = 15.811388`, n = 2.

Correcting an earlier binary observation from 0 to 1 changes the current matched score, preserves the original observation and never counts both corrections. Tests assert these literal independent answers, probability endpoints, incompatible matches, absent data, zero/negative/extreme values and a changed caller Decimal context. Browser fixtures explicitly advance a **case-local test clock**, not actual longitudinal time, to exercise resolution/corrections within an isolated session.

## Limits and operation

All inputs/outcomes are explicit user judgments or manually supplied synthetic data; no arbitrary URL fetching, professional assessment or independent fact verification occurs. External changes and implementation deviations are recorded separately; observed success is not proof of the chosen action's causal effect. All data/audit/history reset on API restart. Real longitudinal use needs approved durable storage/audit, identity, consent/retention and genuine outcome collection. Human comprehension/screen-reader testing and real calibration remain unverified. Stage4C remains unimplemented.

Stage4B acceptance correction (25 November2026): the current row state becomes overdue_missing after the target closes when its latest immutable observation is not_yet_due. The historical observation keeps its original state. No numerical formula, pair matching, rounding or engine identity changes. Each correction predecessor's linked check-in and historical plan/selection is reauthorized before release or score inclusion. See [ADR0013](../../adr/0013-stage4b-acceptance-corrections.md).
