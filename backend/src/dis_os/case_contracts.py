"""Sprint 1 immutable case, provenance and revision contracts. No URL fetching."""

from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import AwareDatetime, Field, StringConstraints, field_validator, model_validator

from dis_os.case_options import MAX_CASE_OPTIONS, duplicate_option_error
from dis_os.contracts import (
    AccessClass,
    Approval,
    ClaimEvidenceChange,
    Consent,
    ContextRecord,
    Contract,
    Lifecycle,
    Role,
    SourceKind,
)
from dis_os.contracts import (
    EvidenceReference as EvidenceReference,
)

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
ExcerptText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)
]
Version = Annotated[int, Field(ge=1)]


class DecisionIntent(Contract):
    """User-entered context, never factual evidence or inferred professional advice."""

    schema_version: Literal["intent-1.0"] = "intent-1.0"
    decision_domain: Literal["business"] = "business"
    desired_outcome: Text | None = None
    timing: Text | None = None
    uncertainties: tuple[Text, ...] = Field(default=(), max_length=10)
    assumptions: tuple[Text, ...] = Field(default=(), max_length=10)


class CaseFields(Contract):
    """Historical fields remain readable, including previously accepted invalid labels."""

    title: Text
    question: Text
    options: tuple[Text, ...] = Field(
        default=(),
        max_length=MAX_CASE_OPTIONS,
        description=(
            "Up to30 labels; writes require uniqueness after NFKC, case folding "
            "and whitespace folding. Display labels are preserved."
        ),
    )
    constraints: tuple[Text, ...] = Field(default=(), max_length=30)
    access_class: AccessClass = AccessClass.INTERNAL
    intent: DecisionIntent | None = None


class CaseInput(CaseFields):
    @field_validator("options")
    @classmethod
    def unique_options(cls, options: tuple[str, ...]) -> tuple[str, ...]:
        if error := duplicate_option_error(options):
            raise ValueError(error)
        return options


class CaseUpdate(CaseInput):
    expected_version: Version
    reason: Text


class DecisionCase(CaseFields):
    id: UUID
    tenant_id: UUID
    workspace_id: UUID
    owner_id: UUID
    allowed_roles: tuple[Role, ...]
    created_at: AwareDatetime
    updated_at: AwareDatetime
    version: Version
    audit_event_ids: tuple[UUID, ...]


class Relationship(EvidenceReference):
    relation: Literal["supports", "supersedes", "derived_from", "contradicts"]


class CaseConsent(Consent):
    reference: Text
    recorded_at: AwareDatetime
    actor_id: UUID


class CaseApproval(Approval):
    case_id: UUID
    record_id: UUID
    record_version: Version


class CaseMemory(ContextRecord):
    case_id: UUID
    record_type: Literal["source", "excerpt"]
    consent: CaseConsent
    approval: CaseApproval | None = None
    source_record: EvidenceReference | None = None
    excerpt: ExcerptText | None = None
    locator: Text | None = None
    relationships: tuple[Relationship, ...] = ()

    @model_validator(mode="after")
    def provenance_complete(self) -> Self:
        if self.record_type == "excerpt" and (
            self.source_record is None or self.excerpt is None or self.locator is None
        ):
            raise ValueError("Excerpts require a versioned source, text and locator")
        if self.record_type == "source" and (
            self.source_record is not None or self.excerpt is not None
        ):
            raise ValueError("Source records cannot impersonate excerpts")
        if self.consent.recorded_at > self.freshness.created_at:
            raise ValueError("Consent must be established before record creation")
        if self.approval is not None and (
            self.approval.case_id != self.case_id
            or self.approval.record_id != self.id
            or self.approval.record_version != self.version
        ):
            raise ValueError("Approval must bind the exact case, record and version")
        return self


class SourceInput(Contract):
    title: Text
    reference: Text
    kind: Literal[SourceKind.HUMAN, SourceKind.SYNTHETIC] = SourceKind.HUMAN
    consent_reference: Text
    review_at: AwareDatetime
    expires_at: AwareDatetime
    access_class: AccessClass = AccessClass.INTERNAL


class ExcerptInput(Contract):
    title: Text
    source_record: EvidenceReference
    excerpt: ExcerptText
    locator: Text
    access_class: AccessClass = AccessClass.INTERNAL


class MemoryUpdate(Contract):
    expected_version: Version
    reason: Text
    title: Text
    excerpt: ExcerptText | None = None
    locator: Text | None = None
    relationships: tuple[Relationship, ...] = Field(default=(), max_length=30)


class TransitionInput(Contract):
    expected_version: Version
    target: Lifecycle
    reason: Text


class MemoryView(Contract):
    record: CaseMemory
    factual_support_eligible: bool
    freshness: Literal["not_effective", "current", "review_due", "expired"]
    expiry_status: Literal["not_due", "due"]
    available_transitions: tuple[Lifecycle, ...]
    next_action: str


class ClaimInput(Contract):
    text: Text
    kind: Literal["assumption", "factual"]
    evidence: tuple[EvidenceReference, ...] = Field(default=(), max_length=30)


class ClaimUpdate(Contract):
    """Omitted/null evidence_change retains all stored IDs and versions exactly."""

    text: Text
    kind: Literal["assumption", "factual"]
    expected_version: Version
    reason: Text
    evidence_change: ClaimEvidenceChange | None = None


class CaseClaim(ClaimInput):
    id: UUID
    case_id: UUID
    tenant_id: UUID
    workspace_id: UUID
    owner_id: UUID
    version: Version
    created_at: AwareDatetime
    audit_event_ids: tuple[UUID, ...]


class ClaimView(Contract):
    claim: CaseClaim
    factual_support_eligible: bool
    display_label: str


class LinkedEvidenceView(Contract):
    excerpt: MemoryView
    captured_source: MemoryView
    current_excerpt_version: Version
    current_source_version: Version


class CaseWorkspace(Contract):
    schema_version: Literal["1.2"] = "1.2"
    case: DecisionCase
    memory: tuple[MemoryView, ...]
    claims: tuple[ClaimView, ...]
    missing_information: tuple[str, ...]
    can_edit: bool
    can_audit: bool


class CaseError(Contract):
    """Document both semantic workflow failures and FastAPI field diagnostics."""

    detail: str | tuple[dict[str, object], ...]
