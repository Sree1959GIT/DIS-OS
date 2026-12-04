"""Pre-execution planning. No model response, evidence promotion or execution grant."""

from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import AwareDatetime, Field, StrictInt, model_validator

from dis_os.case_contracts import CaseMemory, EvidenceReference, Text
from dis_os.contracts import ContextDomain, Contract, Role
from dis_os.council_contracts import RunLimits, Specialist

type CaseField = Literal[
    "question", "goal", "constraints", "timing", "assumptions", "uncertainties"
]
type PlannedRole = Specialist | Literal["conversation_advisor"]

OFFLINE_PROMPTS = {
    "What decision are you facing? You can start with a general question.",
    (
        "Let’s make that concrete. What business choice or question would you like to "
        "clarify? You do not need to invent alternatives."
    ),
    (
        "How much is at stake? Is this a small, reversible choice, or does it involve "
        "costs, other people or lasting risks? You can also say you are not sure."
    ),
    (
        "What would a useful outcome look like for you? A short answer is enough; you "
        "may leave it unknown."
    ),
    (
        "You mentioned a team, budget, costs or capacity. What must this decision "
        "protect? Leave numbers unknown if you do not have them."
    ),
    (
        "What is the most important thing you still need to learn? This helps decide "
        "whether an evidence or risk perspective would be useful."
    ),
    "Is there a real decision or review deadline? We will not infer one from your question.",
    (
        "Here is the decision as I currently understand it. Is this right, or would "
        "you like to correct it before we propose any work?"
    ),
}


class Understanding(Contract):
    question: Text | None = None
    goal: Text | None = None
    constraints: tuple[Text, ...] = Field(default=(), max_length=10)
    timing: Text | None = None
    assumptions: tuple[Text, ...] = Field(default=(), max_length=10)
    uncertainties: tuple[Text, ...] = Field(default=(), max_length=10)


class ConversationTurn(Contract):
    speaker: Literal["user", "advisor"]
    text: Annotated[str, Field(min_length=1, max_length=2000)]
    kind: Literal["user_statement", "offline_prompt"]

    @model_validator(mode="after")
    def origin(self) -> Self:
        if self.speaker == "advisor":
            if self.kind != "offline_prompt" or self.text not in OFFLINE_PROMPTS:
                raise ValueError("Advisor text must be an exact allowed offline prompt")
        elif self.kind != "user_statement":
            raise ValueError("User messages must be labelled user statements")
        return self


class ContextSelection(Contract):
    case: EvidenceReference
    fields: tuple[CaseField, ...] = Field(min_length=1, max_length=6)
    memory: tuple[EvidenceReference, ...] = Field(default=(), max_length=6)
    current_confirmed: Literal[True]
    correction: Text | None = None


class Preferences(Contract):
    breadth: Literal["fewer", "balanced", "more"] = "balanced"
    requested: tuple[Specialist, ...] = Field(default=(), max_length=10)
    excluded: tuple[Specialist, ...] = Field(default=(), max_length=10)


class AssignmentEdit(Contract):
    role: PlannedRole
    question: Text


class AdvisorInput(Contract):
    understanding: Understanding
    unknown_fields: tuple[CaseField, ...] = Field(default=(), max_length=6)
    impact: Literal["simple", "complex", "uncertain"]
    transcript: tuple[ConversationTurn, ...] = Field(min_length=1, max_length=40)
    confirmed: Literal[True]
    contexts: tuple[ContextSelection, ...] = Field(default=(), max_length=2)
    preferences: Preferences = Preferences()
    assignments: tuple[AssignmentEdit, ...] = Field(default=(), max_length=10)


class PlanningEvidence(Contract):
    record: CaseMemory
    captured_source: CaseMemory | None = None
    freshness: str
    factual_support_eligible: Literal[False] = False
    notice: str = "Planning reference only; never factual support from this proposal"


class SavedPlanningContext(Contract):
    case: EvidenceReference
    title: str
    updated_at: AwareDatetime
    selected_fields: tuple[CaseField, ...]
    values: Understanding
    memory: tuple[PlanningEvidence, ...]
    user_currentness_confirmation: Literal[True] = True
    user_correction: str | None


class PlannedPerspective(Contract):
    role: PlannedRole
    name: str
    required: bool
    reason: str
    question: Text
    domains: tuple[ContextDomain, ...]
    expected_contribution: str
    tools_granted: tuple[str, ...] = ()
    execution_allowed: Literal[False] = False


class AdvisorProposal(Contract):
    schema_version: Literal["advisor-plan-1.0"] = "advisor-plan-1.0"
    policy_version: Literal["advisor-rules-1.0"] = "advisor-rules-1.0"
    mode: Literal["one_to_one", "specialist_team"]
    explanation: str
    summary: Understanding
    contexts: tuple[SavedPlanningContext, ...]
    perspectives: tuple[PlannedPerspective, ...]
    missing_information: tuple[str, ...]
    omissions: tuple[str, ...]
    limits: RunLimits = RunLimits()
    provider_time_estimate_ms: None = None
    provider_cost_estimate: None = None
    execution_allowed: Literal[False] = False
    digest: str


class SaveAdvisorPlan(Contract):
    input: AdvisorInput
    preview_digest: str = Field(pattern=r"^[a-f0-9]{64}$")
    expected_version: Annotated[StrictInt, Field(ge=0)] = 0
    idempotency_key: UUID
    reason: Text


class ApproveAdvisorPlan(Contract):
    expected_version: Annotated[StrictInt, Field(ge=1)]
    proposal_digest: str = Field(pattern=r"^[a-f0-9]{64}$")
    approved: Literal[True]
    idempotency_key: UUID
    reason: Text


class PlanningApproval(Contract):
    actor_id: UUID
    proposal_version: int
    proposal_digest: str
    occurred_at: AwareDatetime
    reason: str
    execution_allowed: Literal[False] = False


class AdvisorPlan(Contract):
    id: UUID
    version: int = Field(ge=1)
    tenant_id: UUID
    workspace_id: UUID
    owner_id: UUID
    actor_id: UUID
    allowed_roles: tuple[Role, ...]
    created_at: AwareDatetime
    reason: str
    input: AdvisorInput
    proposal: AdvisorProposal
    approval: PlanningApproval | None = None
    audit_event_id: UUID
    execution_allowed: Literal[False] = False


class AdvisorPlanSummary(Contract):
    id: UUID
    version: int
    question: str
    approved_for_planning: bool
    created_at: AwareDatetime
    execution_allowed: Literal[False] = False
