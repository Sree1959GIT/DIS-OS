# Stage4C evaluation model card — evaluation-1.0

Applicability: descriptive fictional business fixtures and within-session forecast/outcome engineering. No improved accuracy, real calibration, professional expertise, causal inference or production readiness claim. [ADR0014](../../adr/0014-immutable-fixture-evaluations-and-demo-release.md) defines access, chronology, blinding and release semantics.

## Independent worked examples

- Explicit binary probabilities0.8 and0.3, resolved outcomes1 and0: `(0.2²+0.3²)/2=0.065000` Brier, denominator2. Zero matched pairs abstain without a zero score.
- Explicit continuous predictions100/80 and observations90/100: MAE`(10+20)/2=15.000000`, RMSE`sqrt((100+400)/2)=15.811388`, denominator2 in the same unit/horizon. No incompatible unit/currency/population pooling.
- Chronological fictional development origin day0 has outcome90 entered day35. Validation day40 predicts100/outcome110; final day80 predicts120/outcome130. With development-end day39, final-start day80 and as-of day115, both last-observed baselines use90. Forecast MAE/RMSE10; baseline MAE30/RMSE31.622777. A correction95 entered day90 cannot train either earlier origin. The validation outcome cannot train final. Final baseline MAE40, denominator1. Backfilled event dates never change server entry time.
- Purge rule: development target-end day31 +300-hour embargo exceeds origin day40, so that training pair is excluded. Empty compatible history blocks that baseline, with exact purged references. Constant105 gives absolute error5 against110. Binary base rate uses only compatible eligible development outcomes, including zero/one; no probability clipping.
- Paired annotation arithmetic: baseline unsupported4/20=.20 versus candidate3/20=.15 gives25% relative reduction; citation precision8/10=.80 versus9/10=.90 gives10pp. These hypothetical manual fixture counts pass only those arithmetic thresholds. Zero/undefined baseline or precision above.90 blocks the applicable comparison. Real release still fails closed without representative/human/real evidence.

## Inputs and lineage

Freeze exact dataset/rubric/split/configuration UUID/version/hash, original case snapshot, forecast versions, all permitted correction versions, availability and entry times. Split has aware development/final/as-of times, explicit baseline/constant and bounded embargo. As-of cannot exceed dataset capture/current time. Incompatible baselines/dimensions, future or malformed temporal metadata are refused. No parameter, weight, outcome, uncertainty or missing value is silently inferred.

Every immutable report records harness/golden/rubric/preprocessing/baseline/engine/prompt/registry/model/runtime versions, origin training/purge references, included/excluded pairs, denominators, validation/final cohorts, routing/safety/abstention/replay counts and gate states. Later data or config changes require new records. Historical references remain subject to current authorization and factual-support eligibility; a successful score never upgrades synthetic evidence.

## Numerical guarantees and limits

Shared Decimal40 HALF_EVEN arithmetic, final six places; binary development base rates record12 places before scoring. No randomness in baseline/score computations. Blinded presentation uses stdlib MT19937 seed mixed with a recorded server nonce; metadata is disclosed only after authorized adjudication. Response generation itself is identical deterministic fixture text. Per-arm token limits bound the fixture response using UTF8 bytes (four bytes per declared unit); the supplied case retains its existing bounded intake contract. This is output accounting, not a provider input/output token meter or measured provider cost/time. No provider or human task timings exist.

Report uncertainty method is `descriptive_only_no_sampling_inference`. Matched pairs are not independent people/events; tiny/selected fictional samples establish no adequacy. No real reliability diagram/binning, confidence interval, significance, noninferiority or classifier/time-series model is claimed. Missing real preregistration/margins/outcomes/labels/comparator/providers/human studies block the real gate. Seasonal baselines, interval/quantile metrics and model adoption remain unsupported; no fabricated counterfactual outcomes for unchosen options.

Restart resets datasets/reports/active configuration/audit. Supply fictional data only. Human accessibility/comprehension, founder manual zoom, fresh-machine/path-with-spaces and real longitudinal/provider evaluation remain separate acceptance requirements.


Configuration4c-1.1 freezes explicit existing run limits and checks actual scheduler feasibility at save/report/activation/default/start boundaries. A new Deep default with an unchanged10000ms cap is rejected, not silently shortened or granted extra budget. Explicit15000ms supports three rounds within the unchanged unit/cost/concurrency caps. Configurations and producing pins retain these values; explicit team overrides remain separately approved. This changes configuration input/compatibility contracts, not arithmetic formulas or real-provider limits.
