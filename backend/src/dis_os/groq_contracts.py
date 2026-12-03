"""Fictional BA routing, exact snapshots and immutable attempt revisions."""

from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, Field, StrictInt

from dis_os.case_contracts import CaseClaim, DecisionCase, Text
from dis_os.contracts import Contract

MODEL: Literal["openai/gpt-oss-20b"] = "openai/gpt-oss-20b"
Question = Literal["cost", "capacity", "evidence", "reversibility"]


class OptionReview(Contract):
    option: StrictInt
    benefits: tuple[StrictInt, ...]
    risks: tuple[StrictInt, ...]
    assumptions: tuple[StrictInt, ...]


class BAOutput(Contract):
    options: tuple[OptionReview, ...]
    questions: tuple[Question, ...]


class BAInputs(Contract):
    case: DecisionCase
    assumptions: tuple[CaseClaim, ...]


class BAPreviewRequest(Contract):
    expected_case_version: Annotated[StrictInt, Field(ge=1)]


class BAApproval(Contract):
    expected_version: Annotated[StrictInt, Field(ge=1)]
    digest: str
    fictional_data: Literal[True]
    consent_to_groq: Literal[True]
    reason: Text


class BACancel(Contract):
    expected_version: Annotated[StrictInt, Field(ge=1)]
    reason: Text


class BADiagnostics(Contract):
    stage: str = "preconditions"
    envelope_validated: bool = False
    reservation: str | None = None
    dispatch_attempted: bool | None = False
    http_status: int | None = None
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    total_tokens: int | None = None
    prompt_seconds: float | None = None
    completion_seconds: float | None = None
    queue_seconds: float | None = None
    total_seconds: float | None = None
    wall_ms: float | None = None
    failure: str | None = None


class BARecord(Contract):
    audit_event_ids: tuple[UUID, ...] = ()
    schema_version: Literal["groq-ba-1"] = "groq-ba-1"
    id: UUID
    version: int
    case_id: UUID
    actor_id: UUID
    tenant_id: UUID
    workspace_id: UUID
    created_at: AwareDatetime
    approved_at: AwareDatetime | None = None
    finished_at: AwareDatetime | None = None
    inputs: BAInputs
    digest: str
    model: Literal["openai/gpt-oss-20b"] = MODEL
    status: Literal["preview", "pending", "completed", "failed", "cancelled", "interrupted"]
    reason: Text
    output: BAOutput | None = None
    diagnostics: BADiagnostics = BADiagnostics()
    verification: Literal["not_started", "passed", "failed", "interrupted"] = "not_started"
    provider: Literal["groq", "offline_mock"] = "groq"
    timeout_ms: Literal[1000] = 1000
    token_units: Literal[4096] = 4096
    retries: Literal[0] = 0
    factual_support_eligible: Literal[False] = False


class BAHistory(Contract):
    available: bool
    setup_message: str
    records: tuple[BARecord, ...]
