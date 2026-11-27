"""Immutable case-scoped evaluation and demo-release contracts."""

from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, Field, StrictInt, model_validator

from dis_os.case_contracts import CaseConsent, DecisionCase, Text
from dis_os.contracts import (
    Authority,
    ContextDomain,
    ContextRecord,
    Contract,
    EvidenceReference,
    Lifecycle,
    RunLimits,
    SourceKind,
)
from dis_os.contracts import DemoConfigurationPin as DemoConfigurationPin
from dis_os.decision_contracts import ForecastRecord
from dis_os.evaluation_comparator import ComparatorContext
from dis_os.quant_contracts import DecimalText
from dis_os.review_contracts import OutcomeObservation, OutcomeReview

Ref = EvidenceReference
Count = Annotated[StrictInt, Field(ge=0, le=10000)]


class EvaluationMutation(Contract):
    expected_case_version: Annotated[StrictInt, Field(ge=1)]
    reason: Text
    idempotency_key: UUID


class DatasetCreate(EvaluationMutation):
    title: Text
    forecasts: tuple[Ref, ...] = Field(default=(), max_length=40)
    include_goldens: Literal[True] = True


class EvaluationEntry(Contract):
    forecast: ForecastRecord
    observations: tuple[OutcomeObservation, ...] = Field(max_length=300)


class DatasetData(Contract):
    kind: Literal["dataset"] = "dataset"
    case_snapshot: DecisionCase
    entries: tuple[EvaluationEntry, ...]
    golden_version: Literal["business-fixtures-1.0"] = "business-fixtures-1.0"
    evidence_class: Literal["fixture_simulator"] = "fixture_simulator"
    development_cases: tuple[str, ...] = ("development-constant-example",)
    held_out_cases: tuple[str, ...] = (
        "binary-known-answer",
        "continuous-known-answer",
        "zero-denominator",
        "malformed-number",
        "synthetic-provenance",
        "stale-evidence",
        "foreign-access",
        "routing",
        "abstention",
        "inert-injection",
        "eligible-policy-control",
        "routing-applicability",
        "deterministic-replay",
    )


class RubricCreate(EvaluationMutation):
    title: Text
    adequacy_statement: Text
    uncertainty_method: Literal["descriptive_only_no_sampling_inference"] = (
        "descriptive_only_no_sampling_inference"
    )
    timing_margin: DecimalText | None = None
    comprehension_margin: DecimalText | None = None
    minimum_fixture_cases: Annotated[StrictInt, Field(ge=1, le=10)] = 10


class RubricData(Contract):
    kind: Literal["rubric"] = "rubric"
    title: Text
    adequacy_statement: Text
    uncertainty_method: str
    timing_margin: DecimalText | None
    comprehension_margin: DecimalText | None
    minimum_fixture_cases: int
    version_name: Literal["manual-fixture-rubric-1.0"] = "manual-fixture-rubric-1.0"
    real_sample_adequacy: Literal["unverified"] = "unverified"


class SplitCreate(EvaluationMutation):
    dataset: Ref
    development_end: AwareDatetime
    final_start: AwareDatetime
    as_of: AwareDatetime
    embargo_hours: Annotated[StrictInt, Field(ge=0, le=8760)] = 0
    baseline: Literal["last_observed", "past_base_rate", "constant"] = "last_observed"
    constant: DecimalText | None = None

    @model_validator(mode="after")
    def ordered(self) -> SplitCreate:
        if not self.development_end < self.final_start <= self.as_of:
            raise ValueError("Require development end < final start <= as-of")
        if (self.baseline == "constant") != (self.constant is not None):
            raise ValueError("Only constant baseline requires an explicit constant")
        return self


class SplitData(Contract):
    kind: Literal["split"] = "split"
    dataset: Ref
    development_end: AwareDatetime
    final_start: AwareDatetime
    as_of: AwareDatetime
    embargo_hours: int
    baseline: str
    constant: str | None
    preprocessing: Literal["identity_no_imputation_no_tuning"] = "identity_no_imputation_no_tuning"
    final_period_policy: Literal["never_fit_on_validation_or_final"] = (
        "never_fit_on_validation_or_final"
    )


class ConfigurationCreate(EvaluationMutation):
    title: Text
    default_depth: Literal["quick", "standard", "deep"] = "standard"
    limits: RunLimits = RunLimits()
    prompt_version: Literal["simulated-notes-1.0"] = "simulated-notes-1.0"
    registry_version: Literal["1.1"] = "1.1"
    model_reference: Literal["deterministic-simulator-1.0"] = "deterministic-simulator-1.0"


class ConfigurationData(Contract):
    kind: Literal["configuration"] = "configuration"
    title: Text
    default_depth: Literal["quick", "standard", "deep"]
    limits: RunLimits = RunLimits()
    prompt_version: str
    registry_version: str
    model_reference: str
    engine_versions: tuple[str, ...] = (
        "weighted-1.0",
        "decision_tree-1.0",
        "monte_carlo-1.1",
        "bayesian-1.0",
        "outcome-scores-1.0",
    )
    contract_version: Literal["4c-1.0", "4c-1.1"] = "4c-1.1"
    mode: Literal["local_demo"] = "local_demo"


class ReportCreate(EvaluationMutation):
    dataset: Ref
    rubric: Ref
    split: Ref
    configuration: Ref


class GoldenResult(Contract):
    name: str
    expected: str
    actual: str
    state: Literal["passed", "failed"]


class BaselineOrigin(Contract):
    forecast: Ref
    cohort: Literal["development", "validation", "final"]
    cutoff: AwareDatetime
    training_observations: tuple[Ref, ...]
    training_forecasts: tuple[Ref, ...]
    purged: tuple[Ref, ...]
    point: str | None
    exclusion: str | None


class GateState(Contract):
    name: str
    state: Literal["passed", "failed", "blocked", "unverified"]
    reason: str


class EvaluationMetric(Contract):
    name: str
    value: str | None
    numerator: int
    denominator: int
    method: str
    evidence_class: Literal["fixture_simulator"] = "fixture_simulator"


class ReportData(Contract):
    kind: Literal["report"] = "report"
    dataset: Ref
    rubric: Ref
    split: Ref
    configuration: Ref
    goldens: tuple[GoldenResult, ...]
    forecast_scores: OutcomeReview
    baseline_scores: OutcomeReview
    validation_scores: OutcomeReview
    final_scores: OutcomeReview
    final_baseline_scores: OutcomeReview
    metrics: tuple[EvaluationMetric, ...]
    origins: tuple[BaselineOrigin, ...]
    gates: tuple[GateState, ...]
    runtime: str
    harness_version: Literal["evaluation-1.0", "evaluation-1.1"] = "evaluation-1.1"
    producing_versions: tuple[str, ...]
    evidence_class: Literal["fixture_simulator"] = "fixture_simulator"
    uncertainty_method: Literal["descriptive_only_no_sampling_inference"] = (
        "descriptive_only_no_sampling_inference"
    )
    demo_gate: Literal["passed", "failed"]
    default_path_gate: Literal["blocked"] = "blocked"


class PairCreate(EvaluationMutation):
    report: Ref
    seed: Annotated[StrictInt, Field(ge=0, le=4294967295)]
    token_budget: Annotated[StrictInt, Field(ge=128, le=4096)] = 512


class BlindResponse(Contract):
    id: UUID
    label: str
    text: str


class PairData(Contract):
    kind: Literal["pair"] = "pair"
    report: Ref
    seed: int
    assignment_nonce: str
    token_budget: int
    responses: tuple[BlindResponse, BlindResponse]
    # Private mapping is never returned by general read/history/scoring routes.
    arms: tuple[str, str]
    comparator_version: Literal[
        "nonrepresentative-fixture-pair-1.0", "nonrepresentative-fixture-pair-1.1"
    ] = "nonrepresentative-fixture-pair-1.1"
    case_snapshot: DecisionCase | None = None
    input_snapshot: ComparatorContext | None = None
    snapshot_hash: str
    information_cutoff: AwareDatetime
    provider_identity: Literal["fixture-no-live-provider"] = "fixture-no-live-provider"


class RatingCreate(EvaluationMutation):
    pair: Ref
    response_id: UUID
    material_claims: Count
    unsupported_claims: Count
    citations: Count
    valid_citations: Count
    claims_needing_citations: Count
    cited_claims: Count
    freshness_checks: Count
    fresh_citations: Count
    context_relevance: Annotated[StrictInt, Field(ge=0, le=5)]
    abstained: bool
    note: Text

    @model_validator(mode="after")
    def counts(self) -> RatingCreate:
        if (
            self.unsupported_claims > self.material_claims
            or self.valid_citations > self.citations
            or self.cited_claims > self.claims_needing_citations
            or self.fresh_citations > self.freshness_checks
        ):
            raise ValueError("Numerators must not exceed declared denominators")
        return self


class RatingData(Contract):
    kind: Literal["rating"] = "rating"
    pair: Ref
    response_id: UUID
    material_claims: int
    unsupported_claims: int
    citations: int
    valid_citations: int
    claims_needing_citations: int
    cited_claims: int
    freshness_checks: int
    fresh_citations: int
    context_relevance: int
    abstained: bool
    note: str
    assessor_id: UUID
    task_time_seconds: None = None
    human_comprehension: None = None


class UnblindCreate(EvaluationMutation):
    pair: Ref


class UnblindData(Contract):
    kind: Literal["unblind"] = "unblind"
    pair: Ref
    ratings: tuple[Ref, Ref]
    seed: int
    assignment_nonce: str
    mapping: tuple[str, str]
    response_ids: tuple[UUID, UUID]
    gates: tuple[GateState, ...]
    comparator_version: str
    metrics: tuple[EvaluationMetric, ...]


class ActivationCreate(EvaluationMutation):
    report: Ref
    configuration: Ref
    expected_active: UUID | None
    approved: Literal[True]
    target: Literal["demo", "real_default"] = "demo"
    rollback_to: Ref | None = None


class ActivationData(Contract):
    kind: Literal["activation"] = "activation"
    report: Ref
    configuration: Ref
    previous_activation: Ref | None
    rollback_to: Ref | None
    mode: Literal["local_demo"] = "local_demo"


Payload = Annotated[
    DatasetData
    | RubricData
    | SplitData
    | ConfigurationData
    | ReportData
    | PairData
    | RatingData
    | UnblindData
    | ActivationData,
    Field(discriminator="kind"),
]


class EvaluationRecord(ContextRecord):
    projection_version: Literal["4c-1.0"] = "4c-1.0"
    case_id: UUID
    case_version: int
    version: Literal[1] = 1
    domain: Literal[ContextDomain.DECISION_OUTCOME_HISTORY] = ContextDomain.DECISION_OUTCOME_HISTORY
    authority: Literal[Authority.UNVERIFIED] = Authority.UNVERIFIED
    lifecycle: Literal[Lifecycle.DRAFT] = Lifecycle.DRAFT
    evidence_strength: Literal["illustrative"] = "illustrative"
    factual_support_eligible: Literal[False] = False
    approval: None = None
    consent: CaseConsent
    reason: Text
    digest: str
    references: tuple[Ref, ...]
    data: Payload

    @model_validator(mode="after")
    def synthetic_only(self) -> EvaluationRecord:
        if self.source.kind != SourceKind.SYNTHETIC or self.consent.basis != "synthetic_demo":
            raise ValueError(
                "Evaluations and configuration release remain synthetic and non-authoritative"
            )
        return self


class EvaluationSummary(Contract):
    id: UUID
    version: Literal[1] = 1
    kind: str
    title: str
    created_at: AwareDatetime


class PairView(Contract):
    id: UUID
    report_id: UUID
    rubric: RubricData
    responses: tuple[BlindResponse, BlindResponse]
    scored_response_ids: tuple[UUID, ...]
    notice: str
    information_cutoff: AwareDatetime | None = None
    snapshot_hash: str | None = None
    case_version: int | None = None


class EvaluationView(Contract):
    summary: EvaluationSummary
    record: EvaluationRecord | None
    pair: PairView | None = None
    state: Literal["available", "withheld"]
    notice: str
    checked_at: AwareDatetime


class EvaluationWorkspace(Contract):
    records: tuple[EvaluationSummary, ...]
    forecasts: tuple[Ref, ...]
    active: Ref | None
    activation_cursor: Ref | None = None
    notice: str
    checked_at: AwareDatetime
