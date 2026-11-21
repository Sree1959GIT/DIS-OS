"""Stage 4A: immutable fictional commitments; no outcomes or roadmap contracts."""

from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import AwareDatetime, Field, StrictInt, model_validator

from dis_os.case_contracts import CaseConsent, Text
from dis_os.case_options import MAX_CASE_OPTIONS
from dis_os.contracts import (
    Authority,
    ContextDomain,
    ContextRecord,
    Contract,
    EvidenceReference,
    Lifecycle,
    SourceKind,
)
from dis_os.council_contracts import CouncilRun, CouncilSnapshot, ExecutionVerificationStatus
from dis_os.quant_contracts import DecimalText, Units


class AssumedValue(Contract):
    name: Text
    value: Text
    unit: Text
    label: Literal["explicit_user_assumption"] = "explicit_user_assumption"


class SavedMetric(Contract):
    calculation: EvidenceReference
    metric: Text
    value: DecimalText
    unit: Text
    applicability: Text


class MitigationCost(Contract):
    status: Literal["user_estimate", "not_estimable"] = "not_estimable"
    value: DecimalText | None = None
    context: Units | None = None
    explanation: Text
    label: Literal["explicit_user_assumption"] = "explicit_user_assumption"

    @model_validator(mode="after")
    def complete(self) -> Self:
        if self.status == "user_estimate":
            if self.value is None or self.context is None or self.context.unit != "currency":
                raise ValueError(
                    "An estimated cost requires an explicit currency amount and horizon"
                )
            if self.value.startswith("-"):
                raise ValueError(
                    "Mitigation cost must be nonnegative; benefits belong in an "
                    "explicit separate scenario"
                )
        elif self.value is not None or self.context is not None:
            raise ValueError("Not-estimable cost cannot contain a numeric placeholder")
        return self


class OptionAssessment(Contract):
    option: Text
    feasibility: Literal["feasible", "conditional", "infeasible", "unknown"]
    feasibility_reason: Text
    resources: Text
    dependencies: Text
    qualitative_risks: Text
    quantitative_risks: tuple[SavedMetric, ...] = Field(default=(), max_length=8)
    quantitative_limitations: Text
    mitigation: Text
    mitigation_cost: MitigationCost
    residual_risks: Text
    missing_information: Text
    label: Literal["structured_user_assessment_not_verified_fact"] = (
        "structured_user_assessment_not_verified_fact"
    )


class ComparisonData(Contract):
    objective: Text
    options: tuple[OptionAssessment, ...] = Field(min_length=2, max_length=MAX_CASE_OPTIONS)
    recommended_option: Text | None
    recommendation_reason: Text
    dissent: Text
    uncertainty: Text
    leading_indicators: tuple[Text, ...] = Field(min_length=1, max_length=12)
    review_at: AwareDatetime
    change_triggers: tuple[Text, ...] = Field(min_length=1, max_length=12)
    assumptions: tuple[AssumedValue, ...] = Field(min_length=1, max_length=20)
    acknowledged_illustrative: Literal[True]


class ComparisonCreate(Contract):
    expected_case_version: Annotated[StrictInt, Field(ge=1)]
    council_run_id: UUID
    previous_comparison: EvidenceReference | None = None
    data: ComparisonData
    reason: Text
    idempotency_key: UUID


class SelectionCreate(Contract):
    expected_case_version: Annotated[StrictInt, Field(ge=1)]
    expected_comparison_version: Literal[1]
    option: Text
    reason: Text
    idempotency_key: UUID


class ForecastData(Contract):
    option: Text
    status: Literal["estimable", "not_estimable"]
    forecast_kind: Literal["baseline_conditional_not_causal"] = "baseline_conditional_not_causal"
    metric: Text
    population: Text
    outcome_type: Literal["binary_event", "continuous_point"] | None = None
    resolution_rule: Text | None = None
    direction: Literal["increase", "decrease", "maintain"]
    context: Units
    target_start: AwareDatetime
    baseline: DecimalText | None = None
    baseline_as_of: AwareDatetime | None = None
    method: Literal["explicit_user_estimate", "saved_calculation", "not_estimable"]
    method_version: Text
    point: DecimalText | None = None
    calculation: SavedMetric | None = None
    assumptions: tuple[AssumedValue, ...] = Field(min_length=1, max_length=20)
    uncertainty: Text
    invalidation_conditions: Text
    review_at: AwareDatetime
    change_triggers: Text
    not_estimable_reason: Text | None = None
    evidence_plan: Text | None = None
    evidence_plan_owner: Text | None = None
    acknowledged_illustrative: Literal[True]

    @model_validator(mode="after")
    def complete(self) -> Self:
        if (self.outcome_type is None) != (self.resolution_rule is None):
            raise ValueError("Scoring requires an explicit outcome type and frozen resolution rule")
        if self.outcome_type == "binary_event" and self.context.unit != "probability":
            raise ValueError("Binary events require explicit probability units")
        if self.outcome_type == "continuous_point" and self.context.unit not in (
            "count",
            "currency",
        ):
            raise ValueError("Continuous outcomes require count or currency units")
        if self.status == "not_estimable":
            if (
                self.method != "not_estimable"
                or self.point is not None
                or self.calculation is not None
                or not all(
                    (self.not_estimable_reason, self.evidence_plan, self.evidence_plan_owner)
                )
            ):
                raise ValueError(
                    "Not estimable requires a reason, evidence plan and owner, without "
                    "a fabricated prediction"
                )
        else:
            if (
                self.method == "not_estimable"
                or self.point is None
                or self.baseline is None
                or self.baseline_as_of is None
            ):
                raise ValueError(
                    "An estimable forecast requires explicit point, baseline, baseline "
                    "date and method"
                )
            if (self.method == "saved_calculation") != (self.calculation is not None):
                raise ValueError(
                    "Saved-calculation forecasts require an exact metric; user "
                    "estimates do not impersonate calculations"
                )
            if any((self.not_estimable_reason, self.evidence_plan, self.evidence_plan_owner)):
                raise ValueError(
                    "Estimable forecast cannot contain a contradictory not-estimable plan"
                )
        return self


class ForecastCreate(Contract):
    expected_case_version: Annotated[StrictInt, Field(ge=1)]
    expected_selection_version: Literal[1]
    previous_forecast: EvidenceReference | None = None
    data: ForecastData
    reason: Text
    idempotency_key: UUID


class CommitmentLineage(Contract):
    case: EvidenceReference
    council_run: EvidenceReference
    evidence: tuple[EvidenceReference, ...]
    calculations: tuple[EvidenceReference, ...]
    quantitative_inputs: tuple[EvidenceReference, ...]
    user_assumptions: tuple[EvidenceReference, ...]


def assemble_lineage(run: CouncilRun) -> CommitmentLineage:
    """Documentation Steward copies exact references; no lookup or inferred values."""
    snapshot = run.team.snapshot
    return CommitmentLineage(
        case=EvidenceReference(record_id=snapshot.case.id, version=snapshot.case.version),
        council_run=EvidenceReference(record_id=run.id, version=run.version),
        evidence=tuple(
            EvidenceReference(record_id=e.excerpt.record.id, version=e.excerpt.record.version)
            for e in snapshot.evidence
        ),
        calculations=tuple(
            EvidenceReference(record_id=c.id, version=c.version) for c in snapshot.calculations
        ),
        quantitative_inputs=tuple(c.input_reference for c in snapshot.calculations),
        user_assumptions=tuple(
            EvidenceReference(record_id=c.id, version=c.version) for c in snapshot.user_assumptions
        ),
    )


class DecisionMemory(ContextRecord):
    projection_version: Literal["4a-1.0"] = "4a-1.0"
    domain: Literal[ContextDomain.DECISION_OUTCOME_HISTORY] = ContextDomain.DECISION_OUTCOME_HISTORY
    case_id: UUID
    version: Literal[1] = 1
    consent: CaseConsent
    lineage: CommitmentLineage
    reason: Text
    assembled_by: Literal["documentation_steward_deterministic_v1"] = (
        "documentation_steward_deterministic_v1"
    )
    factual_support_eligible: Literal[False] = False
    lifecycle: Literal[Lifecycle.DRAFT] = Lifecycle.DRAFT
    authority: Literal[Authority.UNVERIFIED] = Authority.UNVERIFIED
    evidence_strength: Literal["illustrative"] = "illustrative"
    approval: None = None

    @model_validator(mode="after")
    def demonstration_only(self) -> Self:
        if self.source.kind != SourceKind.SYNTHETIC or self.consent.basis != "synthetic_demo":
            raise ValueError(
                "Decision commitments remain synthetic, illustrative and non-authoritative"
            )
        return self


class ComparisonRecord(DecisionMemory):
    kind: Literal["comparison"] = "comparison"
    previous_comparison: EvidenceReference | None
    data: ComparisonData
    snapshot: CouncilSnapshot
    execution_verified_at: AwareDatetime
    council_status: Literal["completed", "partial"]
    coverage_limitations: tuple[str, ...]


class SelectionRecord(DecisionMemory):
    kind: Literal["selection"] = "selection"
    comparison: EvidenceReference
    option: Text
    differed_from_recommendation: bool
    previous_selection: EvidenceReference | None = None


class ForecastRecord(DecisionMemory):
    kind: Literal["forecast"] = "forecast"
    comparison: EvidenceReference
    selection: EvidenceReference
    data: ForecastData
    target_end: AwareDatetime
    issued_at: AwareDatetime
    selected_option: bool
    method_identity: Text
    previous_forecast: EvidenceReference | None = None


DecisionRecord = Annotated[
    ComparisonRecord | SelectionRecord | ForecastRecord, Field(discriminator="kind")
]


class CommitmentSummary(Contract):
    id: UUID
    version: Literal[1] = 1
    kind: Literal["comparison", "selection", "forecast"]
    created_at: AwareDatetime
    case_version: int


class CommitmentView(Contract):
    summary: CommitmentSummary
    record: DecisionRecord | None
    comparison: ComparisonRecord | None
    historical_execution: ExecutionVerificationStatus
    current_content_eligibility: Literal["eligible", "withheld", "not_assessed"]
    checked_at: AwareDatetime
    notice: str
