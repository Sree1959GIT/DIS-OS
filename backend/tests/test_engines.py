import json
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from decimal import Decimal, localcontext
from pathlib import Path
from typing import Any

import pytest
from pydantic import ValidationError

from dis_os.engines import calculate
from dis_os.quant_contracts import BayesianSpec, MonteCarloSpec, TreeSpec, WeightedSpec


def context(
    unit: str = "currency", currency: str | None = "USD", months: int = 12
) -> dict[str, Any]:
    return {"unit": unit, "currency": currency, "horizon_months": months}


def weighted_data() -> dict[str, Any]:
    return {
        "engine": "weighted",
        "context": context("score", None),
        "criteria": [{"name": "Value", "weight": "0.6"}, {"name": "Ease", "weight": "0.4"}],
        "options": [{"name": "A", "scores": ["80", "50"]}, {"name": "B", "scores": ["60", "90"]}],
        "normalize_weights": False,
    }


def tree_data() -> dict[str, Any]:
    def terminal(name: str, value: str) -> dict[str, Any]:
        return {"kind": "terminal", "name": name, "payoff": {"value": value, "context": context()}}

    return {
        "engine": "decision_tree",
        "context": context(),
        "root": {
            "kind": "decision",
            "name": "Choice",
            "branches": [
                {
                    "label": "Risky",
                    "node": {
                        "kind": "chance",
                        "name": "Outcome",
                        "branches": [
                            {
                                "label": "High",
                                "probability": "0.25",
                                "node": terminal("High payoff", "100"),
                            },
                            {
                                "label": "Low",
                                "probability": "0.75",
                                "node": terminal("Loss", "-20"),
                            },
                        ],
                    },
                },
                {"label": "Safe", "node": terminal("Safe payoff", "15")},
            ],
        },
    }


def simulation_data() -> dict[str, Any]:
    return {
        "engine": "monte_carlo",
        "context": context(),
        "model": "independent_sum",
        "samples": 1000,
        "seed": 42,
        "variables": [
            {
                "name": "Return",
                "distribution": "uniform",
                "low": {"value": "0", "context": context()},
                "high": {"value": "100", "context": context()},
                "coefficient": "1",
            }
        ],
    }


def bayes_data() -> dict[str, Any]:
    return {
        "engine": "bayesian",
        "context": context("probability", None),
        "model": "binary_likelihood",
        "prior": "0.2",
        "likelihood_if_true": "0.8",
        "likelihood_if_false": "0.1",
    }


def test_weighted_known_answers_normalization_and_monotonicity() -> None:
    payload = weighted_data()
    result, _ = calculate(WeightedSpec.model_validate(payload))
    assert [(m.name, m.value) for m in result.metrics] == [("B", "72.000000"), ("A", "68.000000")]
    payload["options"][0]["scores"][0] = "90"
    increased, _ = calculate(WeightedSpec.model_validate(payload))
    assert increased.metrics[0].name == "A" and increased.metrics[0].value == "74.000000"
    payload = weighted_data()
    payload["criteria"][0]["weight"] = payload["criteria"][1]["weight"] = "1"
    with pytest.raises(ValidationError, match="sum exactly"):
        WeightedSpec.model_validate(payload)
    payload["normalize_weights"] = True
    normalized, _ = calculate(WeightedSpec.model_validate(payload))
    assert normalized.metrics[0].value == "75.000000"
    assert any("normalization applied" in w for w in normalized.warnings)


@pytest.mark.parametrize(
    "value",
    [
        "NaN",
        "Infinity",
        "-Infinity",
        "1e3",
        "1000000000001",
        "0.1234567890123",
        "",
        None,
        float("nan"),
    ],
)
def test_rejects_nonfinite_extreme_missing_and_unstated_numeric_precision(value: object) -> None:
    payload = weighted_data()
    payload["options"][0]["scores"][0] = value
    with pytest.raises(ValidationError):
        WeightedSpec.model_validate(payload)


@pytest.mark.parametrize(
    "weights,scores",
    [
        (["0", "0"], ["0", "0"]),
        (["-0.1", "1"], ["0", "1"]),
        (["0.6", "0.4"], ["-1", "2"]),
        (["0.6", "0.4"], ["101", "2"]),
    ],
)
def test_weight_score_boundaries(weights: list[str], scores: list[str]) -> None:
    payload = weighted_data()
    for item, value in zip(payload["criteria"], weights, strict=True):
        item["weight"] = value
    payload["options"][0]["scores"] = scores
    with pytest.raises(ValidationError):
        WeightedSpec.model_validate(payload)


def test_zero_weight_and_half_even_rounding() -> None:
    payload = weighted_data()
    payload["criteria"][0]["weight"], payload["criteria"][1]["weight"] = "1", "0"
    payload["options"][0]["scores"] = ["1.2345665", "100"]
    payload["options"][1]["scores"] = ["1.2345675", "0"]
    result, _ = calculate(WeightedSpec.model_validate(payload))
    assert [m.value for m in result.metrics] == ["1.234568", "1.234566"]


def test_decision_tree_known_emv_policy_negative_payoffs_and_money_rounding() -> None:
    payload = tree_data()
    result, _ = calculate(TreeSpec.model_validate(payload))
    assert result.metrics[0].value == "15.000000"
    assert next(m.value for m in result.details if m.name == "Choice / Risky") == "10.000000"
    assert [m.value for m in result.metrics[1:]] == ["-20.000000", "100.000000"]
    assert any("Safe" in item for item in result.sensitivity)
    payload["root"] = {
        "kind": "terminal",
        "name": "Tie rounding",
        "payoff": {"value": "-0.005", "context": context()},
    }
    result, _ = calculate(TreeSpec.model_validate(payload))
    assert result.metrics[0].display == "0.00" and result.metrics[0].value == "-0.005000"


@pytest.mark.parametrize(
    "mismatch", [context(currency="EUR"), context(months=24), context("count", None)]
)
def test_currency_horizon_and_dimensional_mismatch_declined_without_conversion(
    mismatch: dict[str, Any],
) -> None:
    payload = tree_data()
    payload["root"]["branches"][1]["node"]["payoff"]["context"] = mismatch
    with pytest.raises(ValidationError, match="currency/time horizon"):
        TreeSpec.model_validate(payload)


def test_tree_probability_missing_overflow_depth_and_sensitivity() -> None:
    payload = tree_data()
    chance = payload["root"]["branches"][0]["node"]
    chance["branches"][0]["probability"] = "0.5"
    with pytest.raises(ValidationError, match="sum exactly"):
        TreeSpec.model_validate(payload)
    del chance["branches"][0]["probability"]
    with pytest.raises(ValidationError, match="Explicit"):
        TreeSpec.model_validate(payload)
    original, _ = calculate(TreeSpec.model_validate(tree_data()))
    payload = tree_data()
    payload["root"]["branches"][0]["node"]["branches"][0]["node"]["payoff"]["value"] = "200"
    higher, _ = calculate(TreeSpec.model_validate(payload))
    assert Decimal(higher.metrics[0].value) >= Decimal(original.metrics[0].value)
    node = payload["root"]
    for i in range(8):
        node = {
            "kind": "decision",
            "name": f"Depth {i}",
            "branches": [
                {"label": "First", "node": node},
                {"label": "Second", "node": deepcopy(payload["root"]["branches"][1]["node"])},
            ],
        }
    payload["root"] = node
    with pytest.raises(ValidationError, match="depth 8"):
        TreeSpec.model_validate(payload)


def test_monte_carlo_seeded_reproducibility_and_percentile_support() -> None:
    payload = simulation_data()
    first, metadata = calculate(MonteCarloSpec.model_validate(payload))
    again, second_metadata = calculate(MonteCarloSpec.model_validate(payload))
    assert first == again and metadata == second_metadata
    assert (
        metadata.seed == 42
        and metadata.sample_count == 1000
        and "MT19937" in (metadata.random_generator or "")
    )
    assert metadata.percentile_method == "nearest-rank ceil(p*N), p05/p50/p95"
    a, b, c = (Decimal(m.value) for m in first.metrics[:3])
    assert 0 <= a <= b <= c <= 100
    assert [m.value for m in first.metrics[:4]] == [
        "5.452602",
        "48.754994",
        "94.418782",
        "49.930168",
    ]
    payload["seed"] = 43
    changed, _ = calculate(MonteCarloSpec.model_validate(payload))
    assert changed.metrics != first.metrics
    payload["variables"][0]["low"]["value"] = payload["variables"][0]["high"]["value"] = (
        "12.3456789"
    )
    constant, _ = calculate(MonteCarloSpec.model_validate(payload))
    assert all(m.value == "12.345679" for m in constant.metrics[:4])


@pytest.mark.parametrize(
    "samples,seed", [(99, 42), (20001, 42), (100, -1), (100, 4294967296), (True, 42), (100, True)]
)
def test_simulation_resource_and_seed_bounds(samples: object, seed: object) -> None:
    with pytest.raises(ValidationError):
        MonteCarloSpec.model_validate(simulation_data() | {"samples": samples, "seed": seed})


def test_distribution_validation_negative_coefficients_and_draw_limit() -> None:
    payload = simulation_data()
    payload["variables"][0]["coefficient"] = "-1"
    result, _ = calculate(MonteCarloSpec.model_validate(payload))
    assert result.metrics[4].value == "-100.000000" and result.metrics[5].value == "0.000000"
    payload["variables"][0]["distribution"] = "triangular"
    with pytest.raises(ValidationError, match="mode"):
        MonteCarloSpec.model_validate(payload)
    payload["variables"][0]["mode"] = {"value": "50", "context": context()}
    triangular, _ = calculate(MonteCarloSpec.model_validate(payload))
    assert Decimal(triangular.metrics[0].value) < 0
    payload["variables"] = [dict(payload["variables"][0], name=f"Variable {i}") for i in range(6)]
    payload["samples"] = 20000
    with pytest.raises(ValidationError, match="100000"):
        MonteCarloSpec.model_validate(payload)
    payload = simulation_data()
    payload["variables"][0].update(distribution="bernoulli", probability="0")
    result, _ = calculate(MonteCarloSpec.model_validate(payload))
    assert result.metrics[0].value == "0.000000"


@pytest.mark.parametrize(
    "probability,coefficient,expected",
    [
        ("0", "1", ("-3.000000", "-3.000000")),
        ("1", "1", ("7.000000", "7.000000")),
        ("0.25", "1", ("-3.000000", "7.000000")),
        ("0.000000000001", "1", ("-3.000000", "7.000000")),
        ("0.999999999999", "1", ("-3.000000", "7.000000")),
        ("0", "-2", ("6.000000", "6.000000")),
        ("1", "-2", ("-14.000000", "-14.000000")),
        ("0.25", "-2", ("-14.000000", "6.000000")),
        ("0", "0", ("0.000000", "0.000000")),
        ("1", "0", ("0.000000", "0.000000")),
        ("0.25", "0", ("0.000000", "0.000000")),
    ],
)
def test_bernoulli_attainable_support_known_answers(
    probability: str, coefficient: str, expected: tuple[str, str]
) -> None:
    # Independently: choose {-3}, {7} or {-3,7}, multiply by the signed
    # coefficient, then take min/max. No engine output is used as the oracle.
    payload = simulation_data()
    payload["variables"][0].update(
        distribution="bernoulli",
        probability=probability,
        coefficient=coefficient,
        low={"value": "-3", "context": context()},
        high={"value": "7", "context": context()},
    )
    output, metadata = calculate(MonteCarloSpec.model_validate(payload))
    assert tuple(m.value for m in output.metrics[4:]) == expected
    assert metadata.engine_version == "1.1" and metadata.formula_version == "monte_carlo-1.1"
    assert all(
        Decimal(expected[0]) <= Decimal(m.value) <= Decimal(expected[1])
        for m in output.metrics[:4] + output.details
    )


def test_mixed_independent_support_signed_and_zero_coefficients() -> None:
    payload = simulation_data()

    def variable(
        name: str, distribution: str, low: str, high: str, coefficient: str, **parameters: Any
    ) -> dict[str, Any]:
        return {
            "name": name,
            "distribution": distribution,
            "low": {"value": low, "context": context()},
            "high": {"value": high, "context": context()},
            "coefficient": coefficient,
            **parameters,
        }

    payload["variables"] = [
        variable("Certain low", "bernoulli", "-3", "7", "-2", probability="0"),
        variable("Certain high", "bernoulli", "2", "10", "3", probability="1"),
        variable("Either", "bernoulli", "-4", "5", "-1", probability="0.25"),
        variable("Uniform", "uniform", "1", "3", "2"),
        variable(
            "Triangular", "triangular", "-2", "4", "-0.5", mode={"value": "0", "context": context()}
        ),
        variable(
            "Zero contribution",
            "bernoulli",
            "-1000000000000",
            "1000000000000",
            "0",
            probability="0.5",
        ),
    ]
    output, _ = calculate(MonteCarloSpec.model_validate(payload))
    # Independent contributions: 6 + 30 + [-5,4] + [2,6] + [-2,1] + 0.
    assert [m.value for m in output.metrics[4:]] == ["31.000000", "47.000000"]
    assert Decimal(output.details[0].value) > 31 and Decimal(output.details[1].value) < 47


def test_sampling_unchanged_from_captured_formula_1_0() -> None:
    fixture = json.loads((Path(__file__).parent / "fixtures/monte-carlo-1.0.json").read_text())
    for old in fixture["cases"]:
        output, metadata = calculate(MonteCarloSpec.model_validate(old["specification"]))
        assert [m.model_dump(mode="json") for m in output.metrics[:4]] == old["output"]["metrics"][
            :4
        ]
        assert [m.model_dump(mode="json") for m in output.details] == old["output"]["details"]
        assert metadata.configuration_sha256 == old["reproducibility"]["configuration_sha256"]
        assert metadata.random_generator == old["reproducibility"]["random_generator"]


def test_attainable_support_is_not_the_observed_sample_range_or_percentiles() -> None:
    payload = simulation_data()
    payload["variables"][0].update(distribution="bernoulli", probability="0.000000000001")
    output, _ = calculate(MonteCarloSpec.model_validate(payload))
    # A positive probability permits100 even when this fixed sample misses it.
    assert [m.value for m in output.metrics[4:]] == ["0.000000", "100.000000"]
    assert all(m.value == "0.000000" for m in output.metrics[:4] + output.details)


def test_bayesian_models_known_answers_zero_trials_and_monotonicity() -> None:
    payload = bayes_data()
    result, _ = calculate(BayesianSpec.model_validate(payload))
    assert result.metrics[0].value == "0.666667"
    higher, _ = calculate(BayesianSpec.model_validate(payload | {"prior": "0.3"}))
    assert Decimal(higher.metrics[0].value) > Decimal(result.metrics[0].value)
    beta = {
        "engine": "bayesian",
        "context": context("probability", None),
        "model": "beta_binomial",
        "alpha": "2",
        "beta": "2",
        "successes": 3,
        "trials": 4,
    }
    posterior, _ = calculate(BayesianSpec.model_validate(beta))
    assert posterior.metrics[0].value == "0.625000"
    neutral, _ = calculate(BayesianSpec.model_validate(beta | {"successes": 0, "trials": 0}))
    assert neutral.metrics[0].value == "0.500000"


@pytest.mark.parametrize(
    "change",
    [
        {"prior": None},
        {"prior": "-0.1"},
        {"prior": "1.1"},
        {"prior": "1", "likelihood_if_true": "0"},
        {"likelihood_if_true": "0", "likelihood_if_false": "0"},
        {"alpha": "2"},
    ],
)
def test_bayes_insufficient_inconsistent_or_impossible_inputs_declined(
    change: dict[str, Any],
) -> None:
    with pytest.raises(ValidationError):
        BayesianSpec.model_validate(bayes_data() | change)


@pytest.mark.parametrize(
    "change",
    [
        {"alpha": "0"},
        {"beta": "-1"},
        {"successes": -1},
        {"successes": 5},
        {"trials": 1000001},
        {"trials": True},
    ],
)
def test_beta_prior_and_count_bounds(change: dict[str, Any]) -> None:
    with pytest.raises(ValidationError):
        BayesianSpec.model_validate(
            {
                "engine": "bayesian",
                "context": context("probability", None),
                "model": "beta_binomial",
                "alpha": "2",
                "beta": "2",
                "successes": 3,
                "trials": 4,
            }
            | change
        )


def test_private_decimal_context_and_concurrent_seed_isolation() -> None:
    spec = MonteCarloSpec.model_validate(simulation_data() | {"seed": 0})
    expected = calculate(spec)
    with localcontext() as caller:
        caller.prec = 6
        assert calculate(spec) == expected
    with ThreadPoolExecutor(max_workers=4) as executor:
        assert all(result == expected for result in executor.map(calculate, [spec] * 8))


def test_simulation_translation_and_maximum_bounded_workload() -> None:
    payload = simulation_data()
    original, _ = calculate(MonteCarloSpec.model_validate(payload))
    payload["variables"][0]["low"]["value"] = "10"
    payload["variables"][0]["high"]["value"] = "110"
    shifted, _ = calculate(MonteCarloSpec.model_validate(payload))
    assert all(
        Decimal(after.value) - Decimal(before.value) == 10
        for before, after in zip(original.metrics, shifted.metrics, strict=True)
    )
    payload["samples"] = 20000
    payload["variables"] = [
        dict(
            payload["variables"][0],
            name=f"Constant {i}",
            low={"value": "7", "context": context()},
            high={"value": "7", "context": context()},
        )
        for i in range(5)
    ]
    result, metadata = calculate(MonteCarloSpec.model_validate(payload))
    assert metadata.sample_count == 20000
    assert all(metric.value == "35.000000" for metric in result.metrics)


def test_tree_breadth_limit_is_independent_of_depth() -> None:
    payload = tree_data()
    leaf = payload["root"]["branches"][1]["node"]
    child = {
        "kind": "decision",
        "name": "Eight leaves",
        "branches": [{"label": f"Leaf {i}", "node": deepcopy(leaf)} for i in range(8)],
    }
    payload["root"] = {
        "kind": "decision",
        "name": "73 nodes",
        "branches": [{"label": f"Child {i}", "node": deepcopy(child)} for i in range(8)],
    }
    with pytest.raises(ValidationError, match="63"):
        TreeSpec.model_validate(payload)
