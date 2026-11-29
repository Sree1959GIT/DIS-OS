"""Case-scoped append-only evaluation adapter with atomic demo activation."""

from collections.abc import Iterator, MutableMapping
from contextlib import AbstractContextManager, contextmanager
from threading import RLock
from typing import Protocol
from uuid import UUID

from dis_os.contracts import AuditEvent, Principal, Role
from dis_os.evaluation_contracts import EvaluationRecord
from dis_os.policy import can_read
from dis_os.ports import AuditStore
from dis_os.review_store import ReviewStore


class EvaluationStore(Protocol):
    def transaction(self) -> AbstractContextManager[None]: ...
    def get(self, actor: Principal, case_id: UUID, record_id: UUID) -> EvaluationRecord | None: ...
    def records(self, actor: Principal, case_id: UUID) -> tuple[EvaluationRecord, ...]: ...
    def key(self, actor: Principal, case_id: UUID, key: UUID) -> tuple[str, UUID] | None: ...
    def active(self, actor: Principal, case_id: UUID) -> UUID | None: ...
    def append(
        self,
        actor: Principal,
        record: EvaluationRecord,
        event: AuditEvent,
        key: UUID,
        request_hash: str,
        expected_active: UUID | None = None,
    ) -> None: ...


class InMemoryEvaluations:
    def __init__(self, reviews: ReviewStore, audit: AuditStore) -> None:
        self.reviews, self.audit = reviews, audit
        self._lock = RLock()
        self._records: MutableMapping[UUID, EvaluationRecord] = {}
        self._keys: MutableMapping[tuple[UUID, UUID, UUID, UUID, UUID], tuple[str, UUID]] = {}
        self._active: MutableMapping[tuple[UUID, UUID, UUID], UUID] = {}

    @contextmanager
    def transaction(self) -> Iterator[None]:
        with self._lock, self.reviews.transaction():
            yield

    def scoped(self, actor: Principal, case_id: UUID) -> tuple[UUID, UUID, UUID]:
        return actor.tenant_id, actor.workspace_id, case_id

    def get(self, actor: Principal, case_id: UUID, record_id: UUID) -> EvaluationRecord | None:
        with self.transaction():
            r = self._records.get(record_id)
            return r if r and r.case_id == case_id and can_read(actor, r) else None

    def records(self, actor: Principal, case_id: UUID) -> tuple[EvaluationRecord, ...]:
        with self.transaction():
            return tuple(
                r for r in self._records.values() if r.case_id == case_id and can_read(actor, r)
            )

    def key(self, actor: Principal, case_id: UUID, key: UUID) -> tuple[str, UUID] | None:
        with self.transaction():
            return self._keys.get((*self.scoped(actor, case_id), actor.subject_id, key))

    def active(self, actor: Principal, case_id: UUID) -> UUID | None:
        with self.transaction():
            return self._active.get(self.scoped(actor, case_id))

    def append(
        self,
        actor: Principal,
        record: EvaluationRecord,
        event: AuditEvent,
        key: UUID,
        request_hash: str,
        expected_active: UUID | None = None,
    ) -> None:
        with self.transaction():
            permitted = {
                "pair": (Role.STEWARD,),
                "rating": (Role.ANALYST,),
                "unblind": (Role.STEWARD, Role.AUDITOR),
                "activation": (Role.STEWARD,),
            }.get(record.data.kind, (Role.ANALYST, Role.STEWARD))
            if actor.role not in permitted or not can_read(actor, record):
                raise PermissionError("Evaluation write denied")
            if record.id in self._records or self.key(actor, record.case_id, key):
                raise ValueError("Evaluation records and request keys are append-only")
            if (
                len(self._records) >= 5000
                or sum(r.case_id == record.case_id for r in self._records.values()) >= 500
            ):
                raise ValueError("Demo limit:500 evaluation records per case,5000 per process")
            if (
                record.data.kind == "activation"
                and self.active(actor, record.case_id) != expected_active
            ):
                raise ValueError("Active configuration changed; reapprove exact current state")
            if (
                event.actor_id,
                event.tenant_id,
                event.workspace_id,
                event.case_id,
                event.resource_id,
                event.resource_version,
                event.reason,
                event.occurred_at,
                event.outcome,
                event.action,
            ) != (
                actor.subject_id,
                record.tenant_id,
                record.workspace_id,
                record.case_id,
                record.id,
                1,
                record.reason,
                record.freshness.created_at,
                "allowed",
                "evaluation_written",
            ):
                raise ValueError("Evaluation/audit binding mismatch")
            if (
                record.audit_event_ids != (event.id,)
                or record.owner_id != actor.subject_id
                or event.policy_version != "business-1.6"
            ):
                raise ValueError("Evaluation owner/audit mismatch")
            self.audit.append(event)
            self._records[record.id] = record
            self._keys[(*self.scoped(actor, record.case_id), actor.subject_id, key)] = (
                request_hash,
                record.id,
            )
            if record.data.kind == "activation":
                self._active[self.scoped(actor, record.case_id)] = record.id
