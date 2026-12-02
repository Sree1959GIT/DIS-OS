"""Bounded, versioned council data. All provider prose is untrusted."""

from enum import StrEnum
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import AwareDatetime, Field, StrictInt, model_validator

from dis_os.case_contracts import CaseClaim, DecisionCase, LinkedEvidenceView, Text
from dis_os.contracts import ContextDomain, Contract, DemoConfigurationPin, EvidenceReference
from dis_os.contracts import RunLimits as RunLimits
from dis_os.quant_contracts import CalculationResult, EngineOutput, EngineSpec, Reproducibility


class Specialist(StrEnum):
    LIBRARIAN = "evidence_librarian"
    QUANTITATIVE = "quantitative_analyst"
    BUSINESS = "business_analyst"
    RISK = "risk_advocate"
    PLANNER = "decision_planner"
    VERIFIER = "verifier"
    ADVISOR = "advisor"
    SME = "domain_sme"
    ADVERSARIAL = "adversarial_reviewer"
    GEOPOLITICAL = "geopolitical_analyst"


class Tool(StrEnum):
    CASE = "read_case"
    EVIDENCE = "read_selected_evidence"
    CALCULATIONS = "read_selected_calculations"


class MemberLimits(Contract):
    timeout_ms: Annotated[StrictInt, Field(ge=50, le=2000)] = 1000
    token_units: Annotated[StrictInt, Field(ge=128, le=4096)] = 4096
    cost_microusd: Annotated[StrictInt, Field(ge=0, le=10000)] = 4096
    retries: Annotated[StrictInt, Field(ge=0, le=1)] = 1


class SpecialistDefinition(Contract):
    id: Specialist
    version: Literal["1.0", "1.1"] = "1.0"
    name: str
    purpose: str
    required: bool
    domains: tuple[ContextDomain, ...]
    tools: tuple[Tool, ...]
    limits: MemberLimits = MemberLimits()
    failure_policy: Literal["stop", "continue_partial"]


Simulation = Literal[
    "normal",
    "slow",
    "fail",
    "transient_once",
    "timeout",
    "budget_exhausted",
    "unsupported_claim",
    "forged_citation",
    "synthetic_claim",
    "unlabeled_assumption",
    "unlineaged_number",
    "prompt_injection",
    "advisor_reintroduction",
]


class TeamMember(Contract):
    specialist: Specialist
    registry_version: Literal["1.0", "1.1"] = "1.0"
    focus: Text = "Review the selected fictional scenario within this role's limits"
    limits: MemberLimits = MemberLimits()
    simulation: Simulation = "normal"


class CouncilRegistry(Contract):
    version: Literal["1.0", "1.1"] = "1.0"
    provider: Literal["deterministic_simulator"] = "deterministic_simulator"
    live_configured: Literal[False] = False
    provider_contract_version: Literal["1.1", "1.2"] = "1.1"
    definitions: tuple[SpecialistDefinition, ...]
    max_active_runs: Literal[2] = 2
    global_concurrency: Literal[2] = 2
    accounting: str = (
        "Simulated units: ceil(UTF-8 bytes / 4); simulated cost only. External spend is zero."
    )
    record_assembler: Literal["documentation_steward: deterministic; explicit user save only"] = (
        "documentation_steward: deterministic; explicit user save only"
    )


class ReviewCharacteristics(Contract):
    subject: Text = "Unknown business subject"
    impact: Literal["low", "medium", "high", "unknown"] = "unknown"
    impact_reason: Text = "Impact has not been assessed"
    reversibility: Literal["reversible", "partly_reversible", "hard_to_reverse", "unknown"] = (
        "unknown"
    )
    uncertainty: Literal["low", "medium", "high", "unknown"] = "unknown"
    preferences: Text = "No preference supplied"
    review_emphasis: Literal["balanced", "evidence", "quantitative", "risk"] = "balanced"
    time_cost_constraints: Text = "Provider duration and cost are unknown"
    domain_sme: Literal["requested", "not_needed", "unknown"] = "unknown"
    adversarial: Literal["requested", "not_needed", "unknown"] = "unknown"
    geopolitical: Literal["requested", "not_needed", "unknown"] = "unknown"
    neutral_supplied_sources_only: Literal[True] = True


class AdaptiveReview(Contract):
    depth: Literal["quick", "standard", "deep"] = "standard"
    rounds: Annotated[StrictInt, Field(ge=1, le=3)] = 2
    characteristics: ReviewCharacteristics = ReviewCharacteristics()
    limits: RunLimits = RunLimits()
    preparation_units: Annotated[StrictInt, Field(ge=128, le=4096)] = 768
    risk_units: Annotated[StrictInt, Field(ge=128, le=4096)] = 1536
    verification_units: Annotated[StrictInt, Field(ge=128, le=4096)] = 2560
    attempt_timeout_ms: Annotated[StrictInt, Field(ge=50, le=1000)] = 1000

    @model_validator(mode="after")
    def ceiling(self) -> AdaptiveReview:
        if self.rounds > {"quick": 1, "standard": 2, "deep": 3}[self.depth]:
            raise ValueError("Round count exceeds the selected depth ceiling")
        return self


class ScheduledPhase(Contract):
    round_number: int
    phase: Literal["initial_risk", "preparation", "verifier", "advisor"]
    specialists: tuple[Specialist, ...]


class ReviewSchedule(Contract):
    definition: str = (
        "One round: initial Risk without peers, scheduled preparation "
        "batches, Verifier/server checks, then Advisor. No automatic extra "
        "round. Standard and Deep demonstrate bounded orchestration and may "
        "repeat simulated conclusions; extra rounds do not add independent judgment."
    )
    phases: tuple[ScheduledPhase, ...]
    maximum_attempts: int
    maximum_events: int
    maximum_simulated_units: int
    maximum_simulated_cost_microusd: int
    scheduled_timeout_ms: int
    provider_time_estimate_ms: None = None
    provider_cost_estimate_microusd: None = None
    routing_explanation: tuple[str, ...]
    omissions: tuple[str, ...]
    suggested_depth: Literal["quick", "standard", "deep"] = "standard"


class ProposalInput(Contract):
    expected_case_version: Annotated[StrictInt, Field(ge=1)]
    evidence: tuple[EvidenceReference, ...] = Field(default=(), max_length=12)
    calculations: tuple[EvidenceReference, ...] = Field(default=(), max_length=8)
    previous_run_id: UUID | None = None
    reason: Text
    adaptive: AdaptiveReview | None = None


class CouncilSnapshot(Contract):
    case: DecisionCase
    evidence: tuple[LinkedEvidenceView, ...]
    calculations: tuple[CalculationResult, ...]
    user_assumptions: tuple[CaseClaim, ...]
    captured_at: AwareDatetime


class TeamPlan(Contract):
    producing_configuration: DemoConfigurationPin | None = None
    schema_version: Literal["3.0", "4.0"] = "3.0"
    id: UUID
    tenant_id: UUID
    workspace_id: UUID
    case_id: UUID
    owner_id: UUID
    created_at: AwareDatetime
    version: Annotated[StrictInt, Field(ge=1)]
    registry_version: Literal["1.0", "1.1"] = "1.0"
    members: tuple[TeamMember, ...] = Field(min_length=3, max_length=10)
    limits: RunLimits = RunLimits()
    snapshot: CouncilSnapshot
    previous_run_id: UUID | None = None
    reason: Text
    audit_event_id: UUID
    adaptive: AdaptiveReview | None = None
    schedule: ReviewSchedule | None = None


class TeamUpdate(Contract):
    expected_version: Annotated[StrictInt, Field(ge=1)]
    members: tuple[TeamMember, ...] = Field(min_length=3, max_length=10)
    limits: RunLimits
    reason: Text
    adaptive: AdaptiveReview | None = None


class StartCouncil(Contract):
    expected_team_version: Annotated[StrictInt, Field(ge=1)]
    approved: Literal[True]
    idempotency_key: UUID
    reason: Text


class CancelCouncil(Contract):
    expected_control_version: Annotated[StrictInt, Field(ge=1)]
    reason: Text


class FactualClaim(Contract):
    id: Text
    statement: Annotated[str, Field(min_length=1, max_length=4000)]
    citations: tuple[EvidenceReference, ...] = Field(default=(), max_length=8)


class ExplicitAssumption(Contract):
    id: Text
    label: Literal["explicit_assumption"]
    text: Text
    user_claim: EvidenceReference | None = None


class CalculationCitation(Contract):
    id: Text
    calculation: EvidenceReference | None = None
    metric: Text
    value: Text
    unit: Text


Template = Literal[
    "evidence_gap",
    "calculation_gap",
    "model_limits",
    "shared_inputs",
    "review_provenance",
    "test_assumptions",
    "compare_options",
    "team_incomplete",
]


class CouncilNote(Contract):
    id: Text
    template: Template


class SpecialistOutput(Contract):
    schema_version: Literal["1.0", "1.1"] = "1.0"
    specialist: Specialist
    registry_version: Literal["1.0", "1.1"] = "1.0"
    explanation: Literal["simulated_structured_review", "untrusted_local_model_review"] = (
        "simulated_structured_review"
    )
    claims: tuple[FactualClaim, ...] = Field(default=(), max_length=8)
    assumptions: tuple[ExplicitAssumption, ...] = Field(default=(), max_length=8)
    calculations: tuple[CalculationCitation, ...] = Field(default=(), max_length=8)
    uncertainties: tuple[CouncilNote, ...] = Field(default=(), max_length=8)
    counterarguments: tuple[CouncilNote, ...] = Field(default=(), max_length=8)
    next_actions: tuple[CouncilNote, ...] = Field(default=(), max_length=8)

    @model_validator(mode="after")
    def provider_label(self) -> SpecialistOutput:
        if (self.schema_version == "1.1") != (self.explanation == "untrusted_local_model_review"):
            raise ValueError("Output version and provider label must agree")
        return self


class CaseContext(DecisionCase):
    domain: Literal[ContextDomain.CASE_CONTEXT] = ContextDomain.CASE_CONTEXT


class AssumptionContext(CaseClaim):
    domain: Literal[ContextDomain.CASE_CONTEXT] = ContextDomain.CASE_CONTEXT


class CalculationContext(Contract):
    """Numerical data only. Full evidence/governance stays in authorized user history."""

    domain: Literal[ContextDomain.QUANTITATIVE_LINEAGE] = ContextDomain.QUANTITATIVE_LINEAGE
    id: UUID
    version: Literal[1] = 1
    input_reference: EvidenceReference
    case_reference: EvidenceReference
    evidence_references: tuple[EvidenceReference, ...]
    assumption_statement: Text
    assumptions_acknowledged: Literal[True] = True
    specification: EngineSpec
    created_at: AwareDatetime
    reproducibility: Reproducibility
    output: EngineOutput
    illustrative: Literal[True] = True
    factual_support_eligible: Literal[False] = False


class SpecialistInput(Contract):
    provider_contract_version: Literal["1.1", "1.2"] = "1.1"
    run_id: UUID
    member: TeamMember
    attempt: Annotated[StrictInt, Field(ge=1, le=2)]
    case: CaseContext | None = None
    evidence: tuple[LinkedEvidenceView, ...] = ()
    calculations: tuple[CalculationContext, ...] = ()
    user_assumptions: tuple[AssumptionContext, ...] = ()
    peer_outputs: tuple[SpecialistOutput, ...] = ()
    round_number: Annotated[StrictInt, Field(ge=1, le=3)] = 1
    prior_round_feedback: tuple[RoundFeedback, ...] = ()


class RoundFeedback(Contract):
    domain: Literal[ContextDomain.RISK_DISSENT] = ContextDomain.RISK_DISSENT
    round_number: int
    specialist: Specialist
    uncertainties: tuple[CouncilNote, ...]
    counterarguments: tuple[CouncilNote, ...]


class ProviderReply(Contract):
    payload: dict[str, Any]
    # Untrusted reported units are checked against server byte accounting.
    reported_token_units: Annotated[StrictInt, Field(ge=0, le=1000000)] = 0
    reported_cost_microusd: Annotated[StrictInt, Field(ge=0, le=1000000)] = 0


class VerificationIssue(Contract):
    specialist: Specialist
    code: Literal[
        "invalid_contract",
        "unsupported_claim",
        "forged_citation",
        "ineligible_evidence",
        "unlabeled_assumption",
        "unlineaged_number",
        "advisor_reintroduction",
        "scope_denied",
    ]
    item_id: str | None = None
    message: str


class VerificationReport(Contract):
    policy_version: Literal["business-1.3"] = "business-1.3"
    checked_at: AwareDatetime
    passed: bool
    issues: tuple[VerificationIssue, ...] = ()


ActivityStatus = Literal[
    "queued",
    "running",
    "retrying",
    "completed",
    "failed",
    "timed_out",
    "budget_exhausted",
    "cancelled",
    "blocked",
    "interrupted",
]
RunStatus = Literal[
    "queued",
    "running",
    "completed",
    "partial",
    "blocked",
    "failed",
    "cancelled",
    "timed_out",
    "budget_exhausted",
]


class RoleActivity(Contract):
    specialist: Specialist
    round_number: int = 1
    status: ActivityStatus = "queued"
    attempts: Annotated[StrictInt, Field(ge=0, le=2)] = 0
    message: str = "Waiting for its bounded turn"
    token_units: int = 0
    cost_microusd: int = 0


class CouncilEvent(Contract):
    sequence: int
    occurred_at: AwareDatetime
    specialist: Specialist | None = None
    status: str
    message: str
    audit_event_id: UUID
    round_number: int = 1


class CouncilRound(Contract):
    round_number: int
    verification: VerificationReport
    outputs: tuple[SpecialistOutput, ...]
    advisor: SpecialistOutput | None


type VerificationStatus = Literal["not_started", "running", "passed", "failed", "interrupted"]
type ExecutionVerificationStatus = VerificationStatus | Literal["unrecorded"]


class CouncilRun(Contract):
    schema_version: Literal["3.0", "3.1", "4.0"] = "3.1"
    id: UUID
    tenant_id: UUID
    workspace_id: UUID
    case_id: UUID
    actor_id: UUID
    team: TeamPlan
    previous_run_id: UUID | None = None
    provider: Literal["deterministic_simulator"] = "deterministic_simulator"
    simulated: Literal[True] = True
    live_provider_verified: Literal[False] = False
    authority: Literal["unverified"] = "unverified"
    factual_support_eligible: Literal[False] = False
    context_domain: Literal["risk_dissent"] = "risk_dissent"
    consent_basis: Literal["synthetic_demo"] = "synthetic_demo"
    retention_basis: Literal[
        "Process-local fictional demonstration; reset on restart",
        "Local fictional demonstration; storage-mode retention",
    ] = "Local fictional demonstration; storage-mode retention"
    version: int = 1
    control_version: int = 1
    status: RunStatus = "queued"
    created_at: AwareDatetime
    finished_at: AwareDatetime | None = None
    reason: Text
    activities: tuple[RoleActivity, ...]
    events: tuple[CouncilEvent, ...] = ()
    verification: VerificationReport | None = None
    # None preserves unrecorded legacy phase state; never infer success from no issues.
    verification_status: VerificationStatus | None = None
    outputs: tuple[SpecialistOutput, ...] = ()
    advisor: SpecialistOutput | None = None
    token_units: int = 0
    simulated_cost_microusd: int = 0
    external_cost_microusd: Literal[0] = 0
    current_round: int = 1
    round_results: tuple[CouncilRound, ...] = ()


class CouncilRunView(Contract):
    run: CouncilRun
    disclosure_allowed: bool
    current_verification: VerificationReport | None = None
    execution_verification_status: ExecutionVerificationStatus
    current_eligibility: Literal["not_assessed", "eligible", "withheld"]
    notice: str
