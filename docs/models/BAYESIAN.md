# Explicit Bayesian updates — bayesian-1.0

Both supported models require probability units, a stated event/time horizon, explicit applicability/assumption statement and acknowledgement. The result is conditional on supplied model/inputs, not measured confidence in a real-world claim. No default prior, likelihood, fabricated observation, credible interval or model selection is inferred.

## Binary hypothesis and one observed event

Required: exhaustive H/not-H, prior p=P(H), t=P(E|H), f=P(E|not H), all in [0,1]. The user states that event E was observed. Formula: P(E)=pt+(1−p)f; posterior P(H|E)=pt/P(E). An impossible event (zero denominator), missing inputs, out-of-range values or unrelated beta-count fields are declined. Endpoint priors 0/1 are accepted only when the observed event has nonzero modeled probability. The engine cannot assess whether likelihoods or the hypothesis/event definitions are justified.

Worked example: p=0.2, t=0.8, f=0.1. P(E)=0.16+0.08=0.24; posterior=0.16/0.24=**0.666667** after six-place rounding. This number is not a confidence label generated from evidence strength. An explicit higher prior of 0.3 gives a higher posterior with likelihoods fixed. Sensitivity reports d posterior/d prior=tf/[pt+(1−p)f]^2. When meaningful, the alternative posterior if E were absent is shown as a **conditional counterfactual**, not a second observed event.

## Beta prior and Bernoulli counts

Required: explicit positive alpha and beta, integer trials n and successes s with 0≤s≤n≤1,000,000. Assumptions: Bernoulli trials conditionally independent given a fixed unknown probability, with a beta prior; they are exchangeable after integrating over that prior. Formula: posterior alpha'=alpha+s; beta'=beta+n−s; posterior mean and next-trial predictive success probability=alpha'/(alpha'+beta'). Negative/zero prior parameters, successes exceeding trials, omitted counts or mixed binary-likelihood fields are declined. Zero trials are allowed and preserve the prior mean.

Worked example: alpha=2, beta=2, successes=3, trials=4. Posterior is Beta(5,3); mean=**0.625000**. With n=s=0, mean remains **0.500000**. Sensitivity shows means after one further success or failure, explicitly hypothetical. Biased sampling, dependence, changing event definitions or an evolving probability invalidate the stated model. No posterior percentile/credible interval is computed in Sprint 2; do not interpret the mean as an uncertainty interval.

Both models use the common Decimal/rounding/reproducibility contract. Input/observation snapshots remain immutable and every rerun is a new result. Bayesian output never changes evidence lifecycle or authority.
