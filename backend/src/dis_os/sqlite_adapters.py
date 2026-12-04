"""SQLite adapters reuse the established authorization and commit-binding rules."""

import asyncio
from collections.abc import Iterator, MutableSet
from contextlib import contextmanager
from datetime import datetime
from functools import partial
from pathlib import Path
from uuid import UUID, uuid4

from dis_os.adapters import InMemoryRegistry, RejectBearerIdentity
from dis_os.advisor_store import AdvisorStore
from dis_os.case_contracts import CaseClaim, CaseMemory, DecisionCase
from dis_os.case_store import InMemoryCases
from dis_os.contracts import AuditEvent, ContextRecord, Principal, utc_now
from dis_os.council_contracts import CouncilEvent, CouncilRun, TeamPlan
from dis_os.council_store import TERMINAL, InMemoryCouncil, RunState
from dis_os.decision_contracts import DecisionRecord
from dis_os.decision_store import InMemoryDecisions
from dis_os.evaluation_contracts import EvaluationRecord
from dis_os.evaluation_store import InMemoryEvaluations
from dis_os.policy import can_audit
from dis_os.ports import IdentityProvider
from dis_os.quant_contracts import CalculationResult, QuantitativeInput
from dis_os.quant_store import InMemoryQuantitative
from dis_os.review_contracts import ReviewRecord
from dis_os.review_store import InMemoryReviews
from dis_os.seed import seed_adapters
from dis_os.sqlite_storage import Database, HistoryMap, RecordMap, StateMap, StorageError

type RequestScope = tuple[UUID, UUID, UUID, UUID, UUID]
type CaseScope = tuple[UUID, UUID, UUID]


def keys(db: Database, namespace: str) -> StateMap[RequestScope, tuple[str, UUID]]:
    return StateMap(db, namespace, RequestScope, tuple[str, UUID], immutable=True)


class SQLiteAudit:
    def __init__(self, db: Database) -> None:
        self.db = db
        self.events: RecordMap[AuditEvent] = RecordMap(db, "audit", AuditEvent)

    @contextmanager
    def transaction(self) -> Iterator[None]:
        with self.db.transaction():
            yield

    def append(self, event: AuditEvent) -> None:
        self.events[event.id] = event

    def read(self, principal: Principal) -> tuple[AuditEvent, ...]:
        if not can_audit(principal):
            raise PermissionError("Audit access denied")
        with self.transaction():
            return tuple(
                e
                for e in self.events.values()
                if e.tenant_id == principal.tenant_id and e.workspace_id == principal.workspace_id
            )


class ApprovalSet(MutableSet[tuple[UUID, int]]):
    def __init__(self, db: Database) -> None:
        self.values: StateMap[tuple[UUID, int], bool] = StateMap(
            db, "consumed_approval", tuple[UUID, int], bool, immutable=True
        )

    def __contains__(self, value: object) -> bool:
        return value in tuple(self.values)

    def __iter__(self) -> Iterator[tuple[UUID, int]]:
        return iter(self.values)

    def __len__(self) -> int:
        return len(self.values)

    def add(self, value: tuple[UUID, int]) -> None:
        self.values[value] = True

    def discard(self, value: tuple[UUID, int]) -> None:
        raise TypeError("An approval cannot be unconsumed")


class CommitCancellation(asyncio.Event):
    """Do not wake provider tasks for a cancellation whose audit may still fail."""

    def __init__(self, db: Database) -> None:
        super().__init__()
        self.db = db

    def set(self) -> None:
        self.db.after_commit(super().set)


class SQLiteCouncil(InMemoryCouncil):
    def __init__(
        self,
        cases: InMemoryCases,
        quantitative: InMemoryQuantitative,
        audit: SQLiteAudit,
        db: Database,
    ) -> None:
        super().__init__(cases, quantitative, audit)
        self.db = db
        self._lock = db.lock
        self._plans = HistoryMap(RecordMap[TeamPlan](db, "council_plans", TeamPlan))
        self.retained: RecordMap[CouncilRun] = RecordMap(db, "council_runs", CouncilRun)
        self._runs = {
            r.id: RunState(
                r,
                cancellation=CommitCancellation(db),
                reserved_tokens=r.token_units,
                reserved_cost=r.simulated_cost_microusd,
            )
            for r in self.retained.values()
        }
        self._keys = keys(db, "council_keys")
        self._approved = ApprovalSet(db)

    def insert(
        self, actor: Principal, state: RunState, event: AuditEvent, key: UUID, digest: str
    ) -> None:
        with self.transaction():
            previous = self._runs.get(state.record.id)
            if previous is None:
                state.cancellation = CommitCancellation(self.db)

            def undo_insert() -> None:
                if previous is None:
                    self._runs.pop(state.record.id, None)
                else:
                    self._runs[state.record.id] = previous

            self.db.undos.append(undo_insert)
            super().insert(actor, state, event, key, digest)
            self.retained[state.record.id] = state.record

    def update(self, actor: Principal, record: CouncilRun, event: AuditEvent) -> None:
        with self.transaction():
            state = self._runs[record.id]
            old = state.record
            self.db.undos.append(lambda: setattr(state, "record", old))
            super().update(actor, record, event)
            self.retained[record.id] = record

    def interrupt_authorization(self, run_id: UUID, at: datetime) -> None:
        with self.transaction():
            state = self._runs[run_id]
            old = state.record
            if old.status in TERMINAL:
                return
            self.db.undos.append(partial(setattr, state, "record", old))
            super().interrupt_authorization(run_id, at)
            self.retained[run_id] = state.record

    def recover(self, at: datetime) -> None:
        with self.transaction():
            for state in self._runs.values():
                old = state.record
                if old.status in TERMINAL:
                    continue
                message = (
                    "API restarted: unfinished work interrupted; "
                    "no automatic resume or unverified output release"
                )
                event = AuditEvent(
                    id=uuid4(),
                    tenant_id=old.tenant_id,
                    workspace_id=old.workspace_id,
                    actor_id=UUID(int=9000),
                    action="council_run_finished",
                    resource_id=old.id,
                    resource_version=old.version + 1,
                    case_id=old.case_id,
                    outcome="allowed",
                    occurred_at=at,
                    reason=message,
                    policy_version="local-storage-1",
                )
                record = old.model_copy(
                    update={
                        "version": old.version + 1,
                        "status": "failed",
                        "finished_at": at,
                        "verification_status": "interrupted",
                        "verification": None,
                        "outputs": (),
                        "advisor": None,
                        "round_results": (),
                        "activities": tuple(
                            a.model_copy(update={"status": "interrupted", "message": message})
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
                self.audit.append(event)
                self.retained[record.id] = record
                self.db.undos.append(partial(setattr, state, "record", old))
                state.record = record


class SQLiteBundle:
    def __init__(self, path: Path, *, authenticated: bool = False) -> None:
        self.authenticated = authenticated
        self.db = Database(path, authenticated=authenticated)
        try:
            self._open()
        except Exception as error:
            self.db.close()
            if isinstance(error, StorageError):
                raise
            raise StorageError(
                "Stored record validation failed; database retained. Restore a verified backup."
            ) from None

    def _open(self) -> None:
        db = self.db
        self.audit = SQLiteAudit(db)
        self.advisor = AdvisorStore(self.audit, db)
        registry: RecordMap[ContextRecord] = RecordMap(db, "registry", ContextRecord)
        self.identity: IdentityProvider
        identity, seed_registry, seed_audit = (
            (RejectBearerIdentity(), InMemoryRegistry(()), None)
            if self.authenticated
            else seed_adapters(utc_now())
        )
        self.identity = identity
        with db.transaction():
            seeded = db.connection.execute(
                "SELECT value FROM metadata WHERE key='seeded'"
            ).fetchone()
            if seeded not in {None, ("1",)}:
                raise StorageError("Invalid seed metadata; database retained")
            if seeded is None:
                if not db.created or len(registry) or len(self.audit.events):
                    raise ValueError("Incomplete seed state; restore a verified backup")
                for record in seed_registry._records.values():
                    registry[record.id] = record
                for event in seed_audit._events if seed_audit else ():
                    self.audit.append(event)
                db.connection.execute("INSERT INTO metadata VALUES ('seeded','1')")
        self.registry = InMemoryRegistry(tuple(registry.values()))
        self.cases = InMemoryCases(self.audit)
        self.cases._lock = db.lock
        self.cases._cases = HistoryMap(RecordMap[DecisionCase](db, "cases", DecisionCase))
        self.cases._memory = HistoryMap(RecordMap[CaseMemory](db, "memory", CaseMemory))
        self.cases._claims = HistoryMap(RecordMap[CaseClaim](db, "claims", CaseClaim))
        self.quantitative = InMemoryQuantitative(self.cases, self.audit)
        self.quantitative._lock = db.lock
        self.quantitative._inputs = HistoryMap(
            RecordMap[QuantitativeInput](db, "quant_inputs", QuantitativeInput)
        )
        self.quantitative._results = RecordMap(db, "calculations", CalculationResult)
        self.council = SQLiteCouncil(self.cases, self.quantitative, self.audit, db)
        self.decisions = InMemoryDecisions(self.council, self.audit)
        self.decisions._lock = db.lock
        self.decisions._records = RecordMap(db, "decisions", DecisionRecord)
        self.decisions._keys = keys(db, "decision_keys")
        self.reviews = InMemoryReviews(self.decisions, self.audit)
        self.reviews._lock = db.lock
        self.reviews._records = RecordMap(db, "reviews", ReviewRecord)
        self.reviews._keys = keys(db, "review_keys")
        self.reviews._revisions = StateMap(db, "review_revision", CaseScope, UUID)
        self.evaluations = InMemoryEvaluations(self.reviews, self.audit)
        self.evaluations._lock = db.lock
        self.evaluations._records = RecordMap(db, "evaluations", EvaluationRecord)
        self.evaluations._keys = keys(db, "evaluation_keys")
        self.evaluations._active = StateMap(db, "active_configuration", CaseScope, UUID)
        # Validate every revision, not just the latest records selected by RecordMap.
        for records in (
            self.cases._cases,
            self.cases._memory,
            self.cases._claims,
            self.quantitative._inputs,
            self.council._plans,
        ):
            tuple(records.values())
        for (payload,) in db.connection.execute("SELECT payload FROM council_runs"):
            CouncilRun.model_validate_json(payload)
        for state in (
            self.council._keys,
            self.decisions._keys,
            self.reviews._keys,
            self.evaluations._keys,
            self.reviews._revisions,
            self.evaluations._active,
        ):
            tuple(state.items())
        tuple(self.council._approved)
        self.council.recover(utc_now())

    def close(self) -> None:
        self.db.close()
