"""Scoped append-only commitment adapter. Storage follows the configured adapter."""

from collections.abc import Iterator, MutableMapping
from contextlib import AbstractContextManager, contextmanager
from threading import RLock
from typing import Protocol
from uuid import UUID

from dis_os.contracts import AuditEvent, EvidenceReference, Principal, Role
from dis_os.council_store import CouncilStore
from dis_os.council_verifier import execution_status
from dis_os.decision_contracts import (
    ComparisonRecord,
    DecisionRecord,
    ForecastRecord,
    SelectionRecord,
    assemble_lineage,
)
from dis_os.policy import can_read
from dis_os.ports import AuditStore


class DecisionStore(Protocol):
    def transaction(self) -> AbstractContextManager[None]: ...
    def get(self, actor: Principal, case_id: UUID, record_id: UUID) -> DecisionRecord | None: ...
    def records(self, actor: Principal, case_id: UUID) -> tuple[DecisionRecord, ...]: ...
    def is_current_selection(self, actor: Principal, case_id: UUID, record_id: UUID) -> bool: ...
    def latest_selection(self, actor: Principal, case_id: UUID) -> SelectionRecord | None: ...
    def key(self, actor: Principal, case_id: UUID, key: UUID) -> tuple[str, UUID] | None: ...
    def append(
        self, actor: Principal, record: DecisionRecord, event: AuditEvent, key: UUID, digest: str
    ) -> None: ...


class InMemoryDecisions:
    def __init__(self, council: CouncilStore, audit: AuditStore) -> None:
        self.council = council
        self.audit = audit
        self._lock = RLock()
        self._records: MutableMapping[UUID, DecisionRecord] = {}
        self._keys: MutableMapping[tuple[UUID, UUID, UUID, UUID, UUID], tuple[str, UUID]] = {}

    @contextmanager
    def transaction(self) -> Iterator[None]:
        # Decision -> council -> quantitative -> case -> audit. No reverse calls.
        with self._lock, self.council.transaction():
            yield

    def _key(
        self, actor: Principal, case_id: UUID, key: UUID
    ) -> tuple[UUID, UUID, UUID, UUID, UUID]:
        return actor.tenant_id, actor.workspace_id, case_id, actor.subject_id, key

    def key(self, actor: Principal, case_id: UUID, key: UUID) -> tuple[str, UUID] | None:
        with self.transaction():
            return self._keys.get(self._key(actor, case_id, key))

    def get(self, actor: Principal, case_id: UUID, record_id: UUID) -> DecisionRecord | None:
        with self.transaction():
            record = self._records.get(record_id)
            if record is None or record.case_id != case_id or not can_read(actor, record):
                return None
            # The full snapshot is authorized again by the service before disclosure.
            return record

    def records(self, actor: Principal, case_id: UUID) -> tuple[DecisionRecord, ...]:
        with self.transaction():
            return tuple(
                r for r in self._records.values() if r.case_id == case_id and can_read(actor, r)
            )

    def is_current_selection(self, actor: Principal, case_id: UUID, record_id: UUID) -> bool:
        with self.transaction():
            # Do not fall back to an older visible choice when the latest is hidden.
            latest = next(
                (
                    r
                    for r in reversed(tuple(self._records.values()))
                    if isinstance(r, SelectionRecord)
                    and r.case_id == case_id
                    and r.tenant_id == actor.tenant_id
                    and r.workspace_id == actor.workspace_id
                ),
                None,
            )
            return latest is not None and latest.id == record_id and can_read(actor, latest)

    def latest_selection(self, actor: Principal, case_id: UUID) -> SelectionRecord | None:
        with self.transaction():
            latest = next(
                (
                    r
                    for r in reversed(tuple(self._records.values()))
                    if isinstance(r, SelectionRecord)
                    and r.case_id == case_id
                    and r.tenant_id == actor.tenant_id
                    and r.workspace_id == actor.workspace_id
                ),
                None,
            )
            if latest is not None and not can_read(actor, latest):
                raise PermissionError("Selection unavailable")
            return latest

    def append(
        self, actor: Principal, record: DecisionRecord, event: AuditEvent, key: UUID, digest: str
    ) -> None:
        with self.transaction():
            if actor.role not in (Role.ANALYST, Role.STEWARD) or not can_read(actor, record):
                raise PermissionError("Commitment write denied")
            if record.id in self._records or self.key(actor, record.case_id, key):
                raise ValueError("Commitments and idempotency keys are append-only")
            run = self.council.state(actor, record.case_id, record.lineage.council_run.record_id)
            if (
                run is None
                or execution_status(run.record) != "passed"
                or record.lineage != assemble_lineage(run.record)
            ):
                raise ValueError(
                    "Commitment must bind a completed council and exact snapshot lineage"
                )
            if (
                len(self._records) >= 1000
                or len([r for r in self._records.values() if r.case_id == record.case_id]) >= 200
            ):
                raise ValueError("Demo limit: 200 commitments per case and 1000 per process")
            action = {
                "comparison": "comparison_committed",
                "selection": "decision_selected",
                "forecast": "forecast_committed",
            }[record.kind]
            if (
                event.action != action
                or event.actor_id != actor.subject_id
                or event.tenant_id != record.tenant_id
                or event.workspace_id != record.workspace_id
                or event.case_id != record.case_id
                or event.resource_id != record.id
                or event.resource_version != 1
                or event.outcome != "allowed"
                or event.policy_version != "business-1.4"
                or event.reason != record.reason
                or record.owner_id != actor.subject_id
                or record.audit_event_ids != (event.id,)
                or record.freshness.created_at != event.occurred_at
                or record.lineage.case.record_id != record.case_id
            ):
                raise ValueError("Commitment/audit binding mismatch")
            if isinstance(record, ComparisonRecord):
                if record.snapshot != run.record.team.snapshot:
                    raise ValueError("Comparison must retain the approved snapshot verbatim")
                if (
                    record.council_status != run.record.status
                    or record.coverage_limitations
                    != tuple(
                        f"Round {a.round_number}: {a.specialist} {a.status}"
                        for a in run.record.activities
                        if a.status != "completed"
                    )
                ):
                    raise ValueError("Comparison must retain original partial-coverage limitations")
                if record.previous_comparison is not None:
                    previous = self.get(actor, record.case_id, record.previous_comparison.record_id)
                    if (
                        not isinstance(previous, ComparisonRecord)
                        or previous.version != record.previous_comparison.version
                    ):
                        raise ValueError("Exact previous comparison is unavailable")
                if (
                    record.snapshot.case.id != record.case_id
                    or record.snapshot.case.version != record.lineage.case.version
                    or record.snapshot.case.tenant_id != actor.tenant_id
                    or record.snapshot.case.workspace_id != actor.workspace_id
                ):
                    raise ValueError("Comparison snapshot scope/version mismatch")
            else:
                parent = self.get(actor, record.case_id, record.comparison.record_id)
                if (
                    not isinstance(parent, ComparisonRecord)
                    or record.comparison.version != parent.version
                    or record.lineage != parent.lineage
                ):
                    raise ValueError("Commitment parent lineage mismatch")
                if isinstance(record, ForecastRecord):
                    selection = self.get(actor, record.case_id, record.selection.record_id)
                    if (
                        not isinstance(selection, SelectionRecord)
                        or selection.comparison != record.comparison
                        or record.selection.version != selection.version
                    ):
                        raise ValueError("Forecast must bind its exact selection and comparison")
                    if record.previous_forecast:
                        previous = self.get(
                            actor, record.case_id, record.previous_forecast.record_id
                        )
                        if (
                            not isinstance(previous, ForecastRecord)
                            or previous.version != record.previous_forecast.version
                            or not set(record.allowed_roles) <= set(previous.allowed_roles)
                        ):
                            raise ValueError(
                                "Forecast revision must retain exact authorized predecessor"
                            )
                elif record.previous_selection:
                    previous_selection = self.latest_selection(actor, record.case_id)
                    if previous_selection is None or record.previous_selection != EvidenceReference(
                        record_id=previous_selection.id, version=previous_selection.version
                    ):
                        raise ValueError("Selection must bind its exact predecessor")
            self.audit.append(event)
            self._records[record.id] = record
            self._keys[self._key(actor, record.case_id, key)] = digest, record.id
