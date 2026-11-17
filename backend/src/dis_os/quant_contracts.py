"""Explicit numeric assumptions and immutable Sprint 2 lineage contracts."""

from decimal import Decimal
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import (
    AfterValidator,
    AwareDatetime,
    Field,
    StrictInt,
    StringConstraints,
    model_validator,
)

from dis_os.case_contracts import CaseConsent, DecisionCase, LinkedEvidenceView, Text
from dis_os.contracts import AccessClass, ContextDomain, ContextRecord, Contract, EvidenceReference


def bounded_decimal(value: str) -> str:
    if abs(Decimal(value)) > Decimal("1000000000000"):
        raise ValueError("Magnitude must not exceed 1 trillion")
    return value


DecimalText = Annotated[
    str,
    StringConstraints(pattern=r"^-?(?:0|[1-9][0-9]{0,12})(?:\.[0-9]{1,12})?$"),
    AfterValidator(bounded_decimal),
]


def probability(value: str) -> str:
    if not Decimal(0) <= Decimal(value) <= Decimal(1):
        raise ValueError("Probability must be between 0 and 1")
    return value


Probability = Annotated[DecimalText, AfterValidator(probability)]


class Units(Contract):
    unit: Literal["score", "currency", "count", "probability"]
    currency: Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")] | None = None
    horizon_months: Annotated[StrictInt, Field(ge=1, le=1200)]

    @model_validator(mode="after")
    def currency_consistent(self) -> Self:
        if (self.unit == "currency") != (self.currency is not None):
            raise ValueError(
                "Currency amounts require an explicit currency; other units cannot have one"
            )
        return self


class Measure(Contract):
    value: DecimalText
    context: Units


class Criterion(Contract):
    name: Text
    weight: Probability


class ScoredOption(Contract):
    name: Text
    scores: tuple[DecimalText, ...] = Field(min_length=1, max_length=20)


class WeightedSpec(Contract):
    engine: Literal["weighted"]
    context: Units
    criteria: tuple[Criterion, ...] = Field(min_length=1, max_length=20)
    options: tuple[ScoredOption, ...] = Field(min_length=2, max_length=20)
    normalize_weights: bool = False

    @model_validator(mode="after")
    def applicable(self) -> Self:
        total = sum(Decimal(c.weight) for c in self.criteria)
        if self.context.unit != "score" or total <= 0:
            raise ValueError("Weighted comparison requires score units and a positive weight sum")
        if not self.normalize_weights and total != 1:
            raise ValueError("Weights must sum exactly to 1, or explicitly enable normalization")
        if len({c.name for c in self.criteria}) != len(self.criteria) or len(
            {o.name for o in self.options}
        ) != len(self.options):
            raise ValueError("Criterion and option names must be unique")
        if any(
            len(o.scores) != len(self.criteria) or any(not 0 <= Decimal(s) <= 100 for s in o.scores)
            for o in self.options
        ):
            raise ValueError("Each option needs one 0–100 benefit-oriented score per criterion")
        return self


class TreeBranch(Contract):
    label: Text
    probability: Probability | None = None
    node: DecisionNode


class DecisionNode(Contract):
    kind: Literal["terminal", "chance", "decision"]
    name: Text
    payoff: Measure | None = None
    branches: tuple[TreeBranch, ...] = Field(default=(), max_length=8)


class TreeSpec(Contract):
    engine: Literal["decision_tree"]
    context: Units
    root: DecisionNode

    @model_validator(mode="after")
    def applicable(self) -> Self:
        count = 0

        def check(node: DecisionNode, depth: int) -> None:
            nonlocal count
            count += 1
            if count > 63 or depth > 8:
                raise ValueError("Trees are limited to 63 nodes and depth 8")
            if node.kind == "terminal":
                if node.payoff is None or node.branches or node.payoff.context != self.context:
                    raise ValueError(
                        "Terminal nodes need one payoff in the exact shared currency/time horizon"
                    )
            else:
                if node.payoff is not None or len(node.branches) < 2:
                    raise ValueError("Decision/chance nodes require 2–8 branches and no payoff")
                if len({b.label for b in node.branches}) != len(node.branches):
                    raise ValueError("Branch labels must be unique within a node")
                if node.kind == "chance":
                    if (
                        any(b.probability is None for b in node.branches)
                        or sum(Decimal(b.probability or "0") for b in node.branches) != 1
                    ):
                        raise ValueError(
                            "Explicit chance probabilities must sum exactly to 1;"
                            " no automatic normalization"
                        )
                elif any(b.probability is not None for b in node.branches):
                    raise ValueError("Decision branches must not supply chance probabilities")
                for branch in node.branches:
                    check(branch.node, depth + 1)

        if self.context.unit != "currency":
            raise ValueError("EMV requires an explicit currency and common time horizon")
        check(self.root, 1)
        return self


class RandomVariable(Contract):
    name: Text
    distribution: Literal["uniform", "triangular", "bernoulli"]
    low: Measure
    high: Measure
    mode: Measure | None = None
    probability: Probability | None = None
    coefficient: DecimalText


class MonteCarloSpec(Contract):
    engine: Literal["monte_carlo"]
    context: Units
    model: Literal["independent_sum"]
    variables: tuple[RandomVariable, ...] = Field(min_length=1, max_length=20)
    samples: Annotated[StrictInt, Field(ge=100, le=20000)]
    seed: Annotated[StrictInt, Field(ge=0, le=4294967295)]

    @model_validator(mode="after")
    def applicable(self) -> Self:
        if (
            self.context.unit not in ("currency", "count")
            or self.samples * len(self.variables) > 100000
        ):
            raise ValueError(
                "Simulation needs currency/count units and at most 100000 variable draws"
            )
        if len({v.name for v in self.variables}) != len(self.variables):
            raise ValueError("Variable names must be unique")
        for v in self.variables:
            if (
                v.low.context != self.context
                or v.high.context != self.context
                or (v.mode and v.mode.context != self.context)
            ):
                raise ValueError(
                    "All distributions need identical units, currency and time horizon;"
                    " no implicit conversion"
                )
            low, high = Decimal(v.low.value), Decimal(v.high.value)
            if low > high or abs(Decimal(v.coefficient)) > 1000000:
                raise ValueError(
                    "Low must not exceed high; coefficient magnitude must be at most 1 million"
                )
            if v.distribution == "triangular":
                if (
                    v.mode is None
                    or not low <= Decimal(v.mode.value) <= high
                    or low == high
                    or v.probability is not None
                ):
                    raise ValueError(
                        "Triangular needs low < high and an explicit mode in range; no probability"
                    )
            elif v.distribution == "bernoulli":
                if v.probability is None or v.mode is not None:
                    raise ValueError(
                        "Bernoulli needs explicit high-outcome probability and no mode"
                    )
            elif v.mode is not None or v.probability is not None:
                raise ValueError("Uniform accepts only low/high, not mode or probability")
        return self


class BayesianSpec(Contract):
    engine: Literal["bayesian"]
    context: Units
    model: Literal["binary_likelihood", "beta_binomial"]
    prior: Probability | None = None
    likelihood_if_true: Probability | None = None
    likelihood_if_false: Probability | None = None
    alpha: DecimalText | None = None
    beta: DecimalText | None = None
    successes: Annotated[StrictInt, Field(ge=0, le=1000000)] | None = None
    trials: Annotated[StrictInt, Field(ge=0, le=1000000)] | None = None

    @model_validator(mode="after")
    def applicable(self) -> Self:
        if self.context.unit != "probability":
            raise ValueError("Bayesian outputs require probability units")
        binary = (self.prior, self.likelihood_if_true, self.likelihood_if_false)
        beta = (self.alpha, self.beta, self.successes, self.trials)
        if self.model == "binary_likelihood":
            if any(v is None for v in binary) or any(v is not None for v in beta):
                raise ValueError("Binary update needs explicit prior and both likelihoods, only")
            p, t, f = (Decimal(v or "0") for v in binary)
            if p * t + (1 - p) * f == 0:
                raise ValueError("The observed event is impossible under these inputs")
        elif (
            any(v is not None for v in binary)
            or self.alpha is None
            or self.beta is None
            or self.successes is None
            or self.trials is None
            or Decimal(self.alpha) <= 0
            or Decimal(self.beta) <= 0
            or self.successes > self.trials
        ):
            raise ValueError(
                "Beta-binomial needs positive explicit alpha/beta and 0 <= successes <= trials"
            )
        return self


EngineSpec = Annotated[
    WeightedSpec | TreeSpec | MonteCarloSpec | BayesianSpec, Field(discriminator="engine")
]


class QuantInputData(Contract):
    title: Text
    assumption_statement: Text
    assumptions_acknowledged: Literal[True]
    specification: EngineSpec
    evidence: tuple[EvidenceReference, ...] = Field(default=(), max_length=20)
    access_class: AccessClass = AccessClass.INTERNAL


class QuantInputUpdate(QuantInputData):
    evidence: tuple[EvidenceReference, ...] = Field(max_length=20)
    expected_version: Annotated[StrictInt, Field(ge=1)]
    reason: Text


class QuantitativeInput(ContextRecord):
    domain: Literal[ContextDomain.QUANTITATIVE_LINEAGE] = ContextDomain.QUANTITATIVE_LINEAGE
    case_id: UUID
    record_type: Literal["quantitative_input"] = "quantitative_input"
    consent: CaseConsent
    data: QuantInputData
    case_snapshot: DecisionCase
    revised_at: AwareDatetime


class CalculationRun(Contract):
    input: EvidenceReference
    reason: Text


class Metric(Contract):
    name: str
    value: str
    display: str
    unit: str


class EngineOutput(Contract):
    metrics: tuple[Metric, ...]
    details: tuple[Metric, ...]
    sensitivity: tuple[str, ...]
    warnings: tuple[str, ...]
    what_would_change: tuple[str, ...]


class Reproducibility(Contract):
    engine_version: Literal["1.0", "1.1"] = "1.0"
    formula_version: str
    schema_version: Literal["2.0"] = "2.0"
    arithmetic: str
    runtime: str
    random_generator: str | None
    library: str
    library_version: str
    sample_count: int | None
    seed: int | None
    percentile_method: str | None
    configuration_sha256: str


class CalculationResult(Contract):
    schema_version: Literal["2.0"] = "2.0"
    id: UUID
    tenant_id: UUID
    workspace_id: UUID
    case_id: UUID
    created_at: AwareDatetime
    actor_id: UUID
    version: Literal[1] = 1
    domain: Literal["quantitative_lineage"] = "quantitative_lineage"
    illustrative: Literal[True] = True
    factual_support_eligible: Literal[False] = False
    input_reference: EvidenceReference
    case_reference: EvidenceReference
    input_snapshot: QuantitativeInput
    evidence_snapshots: tuple[LinkedEvidenceView, ...]
    reproducibility: Reproducibility
    output: EngineOutput
    audit_event_id: UUID


class CalculationSummary(Contract):
    id: UUID
    title: str
    engine: str
    created_at: AwareDatetime
    input_reference: EvidenceReference
    metrics: tuple[Metric, ...]
    illustrative: Literal[True] = True
