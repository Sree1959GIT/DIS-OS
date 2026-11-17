# Seeded Monte Carlo — monte_carlo-1.1

Version 1.1 corrects mathematical support for Bernoulli probabilities 0/1. Engine identity and formula identity are both 1.1; schema remains 2.0. Sampling, draw ordering, seeds, percentiles, sample extrema and arithmetic are unchanged. Stored 1.0 results retain their original outputs/version, including the known boundary-range defect. Reading history never recalculates it; a new run uses 1.1 and appends a new result. Other engine families remain 1.0.

Applicability: independent additive scenarios Y=Σ coefficient_i×X_i, all in one explicit currency or net-count unit/time horizon. No correlation fitting, production forecasting, unbounded tails, random seed selection, data extraction or learned distribution is provided. Counts can represent net changes and may be negative; users must choose physically meaningful bounds for their use case.

Every variable requires a name, coefficient and explicit distribution. Supported distributions:

- Uniform: low≤high, X=low+(high−low)u, u in [0,1). Equal bounds are a deterministic variable.
- Triangular: low<high with an explicit low≤mode≤high. Split c=(mode−low)/(high−low). If u<c, X=low+sqrt(u(high−low)(mode−low)); otherwise X=high−sqrt((1−u)(high−low)(high−mode)). Endpoint modes are supported.
- Bernoulli two-outcome: explicit high-outcome probability p in [0,1], X=high when u<p, otherwise low. At p=0 only low is attainable; at p=1 only high is attainable; at 0<p<1 both endpoints are attainable. It is not an inferred frequency or confidence level.

Mixed units/currencies/horizons, missing bounds/modes/probabilities, low>high, unsupported fields/models, absent/noninteger seeds/counts and exceeded bounds are declined. Limits: 1–20 variables, 100–20,000 samples, ≤100,000 total draws, seed 0–2^32−1 and |coefficient|≤1,000,000. No silent clipping, normalization or resource-limit truncation.

Generator: a fresh **Python stdlib random.Random(integer seed), MT19937**, local to each run. One getrandbits(64) is consumed per variable per sample, in submitted variable order; u=Decimal(bits)/2^64. No global random state or float distribution sampler is used. Decimal precision 40/half-even handles transformations and square roots. The stored result records Python, Decimal/libmpdec, generator description, formula/schema versions, every distribution parameter, sample count and seed. Replay guarantees are scoped to those recorded versions and ordering; future runtime compatibility is not assumed.

Sort N output samples. Percentile p is nearest rank: index ceil(pN/100)−1 for p=5,50,95. Also return sample mean, observed sample min/max and mathematical support bounds obtained by summing each signed coefficient's min/max contribution. Samples themselves are not retained; bounded configuration and outputs are retained. Percentiles describe the **supplied model**, not measured real-world confidence; no sampling-error interval is claimed.

Support is computed before sampling: choose each variable's attainable endpoints (a singleton at a Bernoulli probability boundary), multiply each by its coefficient, take min/max after multiplication, then add bounds across independent variables. A negative coefficient reverses endpoints; zero contributes [0,0]. Uniform/Triangular use their supplied distribution endpoints as support bounds (including the closure for continuous distributions). Mathematical support is not the observed finite-sample range or p05/p50/p95. A positive but tiny probability may permit an outcome that none of the simulated draws observe.

Independent support examples: Bernoulli(low=−3, high=7) with coefficient −2 gives [6,6] at p=0, [−14,−14] at p=1 and [−14,6] for 0<p<1; coefficient 0 always gives [0,0]. A mixed sum with contributions 6 + 30 + [−5,4] + [2,6] + [−2,1] + 0 has support **[31,47]**. These are attainable distribution bounds, not sampling confidence intervals. New regressions also compare sample statistics with genuine captured 1.0 outputs to detect accidental sampling changes.

Worked example: user-labelled USD, 12 months, one Uniform(0,100) variable with coefficient 1, 1,000 samples and seed **42**. Support is **0 to 100**; p05/p50/p95 are sampled values within it, reproduced exactly by that saved configuration/runtime. A constant Uniform(12.3456789,12.3456789) yields all percentiles/mean **12.345679** after six-place rounding, independently of seed. Coefficient −1 with Uniform(0,100) has support **−100 to 0**. The deterministic sample percentiles for the 42 example are recorded in test evidence, rather than asserted to be exact theoretical 5/50/95 quantiles.

Sensitivity is the additive coefficient: shifting one variable by one unit shifts Y by that coefficient. Explicitly changing distribution parameters, dependence assumptions, sample count or seed changes the scenario. Independence/model choice is often more important than apparent numerical precision; the engine cannot validate it or upgrade synthetic evidence.
