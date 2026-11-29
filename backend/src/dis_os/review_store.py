"""Scoped, append-only Stage4B adapter; shared lock order and atomic audit binding."""

from collections.abc import Iterator, MutableMapping
from contextlib import AbstractContextManager, contextmanager
from threading import RLock
from typing import Literal, Protocol
from uuid import UUID

from dis_os.contracts import AuditAction, AuditEvent, EvidenceReference, Principal, Role
from dis_os.decision_contracts import SelectionRecord
from dis_os.decision_store import DecisionStore
from dis_os.policy import can_read
from dis_os.ports import AuditStore
from dis_os.review_contracts import (
    MilestoneCheckin,
    OutcomeObservation,
    ReviewRecord,
    RoadmapAction,
    RoadmapRecord,
)

ZERO_REVISION = UUID(int=0)
TailKind = Literal["roadmap", "roadmap_action", "outcome_observation", "milestone_checkin"]


def review_action(record: ReviewRecord) -> AuditAction:
    if isinstance(record, RoadmapRecord):
        return "roadmap_drafted"
    if isinstance(record, RoadmapAction):
        if record.action == "confirm":
            return "roadmap_confirmed"
        return "roadmap_approved" if record.action == "approve" else "roadmap_reconsidered"
    return "milestone_checked_in" if isinstance(record, MilestoneCheckin) else "outcome_observed"


class ReviewStore(Protocol):
    def transaction(self) -> AbstractContextManager[None]: ...
    def revision(self, actor: Principal, case_id: UUID) -> UUID: ...
    def get(self, actor: Principal, case_id: UUID, record_id: UUID) -> ReviewRecord | None: ...
    def records(self, actor: Principal, case_id: UUID) -> tuple[ReviewRecord, ...]: ...
    def tail(
        self,
        actor: Principal,
        case_id: UUID,
        kind: TailKind,
        parent: UUID,
        milestone: str | None = None,
    ) -> EvidenceReference | None: ...
    def key(self, actor: Principal, case_id: UUID, key: UUID) -> tuple[str, UUID] | None: ...
    def append(
        self,
        actor: Principal,
        record: ReviewRecord,
        event: AuditEvent,
        key: UUID,
        digest: str,
        expected_revision: UUID,
    ) -> None: ...


class InMemoryReviews:
    def __init__(self, decisions: DecisionStore, audit: AuditStore) -> None:
        self.decisions, self.audit = decisions, audit
        self._lock = RLock()
        self._records: MutableMapping[UUID, ReviewRecord] = {}
        self._revisions: MutableMapping[tuple[UUID, UUID, UUID], UUID] = {}
        self._keys: MutableMapping[tuple[UUID, UUID, UUID, UUID, UUID], tuple[str, UUID]] = {}

    @contextmanager
    def transaction(self) -> Iterator[None]:
        with self._lock, self.decisions.transaction():
            yield

    def scope(self, actor: Principal, case_id: UUID) -> tuple[UUID, UUID, UUID]:
        return actor.tenant_id, actor.workspace_id, case_id

    def revision(self, actor: Principal, case_id: UUID) -> UUID:
        with self.transaction():
            return self._revisions.get(self.scope(actor, case_id), ZERO_REVISION)

    def key(self, actor: Principal, case_id: UUID, key: UUID) -> tuple[str, UUID] | None:
        with self.transaction():
            return self._keys.get((*self.scope(actor, case_id), actor.subject_id, key))

    def get(self, actor: Principal, case_id: UUID, record_id: UUID) -> ReviewRecord | None:
        with self.transaction():
            record = self._records.get(record_id)
            return (
                record
                if record is not None and record.case_id == case_id and can_read(actor, record)
                else None
            )

    def records(self, actor: Principal, case_id: UUID) -> tuple[ReviewRecord, ...]:
        with self.transaction():
            return tuple(
                r for r in self._records.values() if r.case_id == case_id and can_read(actor, r)
            )

    def tail(
        self,
        actor: Principal,
        case_id: UUID,
        kind: TailKind,
        parent: UUID,
        milestone: str | None = None,
    ) -> EvidenceReference | None:
        with self.transaction():
            for r in reversed(tuple(self._records.values())):
                if (
                    self.scope(actor, case_id) != (r.tenant_id, r.workspace_id, r.case_id)
                    or r.kind != kind
                ):
                    continue
                matches = (
                    (
                        isinstance(r, RoadmapRecord)
                        and (r.root_id == parent or r.selection.record_id == parent)
                    )
                    or (isinstance(r, RoadmapAction) and r.plan.record_id == parent)
                    or (isinstance(r, OutcomeObservation) and r.data.forecast.record_id == parent)
                    or (
                        isinstance(r, MilestoneCheckin)
                        and r.plan.record_id == parent
                        and r.data.milestone == milestone
                    )
                )
                if matches:
                    # Internal state lookup; services must authorize this exact target.
                    return EvidenceReference(record_id=r.id, version=1)
            return None

    def append(
        self,
        actor: Principal,
        record: ReviewRecord,
        event: AuditEvent,
        key: UUID,
        digest: str,
        expected_revision: UUID,
    ) -> None:
        with self.transaction():
            if actor.role not in (Role.ANALYST, Role.STEWARD) or not can_read(actor, record):
                raise PermissionError("Review write denied")
            if (
                expected_revision != self.revision(actor, record.case_id)
                or record.revision == expected_revision
            ):
                raise ValueError("Review revision conflict")
            if record.id in self._records or self.key(actor, record.case_id, key):
                raise ValueError("Review records and idempotency keys are append-only")
            if (
                len(self._records) >= 2000
                or sum(r.case_id == record.case_id for r in self._records.values()) >= 300
            ):
                raise ValueError("Demo limit:300 workflow records per case and2000 per process")
            parent = self.decisions.get(actor, record.case_id, record.selection.record_id)
            if (
                not isinstance(parent, SelectionRecord)
                or record.selection.version != parent.version
                or record.comparison != parent.comparison
                or record.lineage != parent.lineage
                or not set(record.allowed_roles) <= set(parent.allowed_roles)
            ):
                raise ValueError("Review must retain exact authorized selection/comparison lineage")
            if isinstance(record, (RoadmapAction, MilestoneCheckin)):
                plan = self.get(actor, record.case_id, record.plan.record_id)
                if (
                    not isinstance(plan, RoadmapRecord)
                    or record.plan.version != plan.version
                    or record.selection != plan.selection
                ):
                    raise ValueError("Exact roadmap parent mismatch")
            if isinstance(record, RoadmapRecord) and record.previous_plan:
                previous = self.get(actor, record.case_id, record.previous_plan.record_id)
                if (
                    not isinstance(previous, RoadmapRecord)
                    or previous.version != record.previous_plan.version
                    or previous.root_id != record.root_id
                    or previous.selection != record.selection
                ):
                    raise ValueError("Exact roadmap predecessor mismatch")
            if (
                event.action != review_action(record)
                or event.actor_id != actor.subject_id
                or event.tenant_id != record.tenant_id
                or event.workspace_id != record.workspace_id
                or event.case_id != record.case_id
                or event.resource_id != record.id
                or event.resource_version != 1
                or event.outcome != "allowed"
                or event.policy_version != "business-1.5"
                or event.reason != record.reason
                or record.owner_id != actor.subject_id
                or record.audit_event_ids != (event.id,)
                or record.freshness.created_at != event.occurred_at
            ):
                raise ValueError("Review/audit binding mismatch")
            self.audit.append(event)
            self._records[record.id] = record
            self._keys[(*self.scope(actor, record.case_id), actor.subject_id, key)] = (
                digest,
                record.id,
            )
            self._revisions[self.scope(actor, record.case_id)] = record.revision
