"""Typed, immutable pre-execution records in memory or the existing SQLite UoW."""

from collections.abc import MutableMapping
from uuid import UUID

from dis_os.advisor_contracts import AdvisorPlan
from dis_os.contracts import AuditEvent, Principal
from dis_os.ports import AuditStore
from dis_os.sqlite_storage import Database, StateMap

type RequestScope = tuple[UUID, UUID, UUID, UUID]
type SavedRequest = tuple[str, UUID, int]


class AdvisorStore:
    def __init__(self, audit: AuditStore, db: Database | None = None) -> None:
        self.audit, self.db = audit, db
        self.records: MutableMapping[tuple[UUID, int], AdvisorPlan] = (
            StateMap(db, "advisor_plan_versions_1", tuple[UUID, int], AdvisorPlan, immutable=True)
            if db
            else {}
        )
        self.requests: MutableMapping[RequestScope, SavedRequest] = (
            StateMap(db, "advisor_plan_requests_1", RequestScope, SavedRequest, immutable=True)
            if db
            else {}
        )
        tuple(self.records.items())
        tuple(self.requests.items())

    @staticmethod
    def visible(actor: Principal, record: AdvisorPlan) -> bool:
        actor.ensure_current()
        return (
            actor.tenant_id == record.tenant_id
            and actor.workspace_id == record.workspace_id
            and actor.role in record.allowed_roles
        )

    def get(self, actor: Principal, plan: UUID, version: int | None = None) -> AdvisorPlan | None:
        versions = [v for (key, _), v in self.records.items() if key == plan]
        current = max(versions, key=lambda v: v.version, default=None)
        record = (
            next((v for v in versions if v.version == version), None)
            if version
            else max(versions, key=lambda v: v.version, default=None)
        )
        return (
            record
            if record and current and self.visible(actor, current) and self.visible(actor, record)
            else None
        )

    def latest(self, actor: Principal) -> tuple[AdvisorPlan, ...]:
        by_id: dict[UUID, AdvisorPlan] = {}
        for record in self.records.values():
            if record.id not in by_id or by_id[record.id].version < record.version:
                by_id[record.id] = record
        return tuple(record for record in by_id.values() if self.visible(actor, record))

    def commit(
        self,
        actor: Principal,
        record: AdvisorPlan,
        event: AuditEvent,
        request: UUID,
        digest: str,
    ) -> None:
        actor.ensure_current()
        key = (actor.tenant_id, actor.workspace_id, actor.subject_id, request)
        previous = self.get(actor, record.id)
        if record.version != (previous.version + 1 if previous else 1):
            raise ValueError("Plan version conflict")
        if record.version > 20 or len(self.records) >= 1000:
            raise ValueError("Local planning capacity reached; no work was executed")
        if key in self.requests or (record.id, record.version) in self.records:
            raise ValueError("Planning request already committed")
        if (
            event.resource_id != record.id
            or event.resource_version != record.version
            or event.actor_id != actor.subject_id
            or event.tenant_id != actor.tenant_id
            or event.workspace_id != actor.workspace_id
            or event.case_id is not None
            or event.outcome != "allowed"
            or event.id != record.audit_event_id
        ):
            raise ValueError("Planning audit binding mismatch")
        if self.db:
            # Caller holds the shared case/database transaction, including auth guard.
            self.records[(record.id, record.version)] = record
            self.requests[key] = (digest, record.id, record.version)
            self.audit.append(event)
            actor.ensure_current()
        else:
            # Stage all fallible allocations before required audit. No accepted
            # business state/key is published when the audit append fails.
            records = dict(self.records) | {(record.id, record.version): record}
            requests = dict(self.requests) | {key: (digest, record.id, record.version)}
            self.audit.append(event)
            self.records, self.requests = records, requests
