"""Versioned, immutable boundary contracts for governed Decision Memory."""

from collections.abc import Callable
from datetime import UTC, datetime
from enum import StrEnum
from typing import Annotated, Final, Literal, Self
from uuid import UUID

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    PrivateAttr,
    StrictInt,
    model_validator,
)

SCHEMA_VERSION: Final[Literal["1.0"]] = "1.0"
NonEmpty = Annotated[str, Field(min_length=1, max_length=500)]
type AuditAction = Literal[
    "demo_seeded",
    "registry_read",
    "record_read",
    "audit_read",
    "access_denied",
    "case_created",
    "case_updated",
    "case_read",
    "source_added",
    "excerpt_added",
    "memory_updated",
    "lifecycle_changed",
    "claim_added",
    "claim_updated",
    "quantitative_input_created",
    "quantitative_input_revised",
    "calculation_run",
    "calculation_read",
    "council_team_proposed",
    "council_team_revised",
    "council_run_started",
    "council_run_read",
    "council_run_cancelled",
    "specialist_attempt",
    "council_verified",
    "council_round_finished",
    "comparison_committed",
    "decision_selected",
    "forecast_committed",
    "decision_history_read",
    "council_run_finished",
    "roadmap_drafted",
    "roadmap_confirmed",
    "roadmap_approved",
    "roadmap_reconsidered",
    "milestone_checked_in",
    "outcome_observed",
    "outcome_review_read",
    "evaluation_written",
    "evaluation_read",
    "advisor_plan_saved",
    "advisor_plan_approved",
    "advisor_plan_read",
]


class Contract(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class ContextDomain(StrEnum):
    CASE_CONTEXT = "case_context"
    CANONICAL_EVIDENCE = "canonical_evidence"
    QUANTITATIVE_LINEAGE = "quantitative_lineage"
    DOMAIN_POLICY = "domain_policy"
    RISK_DISSENT = "risk_dissent"
    DECISION_OUTCOME_HISTORY = "decision_outcome_history"


class Lifecycle(StrEnum):
    DRAFT = "draft"
    EXTRACTED = "extracted"
    VALIDATED = "validated"
    CANONICAL = "canonical"
    EXPIRED = "expired"
    RETIRED = "retired"


class Authority(StrEnum):
    UNVERIFIED = "unverified"
    REVIEWED = "reviewed"
    AUTHORITATIVE = "authoritative"


class Role(StrEnum):
    VIEWER = "viewer"
    ANALYST = "analyst"
    STEWARD = "steward"
    AUDITOR = "auditor"


class AccessClass(StrEnum):
    INTERNAL = "internal"
    RESTRICTED = "restricted"


class SourceKind(StrEnum):
    HUMAN = "human"
    SYNTHETIC = "synthetic"
    RESEARCH = "research"
    AGENT = "agent"


class AuthBinding(Contract):
    realm: Literal["authenticated"] = "authenticated"
    session_id: UUID
    membership_id: UUID
    membership_version: int = Field(ge=1)
    user_epoch: int = Field(ge=1)


class Principal(Contract):
    subject_id: UUID
    tenant_id: UUID
    workspace_id: UUID
    role: Role
    auth: AuthBinding | None = None
    _guard: Callable[[], None] | None = PrivateAttr(default=None)

    def ensure_current(self) -> None:
        if self.auth is not None:
            if self._guard is None:
                raise PermissionError("Authenticated authority has no current resolver")
            self._guard()


class Source(Contract):
    reference: NonEmpty
    kind: SourceKind
    title: NonEmpty


class Freshness(Contract):
    created_at: AwareDatetime
    effective_at: AwareDatetime
    review_at: AwareDatetime
    expires_at: AwareDatetime

    @model_validator(mode="after")
    def ordered_dates(self) -> Self:
        if not self.created_at <= self.effective_at <= self.review_at <= self.expires_at:
            raise ValueError("Freshness dates must follow created/effective/review/expiry order")
        return self

    def current(self, at: datetime) -> bool:
        return self.effective_at <= at < self.review_at and at < self.expires_at


class Consent(Contract):
    purpose: NonEmpty
    basis: Literal["synthetic_demo", "user_supplied"]
    external_processing_allowed: Literal[False] = False


class Approval(Contract):
    approved_by: UUID
    approved_at: AwareDatetime
    policy_version: NonEmpty


class ContextRecord(Contract):
    schema_version: Literal["1.0"] = SCHEMA_VERSION
    id: UUID
    tenant_id: UUID
    workspace_id: UUID
    domain: ContextDomain
    title: NonEmpty
    source: Source
    access_class: AccessClass
    allowed_roles: tuple[Role, ...] = Field(min_length=1)
    lifecycle: Lifecycle
    authority: Authority
    owner_id: UUID
    owner_name: NonEmpty
    freshness: Freshness
    evidence_strength: Literal["unassessed", "illustrative", "documented", "corroborated"]
    related_record_ids: tuple[UUID, ...] = ()
    version: int = Field(ge=1)
    audit_event_ids: tuple[UUID, ...] = Field(min_length=1)
    consent: Consent
    retention_basis: NonEmpty
    approval: Approval | None = None

    @model_validator(mode="after")
    def consistent_authority(self) -> Self:
        if self.authority == Authority.AUTHORITATIVE:
            if self.lifecycle != Lifecycle.CANONICAL or self.approval is None:
                raise ValueError("Authoritative records require canonical state and human approval")
        if self.lifecycle == Lifecycle.CANONICAL and self.approval is None:
            raise ValueError("Canonical records require accountable human approval")
        if self.access_class == AccessClass.RESTRICTED and Role.VIEWER in self.allowed_roles:
            raise ValueError("Restricted records cannot grant viewer access")
        return self


class EvidenceReference(Contract):
    record_id: UUID
    version: int = Field(ge=1)


class ClaimEvidenceChange(Contract):
    """Explicit compare-and-replace of exact links, never a latest-version lookup."""

    previous: tuple[EvidenceReference, ...] = Field(max_length=30)
    replacement: tuple[EvidenceReference, ...] = Field(max_length=30)


class RunLimits(Contract):
    duration_ms: Annotated[StrictInt, Field(ge=100, le=15000)] = 10000
    token_units: Annotated[StrictInt, Field(ge=256, le=32768)] = 32768
    cost_microusd: Annotated[StrictInt, Field(ge=0, le=50000)] = 40000
    concurrency: Annotated[StrictInt, Field(ge=1, le=2)] = 2


class DemoConfigurationPin(Contract):
    configuration: EvidenceReference
    digest: str
    activation: EvidenceReference
    default_depth: Literal["quick", "standard", "deep"]
    limits: RunLimits = RunLimits()
    prompt_version: str
    registry_version: str
    model_reference: str


class AuditEvent(Contract):
    schema_version: Literal["1.0", "1.1"] = SCHEMA_VERSION
    id: UUID
    tenant_id: UUID
    workspace_id: UUID
    actor_id: UUID
    occurred_at: AwareDatetime
    action: AuditAction
    resource_id: UUID | None = None
    outcome: Literal["allowed", "denied"]
    resource_version: int | None = Field(default=None, ge=1)
    policy_version: Literal[
        "business-1.0",
        "business-1.1",
        "business-1.2",
        "business-1.3",
        "business-1.4",
        "business-1.5",
        "business-1.6",
        "local-storage-1",
    ] = "business-1.0"
    case_id: UUID | None = None
    reason: NonEmpty | None = None
    previous_version: int | None = Field(default=None, ge=1)
    from_lifecycle: Lifecycle | None = None
    to_lifecycle: Lifecycle | None = None
    evidence_change: ClaimEvidenceChange | None = None
    actor_context: AuthBinding | None = None


class CalculationLineage(Contract):
    """Future calculation envelope; Sprint 0 has no calculation engine."""

    tenant_id: UUID
    workspace_id: UUID
    id: UUID
    input_record_ids: tuple[UUID, ...] = Field(min_length=1)
    input_versions: tuple[int, ...] = Field(min_length=1)
    units: NonEmpty
    formula: NonEmpty
    model_version: NonEmpty
    calculated_at: AwareDatetime
    seed: int | None
    output: Annotated[float, Field(allow_inf_nan=False)]

    @model_validator(mode="after")
    def matched_inputs(self) -> Self:
        if len(self.input_record_ids) != len(self.input_versions):
            raise ValueError("Each input requires a matching version")
        if any(version < 1 for version in self.input_versions):
            raise ValueError("Input versions must be positive")
        return self


class RegistryResponse(Contract):
    schema_version: Literal["1.0"] = SCHEMA_VERSION
    records: tuple[ContextRecord, ...]


class WorkspaceResponse(Contract):
    tenant_id: UUID
    workspace_id: UUID
    name: str
    role: Role
    demo: bool = True
    storage_mode: Literal["memory", "sqlite"] = "memory"
    storage_schema: int | None = None


class HealthResponse(Contract):
    status: Literal["ok"] = "ok"
    mode: Literal["local_demo", "local_authenticated"] = "local_demo"
    storage_mode: Literal["memory", "sqlite"] = "memory"
    storage_schema: int | None = None


class VersionResponse(Contract):
    application: str
    api: Literal["1"] = "1"
    memory_schema: Literal["1.0"] = SCHEMA_VERSION


def utc_now() -> datetime:
    return datetime.now(UTC)
