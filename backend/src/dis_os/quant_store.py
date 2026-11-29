"""Scoped process-local quantitative ports/adapters; immutable revision tuples."""

from collections.abc import Iterator, MutableMapping
from contextlib import AbstractContextManager, contextmanager
from threading import RLock
from typing import Protocol
from uuid import UUID

from dis_os.case_store import CaseRepository
from dis_os.contracts import AuditEvent, Principal, Role
from dis_os.policy import can_read
from dis_os.ports import AuditStore
from dis_os.quant_contracts import CalculationResult, QuantitativeInput


class QuantitativeStore(Protocol):
    def transaction(self) -> AbstractContextManager[None]: ...
    def inputs(self, actor: Principal, case_id: UUID) -> tuple[QuantitativeInput, ...]: ...
    def input(
        self, actor: Principal, case_id: UUID, record_id: UUID, version: int | None = None
    ) -> QuantitativeInput | None: ...
    def results(self, actor: Principal, case_id: UUID) -> tuple[CalculationResult, ...]: ...
    def result(
        self, actor: Principal, case_id: UUID, result_id: UUID
    ) -> CalculationResult | None: ...
    def save_input(
        self, actor: Principal, record: QuantitativeInput, event: AuditEvent
    ) -> None: ...
    def save_result(
        self, actor: Principal, result: CalculationResult, event: AuditEvent
    ) -> None: ...


class InMemoryQuantitative:
    def __init__(self, cases: CaseRepository, audit: AuditStore) -> None:
        self.cases, self.audit = cases, audit
        self._lock = RLock()
        self._inputs: MutableMapping[UUID, tuple[QuantitativeInput, ...]] = {}
        self._results: MutableMapping[UUID, CalculationResult] = {}

    @contextmanager
    def transaction(self) -> Iterator[None]:
        with self._lock, self.cases.transaction():
            yield

    def _visible(self, actor: Principal, record: QuantitativeInput) -> bool:
        if self.cases.case(actor, record.case_id) is None or not can_read(actor, record):
            return False
        for ref in record.data.evidence:
            excerpt = self.cases.memory(actor, record.case_id, ref.record_id, ref.version)
            if excerpt is None or excerpt.source_record is None:
                return False
            if (
                self.cases.memory(
                    actor,
                    record.case_id,
                    excerpt.source_record.record_id,
                    excerpt.source_record.version,
                )
                is None
            ):
                return False
        return True

    def inputs(self, actor: Principal, case_id: UUID) -> tuple[QuantitativeInput, ...]:
        with self.transaction():
            return tuple(
                v[-1]
                for v in self._inputs.values()
                if v[-1].case_id == case_id and self._visible(actor, v[-1])
            )

    def input(
        self, actor: Principal, case_id: UUID, record_id: UUID, version: int | None = None
    ) -> QuantitativeInput | None:
        with self.transaction():
            versions = self._inputs.get(record_id)
            if (
                not versions
                or versions[-1].case_id != case_id
                or not self._visible(actor, versions[-1])
            ):
                return None
            record = (
                next((v for v in versions if v.version == version), None)
                if version is not None
                else versions[-1]
            )
            return record if record and self._visible(actor, record) else None

    def results(self, actor: Principal, case_id: UUID) -> tuple[CalculationResult, ...]:
        with self.transaction():
            return tuple(
                r
                for r in self._results.values()
                if r.case_id == case_id
                and self.input(
                    actor, case_id, r.input_reference.record_id, r.input_reference.version
                )
                is not None
            )

    def result(self, actor: Principal, case_id: UUID, result_id: UUID) -> CalculationResult | None:
        with self.transaction():
            result = self._results.get(result_id)
            if (
                result is None
                or result.case_id != case_id
                or self.input(
                    actor, case_id, result.input_reference.record_id, result.input_reference.version
                )
                is None
            ):
                return None
            return result

    def _event(
        self,
        actor: Principal,
        event: AuditEvent,
        case_id: UUID,
        record_id: UUID,
        version: int,
        action: str,
    ) -> None:
        if self.cases.case(actor, case_id) is None or actor.role not in (
            Role.ANALYST,
            Role.STEWARD,
        ):
            raise PermissionError("Quantitative write access denied")
        if (
            event.actor_id != actor.subject_id
            or event.tenant_id != actor.tenant_id
            or event.workspace_id != actor.workspace_id
            or event.case_id != case_id
            or event.resource_id != record_id
            or event.resource_version != version
            or event.action != action
            or event.outcome != "allowed"
            or not event.reason
        ):
            raise ValueError("Audit event does not match the quantitative commit")

    def save_input(self, actor: Principal, record: QuantitativeInput, event: AuditEvent) -> None:
        with self.transaction():
            versions = self._inputs.get(record.id, ())
            self._event(
                actor,
                event,
                record.case_id,
                record.id,
                record.version,
                "quantitative_input_revised" if versions else "quantitative_input_created",
            )
            if record.version != len(versions) + 1:
                raise ValueError("Input version conflict")
            if (
                record.tenant_id != actor.tenant_id
                or record.workspace_id != actor.workspace_id
                or not self._visible(actor, record)
            ):
                raise PermissionError("Input scope/access denied")
            if versions and (
                not self._visible(actor, versions[-1])
                or record.case_id != versions[-1].case_id
                or record.access_class != versions[-1].access_class
            ):
                raise PermissionError("Input access cannot be broadened or replaced")
            if event.id not in record.audit_event_ids:
                raise ValueError("Input must retain its commit event")
            self.audit.append(event)
            self._inputs[record.id] = versions + (record,)

    def save_result(self, actor: Principal, result: CalculationResult, event: AuditEvent) -> None:
        with self.transaction():
            self._event(actor, event, result.case_id, result.id, 1, "calculation_run")
            if result.id in self._results:
                raise ValueError("Calculation results are append-only")
            snapshot = self.input(
                actor,
                result.case_id,
                result.input_reference.record_id,
                result.input_reference.version,
            )
            if (
                snapshot is None
                or snapshot != result.input_snapshot
                or result.tenant_id != actor.tenant_id
                or result.workspace_id != actor.workspace_id
                or result.actor_id != actor.subject_id
            ):
                raise PermissionError("Calculation scope/input snapshot mismatch")
            if result.audit_event_id != event.id or result.created_at != event.occurred_at:
                raise ValueError("Calculation audit identity/time mismatch")
            self.audit.append(event)
            self._results[result.id] = result
