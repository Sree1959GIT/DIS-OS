"""Explicit consent and exact authorized history; provider output never chooses."""

import asyncio
import hashlib
from collections.abc import MutableMapping
from pathlib import Path
from threading import RLock
from uuid import UUID, uuid4

from fastapi import HTTPException

from dis_os.auth_guard import security_operation
from dis_os.case_service import CaseService, WorkflowError
from dis_os.contracts import EvidenceReference, Principal, Role
from dis_os.council_contracts import (
    AssumptionContext,
    CaseContext,
    CouncilNote,
    CouncilSnapshot,
    ExplicitAssumption,
    Specialist,
    SpecialistInput,
    SpecialistOutput,
    TeamMember,
)
from dis_os.council_verifier import verify_output
from dis_os.groq_contracts import (
    BAApproval,
    BACancel,
    BADiagnostics,
    BAHistory,
    BAInputs,
    BAOutput,
    BAPreviewRequest,
    BARecord,
)
from dis_os.groq_provider import Allocation, GroqBA, GroqFailure, payload
from dis_os.sqlite_storage import Database, StateMap


class BusinessAnalyst:
    def __init__(self, cases: CaseService, provider: GroqBA, db: Database | None = None) -> None:
        self.cases, self.provider, self.db = cases, provider, db
        self.lock = RLock()
        self.records: MutableMapping[tuple[UUID, int], BARecord] = (
            StateMap(db, "groq_ba_v1_revisions", tuple[UUID, int], BARecord, immutable=True)
            if db
            else {}
        )
        self.tasks: dict[UUID, asyncio.Task[BAOutput]] = {}
        self.slots = asyncio.Semaphore(2)
        self.cancelled: dict[UUID, asyncio.Event] = {}
        # Never resume accepted work after process restart; retain its producing inputs.
        with self.lock, self.cases.store.transaction(), security_operation():
            for record in self.latest():
                if record.status == "pending":
                    system = Principal(
                        subject_id=UUID(int=9000),
                        tenant_id=record.tenant_id,
                        workspace_id=record.workspace_id,
                        role=Role.STEWARD,
                    )
                    self.save(
                        system,
                        record.model_copy(
                            update={
                                "version": record.version + 1,
                                "status": "interrupted",
                                "diagnostics": record.diagnostics.model_copy(
                                    update={
                                        "stage": "interrupted_dispatch_unknown",
                                        "dispatch_attempted": None,
                                        "failure": "process_interrupted_dispatch_unknown",
                                    }
                                ),
                                "finished_at": self.cases.clock(),
                                "verification": "interrupted",
                                "output": None,
                                "reason": "System recovery: interrupted; no automatic replay",
                            }
                        ),
                    )

    def latest(self) -> tuple[BARecord, ...]:
        found: dict[UUID, BARecord] = {}
        for record in self.records.values():
            if record.id not in found or record.version > found[record.id].version:
                found[record.id] = record
        return tuple(found.values())

    def save(self, actor: Principal, record: BARecord) -> BARecord:
        actor.ensure_current()
        event = self.cases.event(
            actor,
            "business_analyst_written",
            record.case_id,
            record.id,
            record.version,
            record.reason,
        )
        self.cases.audit.append(event)
        record = record.model_copy(update={"audit_event_ids": record.audit_event_ids + (event.id,)})
        self.records[record.id, record.version] = record
        return record

    def authorized(self, actor: Principal, record: BARecord) -> None:
        current = self.cases.require_case(actor, record.case_id)
        if current.tenant_id != record.tenant_id or current.workspace_id != record.workspace_id:
            self.cases.fail(actor, None, 404, "Business Analyst record unavailable")
        historical = self.cases.store.case_at(
            actor, record.case_id, self.cases.clock(), record.inputs.case.version
        )
        if historical != record.inputs.case:
            self.cases.fail(actor, record.case_id, 403, "Historical input withheld")
        for assumption in record.inputs.assumptions:
            if self.cases.store.claim(actor, record.case_id, assumption.id) is None:
                self.cases.fail(actor, record.case_id, 403, "Historical assumption withheld")
            for ref in assumption.evidence:
                # Includes exact captured source authorization, without sending it to Groq.
                self.cases.inspect_reference(actor, record.case_id, ref)
        actor.ensure_current()

    def history(self, actor: Principal, case_id: UUID) -> BAHistory:
        with self.lock, self.cases.store.transaction():
            self.cases.require_case(actor, case_id)
            records = tuple(r for r in self.latest() if r.case_id == case_id)
            for record in records:
                self.authorized(actor, record)
            return BAHistory(
                available=self.provider.available,
                setup_message="OFFLINE MOCK — no provider calls"
                if self.provider.label == "offline_mock"
                else "Groq configured; fictional data and explicit approval required"
                if self.provider.available
                else (
                    "Live Groq unavailable: check server key, verified Free configuration and "
                    "unspent/non-halted allocation. Simulated council remains available."
                ),
                records=records,
            )

    def preview(self, actor: Principal, case_id: UUID, data: BAPreviewRequest) -> BARecord:
        with self.lock, self.cases.store.transaction():
            case = self.cases.require_case(actor, case_id)
            self.cases.require_write(actor, case_id)
            if case.version != data.expected_case_version:
                self.cases.fail(actor, case_id, 409, "Case changed; create a fresh preview")
            assumptions = tuple(
                c for c in self.cases.store.claims(actor, case_id) if c.kind == "assumption"
            )
            inputs = BAInputs(case=case, assumptions=assumptions)
            if (
                not 2 <= len(case.options) <= 6
                or len(assumptions) > 8
                or len(str(payload(inputs)).encode()) > 6000
            ):
                self.cases.fail(
                    actor,
                    case_id,
                    422,
                    "BA preview requires 2–6 options, at most8 assumptions and6000 input bytes",
                )
            record = BARecord(
                id=uuid4(),
                version=1,
                case_id=case_id,
                actor_id=actor.subject_id,
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                created_at=self.cases.clock(),
                inputs=inputs,
                digest=hashlib.sha256(inputs.model_dump_json().encode()).hexdigest(),
                status="preview",
                reason="Exact fictional case and assumption snapshot previewed",
                provider=self.provider.label,
            )
            self.authorized(actor, record)
            if len(self.records) >= 1000:
                self.cases.fail(actor, case_id, 422, "BA local record capacity reached")
            return self.save(actor, record)

    def get(self, actor: Principal, case_id: UUID, identity: UUID) -> BARecord:
        record = next((r for r in self.latest() if r.id == identity and r.case_id == case_id), None)
        self.cases.require_case(actor, case_id)
        if record is None:
            self.cases.fail(actor, case_id, 404, "Business Analyst record unavailable")
        self.authorized(actor, record)
        return record

    def verify(self, actor: Principal, record: BARecord, output: BAOutput) -> None:
        inputs = record.inputs
        if sorted(o.option for o in output.options) != list(range(len(inputs.case.options))):
            raise GroqFailure("invalid_option_coverage")
        for option in output.options:
            for refs, count in (
                (option.benefits, len(inputs.case.constraints)),
                (option.risks, len(inputs.case.constraints)),
                (option.assumptions, len(inputs.assumptions)),
            ):
                if len(refs) != len(set(refs)) or any(not 0 <= r < count for r in refs):
                    raise GroqFailure("forged_input_reference")
        if not output.questions:
            raise GroqFailure("missing_uncertainty_questions")
        structured = SpecialistOutput(
            specialist=Specialist.BUSINESS,
            assumptions=tuple(
                ExplicitAssumption(
                    id=str(i),
                    label="explicit_assumption",
                    text=a.text,
                    user_claim=EvidenceReference(record_id=a.id, version=a.version),
                )
                for i, a in enumerate(inputs.assumptions)
            ),
            uncertainties=(CouncilNote(id="gap", template="evidence_gap"),),
            next_actions=(CouncilNote(id="compare", template="compare_options"),),
        )
        snapshot = CouncilSnapshot(
            case=inputs.case,
            evidence=(),
            calculations=(),
            user_assumptions=inputs.assumptions,
            captured_at=record.created_at,
        )
        checked, issues = verify_output(
            self.cases, actor, snapshot, Specialist.BUSINESS, structured.model_dump(mode="json")
        )
        if checked is None or issues:
            raise GroqFailure("mandatory_verifier_blocked")

    async def approve(
        self, actor: Principal, case_id: UUID, identity: UUID, data: BAApproval
    ) -> BARecord:
        with self.lock, self.cases.store.transaction():
            record = self.get(actor, case_id, identity)
            self.cases.require_write(actor, case_id)
            if actor.subject_id != record.actor_id:
                self.cases.fail(actor, case_id, 403, "Only the preview owner may approve it")
            if (
                record.status != "preview"
                or record.version != data.expected_version
                or record.digest != data.digest
            ):
                self.cases.fail(
                    actor,
                    case_id,
                    409,
                    "Approval is stale or already consumed; inspect saved history",
                )
            if not self.provider.available:
                self.cases.fail(
                    actor,
                    case_id,
                    503,
                    "Groq credential/free-account setup unavailable; no dispatch",
                )
            current = self.cases.require_case(actor, case_id)
            assumptions = tuple(
                c for c in self.cases.store.claims(actor, case_id) if c.kind == "assumption"
            )
            if BAInputs(case=current, assumptions=assumptions) != record.inputs:
                self.cases.fail(
                    actor, case_id, 409, "Inputs changed; create and approve a fresh preview"
                )
            record = self.save(
                actor,
                record.model_copy(
                    update={
                        "version": 2,
                        "status": "pending",
                        "diagnostics": BADiagnostics(
                            stage="pending_dispatch_unknown", dispatch_attempted=None
                        ),
                        "reason": data.reason,
                        "approved_at": self.cases.clock(),
                    }
                ),
            )
        event = asyncio.Event()
        self.cancelled[identity] = event
        diagnostics: dict[str, object] = {}
        request = SpecialistInput(
            run_id=identity,
            member=TeamMember(specialist=Specialist.BUSINESS),
            attempt=1,
            case=CaseContext(**record.inputs.case.model_dump()),
            user_assumptions=tuple(
                AssumptionContext(**a.model_dump()) for a in record.inputs.assumptions
            ),
        )

        async def call() -> BAOutput:
            async with asyncio.timeout(1):
                async with self.slots:
                    self.authorized(actor, record)
                    reply = await self.provider.execute(request, event, diagnostics=diagnostics)
                    return BAOutput.model_validate(reply.payload)

        task = asyncio.create_task(call())
        self.tasks[identity] = task
        output = None
        status = "failed"
        try:
            output = await task
            if event.is_set():
                raise asyncio.CancelledError
            self.verify(actor, record, output)
            status = "completed"
        except asyncio.CancelledError:
            diagnostics["failure"] = "cancelled_withheld"
            status = "cancelled"
        except Exception as error:
            diagnostics["failure"] = (
                str(error)
                if isinstance(error, GroqFailure)
                else "verification_or_authorization_failed"
            )
        finally:
            self.tasks.pop(identity, None)
            self.cancelled.pop(identity, None)
        diagnostics["stage"] = "server_verified" if status == "completed" else "withheld"
        if status != "completed" and self.provider.config:
            Allocation(Path(self.provider.config.allocation_path)).halt()
        try:
            with self.lock, self.cases.store.transaction():
                latest = self.get(actor, case_id, identity)
                if latest.status == "cancelled":
                    return self.save(
                        actor,
                        latest.model_copy(
                            update={
                                "version": latest.version + 1,
                                "diagnostics": BADiagnostics.model_validate(diagnostics),
                            }
                        ),
                    )
                self.authorized(actor, record)
                actor.ensure_current()
                final = record.model_copy(
                    update={
                        "version": 3,
                        "status": status,
                        "finished_at": self.cases.clock(),
                        "output": output if status == "completed" else None,
                        "verification": "passed"
                        if status == "completed"
                        else "interrupted"
                        if status == "cancelled"
                        else "failed",
                        "diagnostics": BADiagnostics.model_validate(diagnostics),
                        "reason": "User-approved Groq attempt completed; reference checks only"
                        if status == "completed"
                        else "Groq result withheld; inspect safe diagnostics",
                    }
                )
                return self.save(actor, final)
        except WorkflowError, PermissionError, HTTPException:
            self.interrupt(record, diagnostics)
            raise

    def interrupt(self, record: BARecord, diagnostics: dict[str, object]) -> None:
        with security_operation(), self.lock, self.cases.store.transaction():
            latest = next(r for r in self.latest() if r.id == record.id)
            if latest.status != "pending":
                return
            system = Principal(
                subject_id=UUID(int=9000),
                tenant_id=record.tenant_id,
                workspace_id=record.workspace_id,
                role=Role.STEWARD,
            )
            diagnostics["stage"] = "withheld"
            diagnostics["failure"] = "current_authorization_withheld"
            self.save(
                system,
                latest.model_copy(
                    update={
                        "version": latest.version + 1,
                        "status": "interrupted",
                        "finished_at": self.cases.clock(),
                        "verification": "interrupted",
                        "output": None,
                        "diagnostics": BADiagnostics.model_validate(diagnostics),
                        "reason": "System interrupted accepted work after authorization changed",
                    }
                ),
            )

    def cancel(self, actor: Principal, case_id: UUID, identity: UUID, data: BACancel) -> BARecord:
        with self.lock, self.cases.store.transaction():
            record = self.get(actor, case_id, identity)
            self.cases.require_write(actor, case_id)
            if record.actor_id != actor.subject_id:
                self.cases.fail(actor, case_id, 403, "Only the approving user may cancel")
            if record.version != data.expected_version or record.status != "pending":
                self.cases.fail(actor, case_id, 409, "Attempt is no longer pending")
            record = self.save(
                actor,
                record.model_copy(
                    update={
                        "version": record.version + 1,
                        "status": "cancelled",
                        "finished_at": self.cases.clock(),
                        "reason": data.reason,
                        "output": None,
                        "verification": "interrupted",
                    }
                ),
            )
        if identity in self.cancelled:
            self.cancelled[identity].set()
        if identity in self.tasks:
            self.tasks[identity].cancel()
        return record

    async def close(self) -> None:
        tasks = tuple(self.tasks.values())
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
