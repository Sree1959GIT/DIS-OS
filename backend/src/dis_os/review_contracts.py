"""Stage4B contracts: explicit, non-authoritative roadmaps and outcome reviews."""

from decimal import Decimal
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import AwareDatetime, Field, StrictInt, StringConstraints, model_validator

from dis_os.case_contracts import CaseConsent, Text
from dis_os.contracts import (
    Authority,
    ContextDomain,
    ContextRecord,
    Contract,
    EvidenceReference,
    Lifecycle,
    SourceKind,
)
from dis_os.decision_contracts import (
    CommitmentLineage,
    CommitmentSummary,
    CommitmentView,
    MitigationCost,
    SelectionRecord,
)
from dis_os.quant_contracts import DecimalText, Units

Positive = Annotated[StrictInt, Field(ge=1)]


class PlanResource(Contract):
    name: Text
    quantity: DecimalText | None = None
    unit: Literal["hours", "people", "items", "currency"]
    currency: Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")] | None = None
    horizon_months: Annotated[StrictInt, Field(ge=1, le=1200)]

    @model_validator(mode="after")
    def dimensions(self) -> Self:
        if (self.unit == "currency") != (self.currency is not None):
            raise ValueError("Only currency resources require a three-letter currency")
        if self.quantity is not None and Decimal(self.quantity) < 0:
            raise ValueError("Resource quantities must be nonnegative")
        return self


class Acceptance(Contract):
    metric: Text | None = None
    method: Text | None = None
    comparator: Literal["at_least", "at_most", "exactly"] = "at_least"
    threshold: DecimalText | None = None
    unit: Text | None = None


class PlanRisk(Contract):
    feasibility: Literal["feasible", "conditional", "infeasible", "unknown"] = "unknown"
    feasibility_reason: Text | None = None
    resources: Text | None = None
    dependencies: Text | None = None
    qualitative_risks: Text | None = None
    mitigation: Text | None = None
    mitigation_cost: MitigationCost | None = None
    residual_risks: Text | None = None
    timing: Text | None = None
    uncertainty: Text | None = None
    added_risks: Text | None = None
    removed_risks: Text | None = None
    label: Literal["explicit_user_risk_assessment_not_verified_fact"] = (
        "explicit_user_risk_assessment_not_verified_fact"
    )


class Milestone(Contract):
    key: Text
    owner: Text | None = None
    deliverable: Text | None = None
    acceptance: Acceptance = Field(default_factory=Acceptance)
    feasibility: Literal["feasible", "conditional", "infeasible", "unknown"] = "unknown"
    feasibility_reason: Text | None = None
    relevance: Text | None = None
    start_at: AwareDatetime | None = None
    deadline: AwareDatetime | None = None
    timezone: (
        Annotated[str, StringConstraints(pattern=r"^UTC(?:[+-](?:0\d|1[0-3]):[0-5]\d|[+-]14:00)?$")]
        | None
    ) = None
    dependencies: tuple[Text, ...] = Field(default=(), max_length=20)
    resources: tuple[PlanResource, ...] = Field(default=(), max_length=12)
    stage_risks: Text | None = None
    mitigation: Text | None = None
    mitigation_cost: MitigationCost | None = None
    residual_risks: Text | None = None
    warning_indicators: Text | None = None
    proceed_when: Text | None = None
    hold_when: Text | None = None
    revise_when: Text | None = None
    stop_when: Text | None = None


class RoadmapData(Contract):
    title: Text
    resources: tuple[PlanResource, ...] = Field(default=(), max_length=12)
    risk: PlanRisk = Field(default_factory=PlanRisk)
    milestones: tuple[Milestone, ...] = Field(default=(), max_length=20)
    review_at: AwareDatetime
    acknowledged_illustrative: Literal[True]

    @model_validator(mode="after")
    def graph_and_dimensions(self) -> Self:
        keys = [m.key for m in self.milestones]
        if len(set(keys)) != len(keys):
            raise ValueError("Milestone identifiers must be unique")
        resources = {r.name: r for r in self.resources}
        if len(resources) != len(self.resources):
            raise ValueError("Resource names must be unique")
        by_key = {m.key: m for m in self.milestones}
        for m in self.milestones:
            if len(set(m.dependencies)) != len(m.dependencies):
                raise ValueError("Do not repeat a milestone dependency")
            if any(d not in by_key or d == m.key for d in m.dependencies):
                raise ValueError("Dependencies must name other milestones in this exact plan")
            if m.start_at and m.deadline and m.start_at > m.deadline:
                raise ValueError("Milestone start cannot follow its deadline")
            for dependency in m.dependencies:
                end = by_key[dependency].deadline
                if end and m.start_at and end > m.start_at:
                    raise ValueError("A dependency deadline must not follow the dependent start")
            if len({r.name for r in m.resources}) != len(m.resources):
                raise ValueError("Do not repeat a milestone resource")
            for r in m.resources:
                available = resources.get(r.name)
                if available is None or (r.unit, r.currency, r.horizon_months) != (
                    available.unit,
                    available.currency,
                    available.horizon_months,
                ):
                    raise ValueError(
                        "Milestone resource must match a named plan resource's unit, "
                        "currency and horizon"
                    )
        visited: set[str] = set()
        active: set[str] = set()

        def visit(key: str) -> None:
            if key in active:
                raise ValueError("Milestone dependencies contain a cycle")
            if key in visited:
                return
            active.add(key)
            for dependency in by_key[key].dependencies:
                visit(dependency)
            active.remove(key)
            visited.add(key)

        for key in keys:
            visit(key)
        return self


class ReviewMutation(Contract):
    expected_revision: UUID
    expected_case_version: Positive
    reason: Text
    idempotency_key: UUID


class RoadmapCreate(ReviewMutation):
    selection: EvidenceReference
    previous_plan: EvidenceReference | None = None
    data: RoadmapData


class RoadmapActionCreate(ReviewMutation):
    action: Literal["confirm", "approve", "reconsider"]
    risk_hash: Text
    acknowledged_risks: bool = False
    confirmed_option: Text | None = None
    confirmation: EvidenceReference | None = None


class CheckinData(Contract):
    milestone: Text
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    decision: Literal["proceed", "hold", "revise", "stop"]
    measurement: DecimalText | None = None
    measurement_unit: Text | None = None
    event_time: AwareDatetime
    available_at: AwareDatetime
    note: Text
    warnings: Text
    deviations: Text
    corrects: EvidenceReference | None = None

    @model_validator(mode="after")
    def measurement_pair(self) -> Self:
        if (self.measurement is None) != (self.measurement_unit is None):
            raise ValueError("Check-in measurement and its unit must be supplied together")
        return self


class CheckinCreate(ReviewMutation):
    data: CheckinData


class ObservationData(Contract):
    forecast: EvidenceReference
    state: Literal["observed", "missing", "censored", "not_yet_due"]
    metric: Text
    population: Text
    context: Units
    target_start: AwareDatetime
    target_end: AwareDatetime
    event_time: AwareDatetime
    available_at: AwareDatetime
    value: DecimalText | None = None
    source_reference: Text
    explanation: Text
    external_changes: Text
    implementation_deviations: Text
    supersedes: EvidenceReference | None = None
    checkin: EvidenceReference | None = None
    acknowledged_illustrative: Literal[True]

    @model_validator(mode="after")
    def value_status(self) -> Self:
        if (self.state == "observed") != (self.value is not None):
            raise ValueError(
                "Observed outcomes need a value; missing/censored/not-yet-due states "
                "must not contain one"
            )
        if self.target_end <= self.target_start or self.available_at < self.event_time:
            raise ValueError("Outcome window and event/availability dates are inconsistent")
        return self


class ObservationCreate(ReviewMutation):
    data: ObservationData


class ReviewMemory(ContextRecord):
    projection_version: Literal["4b-1.0"] = "4b-1.0"
    domain: Literal[ContextDomain.DECISION_OUTCOME_HISTORY] = ContextDomain.DECISION_OUTCOME_HISTORY
    case_id: UUID
    version: Literal[1] = 1
    revision: UUID
    selection: EvidenceReference
    comparison: EvidenceReference
    lineage: CommitmentLineage
    reason: Text
    consent: CaseConsent
    assembled_by: Literal["documentation_steward_deterministic_v1"] = (
        "documentation_steward_deterministic_v1"
    )
    factual_support_eligible: Literal[False] = False
    lifecycle: Literal[Lifecycle.DRAFT] = Lifecycle.DRAFT
    authority: Literal[Authority.UNVERIFIED] = Authority.UNVERIFIED
    evidence_strength: Literal["illustrative"] = "illustrative"
    approval: None = None

    @model_validator(mode="after")
    def synthetic_only(self) -> Self:
        if self.source.kind != SourceKind.SYNTHETIC or self.consent.basis != "synthetic_demo":
            raise ValueError("Roadmaps/outcomes remain synthetic and non-authoritative")
        return self


class RiskDelta(Contract):
    field: str
    before: str | None
    after: str | None
    change: Literal["added", "removed", "changed", "unchanged", "unknown"]


class RoadmapRecord(ReviewMemory):
    kind: Literal["roadmap"] = "roadmap"
    root_id: UUID
    previous_plan: EvidenceReference | None
    data: RoadmapData
    risk_hash: str
    risk_delta: tuple[RiskDelta, ...]
    missing_information: tuple[str, ...]


class RoadmapAction(ReviewMemory):
    kind: Literal["roadmap_action"] = "roadmap_action"
    plan: EvidenceReference
    action: Literal["confirm", "approve", "reconsider"]
    risk_hash: str
    acknowledged_risks: bool
    confirmed_option: str | None
    confirmation: EvidenceReference | None


class MilestoneCheckin(ReviewMemory):
    kind: Literal["milestone_checkin"] = "milestone_checkin"
    plan: EvidenceReference
    data: CheckinData
    previous_checkin: EvidenceReference | None
    late: bool


class OutcomeObservation(ReviewMemory):
    kind: Literal["outcome_observation"] = "outcome_observation"
    data: ObservationData


ReviewRecord = Annotated[
    RoadmapRecord | RoadmapAction | MilestoneCheckin | OutcomeObservation,
    Field(discriminator="kind"),
]
PlanStatus = Literal[
    "draft", "confirmed", "approved", "superseded", "reconsideration_requested", "stale", "withheld"
]


class ReviewSummary(Contract):
    id: UUID
    version: Literal[1] = 1
    revision: UUID
    kind: Literal["roadmap", "roadmap_action", "milestone_checkin", "outcome_observation"]
    created_at: AwareDatetime


class ReviewDetail(Contract):
    summary: ReviewSummary
    record: ReviewRecord | None
    plan: RoadmapRecord | None
    parent: CommitmentView
    selection: SelectionRecord | None
    historical_status: PlanStatus | None
    current_status: PlanStatus | None
    currently_approved: bool
    confirmation: EvidenceReference | None
    missing_information: tuple[str, ...]
    checked_at: AwareDatetime


class ScoreRow(Contract):
    forecast: EvidenceReference
    selection: EvidenceReference | None = None
    metric: str | None = None
    population: str | None = None
    context: Units | None = None
    target_start: AwareDatetime | None = None
    target_end: AwareDatetime | None = None
    issued_at: AwareDatetime | None = None
    point: str | None = None
    observation: EvidenceReference | None = None
    outcome: str | None = None
    event_time: AwareDatetime | None = None
    available_at: AwareDatetime | None = None
    entered_at: AwareDatetime | None = None
    external_changes: str | None = None
    implementation_deviations: str | None = None
    state: str
    exclusion: str | None
    scored: bool = False


class ScoreGroup(Contract):
    metric: str
    population: str
    context: Units
    resolution_rule: str
    method: Literal["brier", "mae_rmse"]
    cohort: Literal["original", "revised"]
    n: Positive
    denominator: Positive
    brier: str | None = None
    mae: str | None = None
    rmse: str | None = None


class OutcomeReview(Contract):
    method_version: Literal["outcome-scores-1.0"] = "outcome-scores-1.0"
    precision: Literal[40] = 40
    rounding: Literal["ROUND_HALF_EVEN; six decimal places"] = "ROUND_HALF_EVEN; six decimal places"
    rows: tuple[ScoreRow, ...]
    groups: tuple[ScoreGroup, ...]
    total_visible_forecasts: int
    scored: int
    excluded: int
    abstained: bool
    limitations: tuple[str, ...]
    checked_at: AwareDatetime


class ReviewWorkspace(Contract):
    projection_version: Literal["4b-1.0"] = "4b-1.0"
    revision: UUID
    case_version: int
    history: tuple[ReviewSummary, ...]
    commitments: tuple[CommitmentSummary, ...]
    anchor: CommitmentView | None
    existing_plan: ReviewDetail | None = None
    anchor_is_current_selection: bool
    detail: ReviewDetail | None
    outcomes: OutcomeReview
    checked_at: AwareDatetime
    notice: str
