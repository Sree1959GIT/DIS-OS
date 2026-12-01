"""Scoped in-memory council port; immutable plans/snapshots and append-only events."""

import asyncio
from collections.abc import Iterator, MutableMapping, MutableSet
from contextlib import AbstractContextManager, contextmanager
from dataclasses import dataclass, field
from datetime import datetime
from threading import RLock
from typing import Protocol
from uuid import UUID, uuid4

from dis_os.case_store import CaseRepository
from dis_os.contracts import AuditEvent, Principal, Role
from dis_os.council_contracts import (
    CouncilEvent,
    CouncilRun,
    Specialist,
    SpecialistOutput,
    TeamPlan,
    VerificationIssue,
)
from dis_os.ports import AuditStore
from dis_os.quant_store import QuantitativeStore

TERMINAL = frozenset(
    {"completed", "partial", "blocked", "failed", "cancelled", "timed_out", "budget_exhausted"}
)


@dataclass
class RunState:
    record: CouncilRun
    cancellation: asyncio.Event = field(default_factory=asyncio.Event)
    candidates: MutableMapping[Specialist, SpecialistOutput] = field(default_factory=dict)
    reserved_tokens: int = 0
    reserved_cost: int = 0
    issues: tuple[VerificationIssue, ...] = ()


class CouncilStore(Protocol):
    def transaction(self) -> AbstractContextManager[None]: ...
    def plans(self, actor: Principal, case_id: UUID) -> tuple[TeamPlan, ...]: ...
    def plan(
        self, actor: Principal, case_id: UUID, plan_id: UUID, version: int | None = None
    ) -> TeamPlan | None: ...
    def save_plan(self, actor: Principal, plan: TeamPlan, event: AuditEvent) -> None: ...
    def states(self, actor: Principal, case_id: UUID) -> tuple[RunState, ...]: ...
    def state(self, actor: Principal, case_id: UUID, run_id: UUID) -> RunState | None: ...
    def key(self, actor: Principal, case_id: UUID, key: UUID) -> tuple[str, UUID] | None: ...
    def approved(self, plan: TeamPlan) -> bool: ...
    def insert(
        self, actor: Principal, state: RunState, event: AuditEvent, key: UUID, digest: str
    ) -> None: ...
    def update(self, actor: Principal, record: CouncilRun, event: AuditEvent) -> None: ...
    def active(self) -> int: ...
    def interrupt_authorization(self, run_id: UUID, at: datetime) -> None: ...


class InMemoryCouncil:
    def __init__(
        self, cases: CaseRepository, quantitative: QuantitativeStore, audit: AuditStore
    ) -> None:
        self.cases, self.quantitative, self.audit = cases, quantitative, audit
        self._lock = RLock()
        self._plans: MutableMapping[UUID, tuple[TeamPlan, ...]] = {}
        self._runs: MutableMapping[UUID, RunState] = {}
        self._keys: MutableMapping[tuple[UUID, UUID, UUID, UUID, UUID], tuple[str, UUID]] = {}
        self._approved: MutableSet[tuple[UUID, int]] = set()

    def interrupt_authorization(self, run_id: UUID, at: datetime) -> None:
        # Internal scheduler capability: terminalize an existing run only. No
        # caller-provided scope/content/actor and no release of provider output.
        with self.transaction():
            state = self._runs[run_id]
            old = state.record
            if old.status in TERMINAL:
                return
            message = (
                "Session access ended; work interrupted; outputs withheld; accepted writes remain"
            )
            event = AuditEvent(
                id=uuid4(),
                tenant_id=old.tenant_id,
                workspace_id=old.workspace_id,
                actor_id=UUID(int=9000),
                occurred_at=at,
                action="council_run_finished",
                resource_id=old.id,
                resource_version=old.version + 1,
                case_id=old.case_id,
                outcome="allowed",
                reason=message,
                policy_version="local-storage-1",
            )
            self.audit.append(event)
            state.record = old.model_copy(
                update={
                    "version": old.version + 1,
                    "status": "blocked",
                    "finished_at": at,
                    "outputs": (),
                    "advisor": None,
                    "round_results": (),
                    "verification": None,
                    "verification_status": "interrupted",
                    "activities": tuple(
                        a.model_copy(
                            update={
                                "status": "interrupted" if a.attempts else "cancelled",
                                "message": message,
                            }
                        )
                        if a.status in {"queued", "running", "retrying"}
                        else a
                        for a in old.activities
                    ),
                    "events": old.events
                    + (
                        CouncilEvent(
                            sequence=len(old.events) + 1,
                            occurred_at=at,
                            status="interrupted",
                            message=message,
                            audit_event_id=event.id,
                        ),
                    ),
                }
            )
            state.cancellation.set()

    @contextmanager
    def transaction(self) -> Iterator[None]:
        # Quantitative -> case -> audit is the established adapter lock order.
        with self._lock, self.quantitative.transaction():
            yield

    def _visible(self, actor: Principal, plan: TeamPlan) -> bool:
        return (
            self.cases.case(actor, plan.case_id) is not None
            and actor.tenant_id == plan.tenant_id
            and actor.workspace_id == plan.workspace_id
            and actor.role in plan.snapshot.case.allowed_roles
        )

    def plans(self, actor: Principal, case_id: UUID) -> tuple[TeamPlan, ...]:
        with self.transaction():
            return tuple(
                p[-1]
                for p in self._plans.values()
                if p[-1].case_id == case_id and self._visible(actor, p[-1])
            )

    def plan(
        self, actor: Principal, case_id: UUID, plan_id: UUID, version: int | None = None
    ) -> TeamPlan | None:
        with self.transaction():
            versions = self._plans.get(plan_id, ())
            if (
                not versions
                or versions[-1].case_id != case_id
                or not self._visible(actor, versions[-1])
            ):
                return None
            plan = (
                next((p for p in versions if p.version == version), None)
                if version
                else versions[-1]
            )
            return plan if plan and self._visible(actor, plan) else None

    def _event(
        self, actor: Principal, plan: TeamPlan, resource: UUID, version: int, event: AuditEvent
    ) -> None:
        if not self._visible(actor, plan) or actor.role not in (Role.ANALYST, Role.STEWARD):
            raise PermissionError("Council write access denied")
        if (
            event.actor_id != actor.subject_id
            or event.tenant_id != actor.tenant_id
            or event.workspace_id != actor.workspace_id
            or event.case_id != plan.case_id
            or event.resource_id != resource
            or event.resource_version != version
            or event.outcome != "allowed"
            or not event.reason
            or event.policy_version != "business-1.3"
        ):
            raise ValueError("Council audit binding mismatch")

    def save_plan(self, actor: Principal, plan: TeamPlan, event: AuditEvent) -> None:
        with self.transaction():
            versions = self._plans.get(plan.id, ())
            if not versions and len(self._plans) >= 100:
                raise ValueError("Local council proposal capacity reached")
            self._event(actor, plan, plan.id, plan.version, event)
            expected_action = "council_team_revised" if versions else "council_team_proposed"
            if (
                event.action != expected_action
                or plan.reason != event.reason
                or len(versions) >= 20
            ):
                raise ValueError("Plan action/reason/version bound mismatch")
            if plan.version != len(versions) + 1 or (
                versions and plan.snapshot != versions[-1].snapshot
            ):
                raise ValueError("Plan version/snapshot mismatch")
            if plan.audit_event_id != event.id:
                raise ValueError("Plan must retain its audit event")
            if versions and any(
                getattr(plan, key) != getattr(versions[-1], key)
                for key in (
                    "tenant_id",
                    "workspace_id",
                    "case_id",
                    "owner_id",
                    "created_at",
                    "previous_run_id",
                )
            ):
                raise ValueError("Plan identity cannot change")
            self.audit.append(event)
            self._plans[plan.id] = versions + (plan,)

    def states(self, actor: Principal, case_id: UUID) -> tuple[RunState, ...]:
        with self.transaction():
            return tuple(
                s
                for s in self._runs.values()
                if s.record.case_id == case_id and self._visible(actor, s.record.team)
            )

    def state(self, actor: Principal, case_id: UUID, run_id: UUID) -> RunState | None:
        with self.transaction():
            s = self._runs.get(run_id)
            return (
                s
                if s and s.record.case_id == case_id and self._visible(actor, s.record.team)
                else None
            )

    def _key(
        self, actor: Principal, case_id: UUID, key: UUID
    ) -> tuple[UUID, UUID, UUID, UUID, UUID]:
        return actor.tenant_id, actor.workspace_id, case_id, actor.subject_id, key

    def key(self, actor: Principal, case_id: UUID, key: UUID) -> tuple[str, UUID] | None:
        with self.transaction():
            return self._keys.get(self._key(actor, case_id, key))

    def approved(self, plan: TeamPlan) -> bool:
        return (plan.id, plan.version) in self._approved

    def active(self) -> int:
        return sum(s.record.status not in TERMINAL for s in self._runs.values())

    def insert(
        self, actor: Principal, state: RunState, event: AuditEvent, key: UUID, digest: str
    ) -> None:
        with self.transaction():
            r = state.record
            self._event(actor, r.team, r.id, 1, event)
            if event.action != "council_run_started" or r.reason != event.reason:
                raise ValueError("Run start action/reason mismatch")
            if r.id in self._runs or self.key(actor, r.case_id, key) or self.approved(r.team):
                raise ValueError("Duplicate council approval")
            if self.plan(actor, r.case_id, r.team.id, r.team.version) != r.team or r.version != 1:
                raise ValueError("Run must bind a retained team version")
            if (
                r.actor_id != actor.subject_id
                or len(r.events) != 1
                or r.events[0].audit_event_id != event.id
                or r.created_at != event.occurred_at
            ):
                raise ValueError("Run must retain its start event, actor and time")
            if len(self._runs) >= 100 or self.active() >= 2:
                raise ValueError("Local council run capacity reached")
            self.audit.append(event)
            self._runs[r.id] = state
            self._keys[self._key(actor, r.case_id, key)] = digest, r.id
            self._approved.add((r.team.id, r.team.version))

    def update(self, actor: Principal, record: CouncilRun, event: AuditEvent) -> None:
        with self.transaction():
            state = self.state(actor, record.case_id, record.id)
            if state is None:
                raise PermissionError("Run not found")
            old = state.record
            self._event(actor, old.team, record.id, record.version, event)
            if event.action not in (
                "specialist_attempt",
                "council_verified",
                "council_round_finished",
                "council_run_finished",
                "council_run_cancelled",
            ):
                raise ValueError("Run event action mismatch")
            if (
                old.status in TERMINAL
                or record.version != old.version + 1
                or record.team != old.team
            ):
                raise ValueError("Council history is immutable after completion")
            if (
                record.events[:-1] != old.events
                or record.events[-1].audit_event_id != event.id
                or len(record.events) > 128
                or record.events[-1].sequence != len(old.events) + 1
                or record.events[-1].occurred_at != event.occurred_at
                or record.events[-1].message != event.reason
            ):
                raise ValueError("Council events must append within the event bound")
            if (
                record.actor_id != old.actor_id
                or record.tenant_id != old.tenant_id
                or record.workspace_id != old.workspace_id
                or record.case_id != old.case_id
                or record.created_at != old.created_at
                or record.previous_run_id != old.previous_run_id
            ):
                raise ValueError("Run identity cannot change")
            self.audit.append(event)
            state.record = record
