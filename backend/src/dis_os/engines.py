"""Pure, bounded Decimal engines. No IO, identity, inferred inputs or global RNG."""

import decimal
import hashlib
import json
import platform
from decimal import ROUND_HALF_EVEN, Context, Decimal, localcontext
from random import Random
from typing import Literal

from dis_os.quant_contracts import (
    BayesianSpec,
    DecisionNode,
    EngineOutput,
    EngineSpec,
    Metric,
    MonteCarloSpec,
    Reproducibility,
    TreeSpec,
    WeightedSpec,
)

ARITHMETIC = "Decimal precision 40; final scale 6 HALF_EVEN; currency display scale 2"
BASE_WARNINGS = (
    "Illustrative calculation conditional on explicit user assumptions; not a real-world fact.",
    "Displayed precision is numerical rounding, not measurement accuracy or confidence.",
)


def metric(name: str, value: Decimal, unit: str) -> Metric:
    rounded = value.quantize(Decimal("0.000001"))
    if not rounded:
        rounded = abs(rounded)
    shown = value.quantize(Decimal("0.01")) if unit.startswith("currency") else rounded
    if not shown:
        shown = abs(shown)
    return Metric(name=name, value=f"{rounded:f}", display=f"{shown:f}", unit=unit)


def weighted(spec: WeightedSpec) -> EngineOutput:
    total = sum(Decimal(c.weight) for c in spec.criteria)
    weights = tuple(Decimal(c.weight) / total for c in spec.criteria)
    scores = tuple(
        sum((w * Decimal(s) for w, s in zip(weights, option.scores, strict=True)), Decimal(0))
        for option in spec.options
    )
    ranking = sorted(range(len(scores)), key=lambda i: -scores[i])
    details = [
        metric(f"Normalized weight: {c.name}", w, "weight")
        for c, w in zip(spec.criteria, weights, strict=True)
    ]
    for option in spec.options:
        details.extend(
            metric(f"{option.name} / {c.name} contribution", w * Decimal(s), "score")
            for c, w, s in zip(spec.criteria, weights, option.scores, strict=True)
        )
        details.extend(
            (
                metric(
                    f"{option.name} criterion score minimum",
                    min(map(Decimal, option.scores)),
                    "score",
                ),
                metric(
                    f"{option.name} criterion score maximum",
                    max(map(Decimal, option.scores)),
                    "score",
                ),
            )
        )
    warnings: tuple[str, ...] = BASE_WARNINGS + (
        "Weighted scores express preferences, not probabilities or measured confidence.",
        "Ranking uses unrounded totals; rounded displays can tie.",
    )
    if spec.normalize_weights:
        warnings += (f"Explicit normalization applied: each supplied weight divided by {total}.",)
    return EngineOutput(
        metrics=tuple(metric(spec.options[i].name, scores[i], "score") for i in ranking),
        details=tuple(details),
        sensitivity=tuple(
            f"{c.name}: one rating point changes its option total by {w:.6f} points;"
            " other inputs fixed."
            for c, w in zip(spec.criteria, weights, strict=True)
        ),
        warnings=warnings,
        what_would_change=(
            f"Top-two gap: {scores[ranking[0]] - scores[ranking[1]]:.6f}."
            " Different explicit ratings/weights can change the ordering.",
            "Use comparable benefit-oriented 0–100 scores;"
            " costs need an explicit user-defined rating transformation.",
        ),
    )


def decision_tree(spec: TreeSpec) -> EngineOutput:
    details: list[Metric] = []
    leaves: list[Decimal] = []
    sensitivity: list[str] = []
    unit = f"currency {spec.context.currency}"

    def evaluate(node: DecisionNode, path: str) -> Decimal:
        if node.kind == "terminal":
            assert node.payoff is not None
            value = Decimal(node.payoff.value)
            leaves.append(value)
        else:
            values = tuple(evaluate(b.node, f"{path} / {b.label}") for b in node.branches)
            if node.kind == "decision":
                best = max(range(len(values)), key=lambda i: values[i])
                value = values[best]
                sensitivity.append(
                    f"{path}: risk-neutral choice {node.branches[best].label}; alternative EMVs: "
                    + ", ".join(
                        f"{b.label}={v:.6f}" for b, v in zip(node.branches, values, strict=True)
                    )
                )
            else:
                value = sum(
                    (
                        Decimal(b.probability or "0") * v
                        for b, v in zip(node.branches, values, strict=True)
                    ),
                    Decimal(0),
                )
                spread = max(values) - min(values)
                sensitivity.append(
                    f"{path}: shifting 0.01 probability from lowest to highest child changes EMV"
                    f" by {spread * Decimal('0.01'):.6f}, if feasible."
                    " Counterfactual only, not a probability estimate."
                )
        details.append(metric(path, value, unit))
        return value

    value = evaluate(spec.root, spec.root.name)
    return EngineOutput(
        metrics=(
            metric("Expected monetary value", value, unit),
            metric("All specified terminal payoffs: minimum", min(leaves), unit),
            metric("All specified terminal payoffs: maximum", max(leaves), unit),
        ),
        details=tuple(details),
        sensitivity=tuple(sensitivity),
        warnings=BASE_WARNINGS
        + (
            "EMV is risk-neutral; it does not describe risk tolerance or a guaranteed payoff.",
            "Terminal bounds include unchosen/zero-probability leaves."
            " No discounting, FX or automatic normalization.",
        ),
        what_would_change=(
            "Different explicit probabilities/payoffs or branches can change the preferred policy.",
            "Currency/time horizon must match at every leaf. Supply comparable net payoffs.",
        ),
    )


def monte_carlo(spec: MonteCarloSpec) -> EngineOutput:
    rng = Random(spec.seed)
    values: list[Decimal] = []
    low_bound = Decimal(0)
    high_bound = Decimal(0)
    sensitivity: list[str] = []
    for variable in spec.variables:
        low, high, coefficient = (
            Decimal(variable.low.value),
            Decimal(variable.high.value),
            Decimal(variable.coefficient),
        )
        if variable.distribution == "bernoulli":
            if Decimal(variable.probability or "0") == 0:
                high = low
            elif Decimal(variable.probability or "0") == 1:
                low = high
        low_bound += min(low * coefficient, high * coefficient)
        high_bound += max(low * coefficient, high * coefficient)
        sensitivity.append(
            f"{variable.name}: output changes by {coefficient} per unit change;"
            " independent additive model."
        )
    for _ in range(spec.samples):
        sample = Decimal(0)
        for variable in spec.variables:
            u = Decimal(rng.getrandbits(64)) / Decimal(2**64)
            low, high = Decimal(variable.low.value), Decimal(variable.high.value)
            if variable.distribution == "uniform":
                value = low + (high - low) * u
            elif variable.distribution == "bernoulli":
                value = high if u < Decimal(variable.probability or "0") else low
            else:
                assert variable.mode is not None
                mode = Decimal(variable.mode.value)
                split = (mode - low) / (high - low)
                value = (
                    low + (u * (high - low) * (mode - low)).sqrt()
                    if u < split
                    else high - ((1 - u) * (high - low) * (high - mode)).sqrt()
                )
            sample += Decimal(variable.coefficient) * value
        values.append(sample)
    values.sort()
    unit = f"{spec.context.unit} {spec.context.currency or ''}".strip()

    def percentile(p: int) -> Decimal:
        return values[max(0, (p * spec.samples + 99) // 100 - 1)]

    return EngineOutput(
        metrics=tuple(metric(f"p{p:02}", percentile(p), unit) for p in (5, 50, 95))
        + (
            metric("Sample mean", sum(values, Decimal(0)) / spec.samples, unit),
            metric("Model support minimum", low_bound, unit),
            metric("Model support maximum", high_bound, unit),
        ),
        details=(
            metric("Sample minimum", values[0], unit),
            metric("Sample maximum", values[-1], unit),
        ),
        sensitivity=tuple(sensitivity),
        warnings=BASE_WARNINGS
        + (
            "Percentiles describe the supplied model, not measured real-world confidence.",
            "Variables are independent. Correlations, tails outside the supplied bounds"
            " and model uncertainty are not estimated.",
            "Percentiles vary with sample count/seed; no confidence interval is claimed.",
        ),
        what_would_change=(
            "Different explicit distribution parameters and coefficients change the modeled range.",
            "Rerun with an explicit seed/sample count to examine sampling variation."
            " Every run is a new retained result.",
        ),
    )


def bayesian(spec: BayesianSpec) -> EngineOutput:
    if spec.model == "binary_likelihood":
        assert (
            spec.prior is not None
            and spec.likelihood_if_true is not None
            and spec.likelihood_if_false is not None
        )
        p, t, f = (
            Decimal(spec.prior),
            Decimal(spec.likelihood_if_true),
            Decimal(spec.likelihood_if_false),
        )
        event = p * t + (1 - p) * f
        posterior = p * t / event
        absent = p * (1 - t) + (1 - p) * (1 - f)
        details = [
            metric("Prior probability", p, "probability"),
            metric("Modeled event probability", event, "probability"),
        ]
        if absent:
            details.append(
                metric("Posterior if the event were absent", p * (1 - t) / absent, "probability")
            )
        sensitivity = (f"Prior derivative: {(t * f) / (event * event):.6f}; likelihoods fixed.",)
        warning = (
            "Binary model assumes an exhaustive true/false hypothesis"
            " and the observed event with explicit likelihoods."
        )
    else:
        assert (
            spec.alpha is not None
            and spec.beta is not None
            and spec.trials is not None
            and spec.successes is not None
        )
        a, b = (
            Decimal(spec.alpha) + spec.successes,
            Decimal(spec.beta) + spec.trials - spec.successes,
        )
        posterior = a / (a + b)
        details = [
            metric("Posterior alpha", a, "count"),
            metric("Posterior beta", b, "count"),
            metric("Next-trial success probability under model", posterior, "probability"),
        ]
        sensitivity = (
            f"Next success: mean {(a + 1) / (a + b + 1):.6f};"
            f" next failure: mean {a / (a + b + 1):.6f}. Conditional scenarios only.",
        )
        warning = (
            "Beta-binomial assumes exchangeable independent Bernoulli trials,"
            " a fixed probability and explicit positive alpha/beta."
            " No credible interval is computed."
        )
    return EngineOutput(
        metrics=(metric("Posterior probability", posterior, "probability"),),
        details=tuple(details),
        sensitivity=sensitivity,
        warnings=BASE_WARNINGS
        + (
            warning,
            "The posterior is conditional on the supplied prior/model/data,"
            " not measured real-world confidence.",
        ),
        what_would_change=(
            "Change the explicit prior, likelihoods or counts to examine a different model.",
            "Biased samples, dependence or changed event definitions invalidate model assumptions.",
        ),
    )


def calculate(spec: EngineSpec) -> tuple[EngineOutput, Reproducibility]:
    with localcontext(Context(prec=40, rounding=ROUND_HALF_EVEN)):
        if isinstance(spec, WeightedSpec):
            output = weighted(spec)
        elif isinstance(spec, TreeSpec):
            output = decision_tree(spec)
        elif isinstance(spec, MonteCarloSpec):
            output = monte_carlo(spec)
        else:
            output = bayesian(spec)
    config = json.dumps(spec.model_dump(mode="json"), sort_keys=True, separators=(",", ":"))
    simulation = isinstance(spec, MonteCarloSpec)
    version: Literal["1.0", "1.1"] = "1.1" if simulation else "1.0"
    return output, Reproducibility(
        engine_version=version,
        formula_version=f"{spec.engine}-{version}",
        arithmetic=ARITHMETIC,
        runtime=f"CPython {platform.python_version()}",
        library="Python stdlib random + decimal" if simulation else "Python stdlib decimal",
        library_version=(
            f"Python {platform.python_version()}; decimal {decimal.__version__};"
            f" libmpdec {decimal.__libmpdec_version__}"
        ),
        random_generator="MT19937 / random.Random(integer seed) / getrandbits(64)"
        if simulation
        else None,
        sample_count=spec.samples if isinstance(spec, MonteCarloSpec) else None,
        seed=spec.seed if isinstance(spec, MonteCarloSpec) else None,
        percentile_method="nearest-rank ceil(p*N), p05/p50/p95" if simulation else None,
        configuration_sha256=hashlib.sha256(config.encode()).hexdigest(),
    )
