"""Tenant/workspace/case-scoped adapter with immutable revision histories."""

from collections.abc import Iterator, MutableMapping
from contextlib import AbstractContextManager, contextmanager
from datetime import datetime
from threading import RLock
from typing import Protocol
from uuid import UUID

from dis_os.case_contracts import CaseClaim, CaseMemory, DecisionCase
from dis_os.contracts import AuditEvent, ClaimEvidenceChange, Principal, Role
from dis_os.policy import can_read
from dis_os.ports import AuditStore


def case_visible(actor: Principal, case: DecisionCase) -> bool:
    actor.ensure_current()
    return (
        actor.tenant_id == case.tenant_id
        and actor.workspace_id == case.workspace_id
        and actor.role in case.allowed_roles
    )


class CaseRepository(Protocol):
    def transaction(self) -> AbstractContextManager[None]: ...
    def cases(self, actor: Principal) -> tuple[DecisionCase, ...]: ...
    def case(self, actor: Principal, case_id: UUID) -> DecisionCase | None: ...
    def case_at(
        self, actor: Principal, case_id: UUID, cutoff: datetime, version: int | None = None
    ) -> DecisionCase | None: ...
    def memories(self, actor: Principal, case_id: UUID) -> tuple[CaseMemory, ...]: ...
    def memory(
        self, actor: Principal, case_id: UUID, record_id: UUID, version: int | None = None
    ) -> CaseMemory | None: ...
    def claims(self, actor: Principal, case_id: UUID) -> tuple[CaseClaim, ...]: ...
    def claim(self, actor: Principal, case_id: UUID, claim_id: UUID) -> CaseClaim | None: ...
    def save_case(self, actor: Principal, case: DecisionCase, event: AuditEvent) -> None: ...
    def save_memory(self, actor: Principal, record: CaseMemory, event: AuditEvent) -> None: ...
    def save_claim(self, actor: Principal, claim: CaseClaim, event: AuditEvent) -> None: ...


class InMemoryCases:
    def __init__(self, audit: AuditStore) -> None:
        self._audit = audit
        self._lock = RLock()
        self._cases: MutableMapping[UUID, tuple[DecisionCase, ...]] = {}
        self._memory: MutableMapping[UUID, tuple[CaseMemory, ...]] = {}
        self._claims: MutableMapping[UUID, tuple[CaseClaim, ...]] = {}

    @contextmanager
    def transaction(self) -> Iterator[None]:
        # Shared audit lock ensures audit readers cannot observe half a commit.
        with self._lock, self._audit.transaction():
            yield

    def cases(self, actor: Principal) -> tuple[DecisionCase, ...]:
        with self.transaction():
            return tuple(v[-1] for v in self._cases.values() if case_visible(actor, v[-1]))

    def case(self, actor: Principal, case_id: UUID) -> DecisionCase | None:
        with self.transaction():
            versions = self._cases.get(case_id)
            return versions[-1] if versions and case_visible(actor, versions[-1]) else None

    def case_at(
        self, actor: Principal, case_id: UUID, cutoff: datetime, version: int | None = None
    ) -> DecisionCase | None:
        with self.transaction():
            if self.case(actor, case_id) is None:
                return None
            historical = next(
                (
                    v
                    for v in reversed(self._cases[case_id])
                    if v.updated_at <= cutoff and (version is None or v.version == version)
                ),
                None,
            )
            return historical if historical and case_visible(actor, historical) else None

    def memories(self, actor: Principal, case_id: UUID) -> tuple[CaseMemory, ...]:
        with self.transaction():
            if self.case(actor, case_id) is None:
                return ()
            return tuple(
                v[-1]
                for v in self._memory.values()
                if v[-1].case_id == case_id and can_read(actor, v[-1])
            )

    def memory(
        self, actor: Principal, case_id: UUID, record_id: UUID, version: int | None = None
    ) -> CaseMemory | None:
        with self.transaction():
            if self.case(actor, case_id) is None:
                return None
            versions = self._memory.get(record_id)
            if not versions or versions[-1].case_id != case_id or not can_read(actor, versions[-1]):
                return None
            record = (
                next((r for r in versions if r.version == version), None)
                if version
                else versions[-1]
            )
            return record if record and can_read(actor, record) else None

    def claims(self, actor: Principal, case_id: UUID) -> tuple[CaseClaim, ...]:
        with self.transaction():
            if self.case(actor, case_id) is None:
                return ()
            return tuple(
                v[-1]
                for v in self._claims.values()
                if v[-1].case_id == case_id
                and all(
                    self.memory(actor, case_id, ref.record_id, ref.version) is not None
                    for ref in v[-1].evidence
                )
            )

    def claim(self, actor: Principal, case_id: UUID, claim_id: UUID) -> CaseClaim | None:
        return next((c for c in self.claims(actor, case_id) if c.id == claim_id), None)

    def _write_allowed(self, actor: Principal, tenant: UUID, workspace: UUID) -> None:
        if (
            actor.tenant_id != tenant
            or actor.workspace_id != workspace
            or actor.role not in (Role.ANALYST, Role.STEWARD)
        ):
            raise PermissionError("Write access denied")

    def _event_matches(
        self, actor: Principal, event: AuditEvent, case_id: UUID, resource_id: UUID, version: int
    ) -> None:
        if (
            event.actor_id != actor.subject_id
            or event.tenant_id != actor.tenant_id
            or event.workspace_id != actor.workspace_id
            or event.case_id != case_id
            or event.resource_id != resource_id
            or event.resource_version != version
            or event.outcome != "allowed"
            or not event.reason
        ):
            raise ValueError("Audit event does not match the resource commit")

    def save_case(self, actor: Principal, case: DecisionCase, event: AuditEvent) -> None:
        with self.transaction():
            self._write_allowed(actor, case.tenant_id, case.workspace_id)
            versions = self._cases.get(case.id, ())
            if versions and not case_visible(actor, versions[-1]):
                raise PermissionError("Case access denied")
            if case.version != len(versions) + 1:
                raise ValueError("Version conflict")
            self._event_matches(actor, event, case.id, case.id, case.version)
            self._audit.append(event)
            self._cases[case.id] = versions + (case,)

    def save_memory(self, actor: Principal, record: CaseMemory, event: AuditEvent) -> None:
        with self.transaction():
            self._write_allowed(actor, record.tenant_id, record.workspace_id)
            if self.case(actor, record.case_id) is None or not can_read(actor, record):
                raise PermissionError("Record access denied")
            versions = self._memory.get(record.id, ())
            if versions and (
                versions[-1].case_id != record.case_id or not can_read(actor, versions[-1])
            ):
                raise PermissionError("Record access denied")
            if record.version != len(versions) + 1:
                raise ValueError("Version conflict")
            self._event_matches(actor, event, record.case_id, record.id, record.version)
            self._audit.append(event)
            self._memory[record.id] = versions + (record,)

    def save_claim(self, actor: Principal, claim: CaseClaim, event: AuditEvent) -> None:
        with self.transaction():
            self._write_allowed(actor, claim.tenant_id, claim.workspace_id)
            if self.case(actor, claim.case_id) is None:
                raise PermissionError("Case access denied")
            versions = self._claims.get(claim.id, ())
            if versions and versions[-1].case_id != claim.case_id:
                raise PermissionError("Claim access denied")
            if claim.version != len(versions) + 1:
                raise ValueError("Version conflict")
            expected_change = (
                ClaimEvidenceChange(previous=versions[-1].evidence, replacement=claim.evidence)
                if versions and versions[-1].evidence != claim.evidence
                else None
            )
            if event.evidence_change != expected_change:
                raise ValueError("Audit evidence change does not match the claim commit")
            self._event_matches(actor, event, claim.case_id, claim.id, claim.version)
            self._audit.append(event)
            self._claims[claim.id] = versions + (claim,)
