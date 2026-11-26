"""Scoped snapshot/approval boundary. Execution is a separate bounded runtime."""

import hashlib
import json
from collections.abc import Callable
from contextlib import AbstractContextManager, nullcontext
from typing import Any, Literal, overload
from uuid import UUID, uuid4

from dis_os.case_contracts import LinkedEvidenceView
from dis_os.case_options import option_correction
from dis_os.case_service import CaseService, WorkflowError
from dis_os.contracts import DemoConfigurationPin, EvidenceReference, Principal
from dis_os.council_context import calculation_context, require_domains
from dis_os.council_contracts import (
    AdaptiveReview,
    AssumptionContext,
    CalculationContext,
    CancelCouncil,
    CaseContext,
    CouncilEvent,
    CouncilRegistry,
    CouncilRun,
    CouncilRunView,
    CouncilSnapshot,
    ProposalInput,
    RoleActivity,
    RoundFeedback,
    RunLimits,
    Specialist,
    SpecialistInput,
    SpecialistOutput,
    StartCouncil,
    TeamMember,
    TeamPlan,
    TeamUpdate,
    Tool,
    VerificationIssue,
)
from dis_os.council_store import TERMINAL, CouncilStore, RunState
from dis_os.council_verifier import execution_status, report, verify_output
from dis_os.quant_service import QuantitativeService
from dis_os.review_schedule import schedule_review
from dis_os.specialists import (
    ADAPTIVE_REGISTRY,
    DEFINITIONS,
    REGISTRY,
    proposed_members,
    validate_members,
)


def units(value: Any) -> int:
    """Explicit simulated accounting, not a live tokenizer or provider charge."""
    return (
        len(json.dumps(value, ensure_ascii=False, sort_keys=True, default=str).encode()) + 3
    ) // 4


class CouncilService:
    def __init__(
        self, cases: CaseService, quantitative: QuantitativeService, store: CouncilStore
    ) -> None:
        self.cases, self.quantitative, self.store = cases, quantitative, store
        self.configuration: Callable[[Principal, UUID], DemoConfigurationPin | None] = (
            lambda actor, case_id: None
        )
        self.configuration_transaction: Callable[[], AbstractContextManager[None]] = nullcontext
        self.validate_configuration: Callable[[Principal, UUID, DemoConfigurationPin], None] = (
            lambda actor, case_id, pin: None
        )

    def registry(self, actor: Principal, case_id: UUID, adaptive: bool = False) -> CouncilRegistry:
        self.cases.require_case(actor, case_id)
        return ADAPTIVE_REGISTRY if adaptive else REGISTRY

    def authorize_snapshot(self, actor: Principal, snapshot: CouncilSnapshot) -> None:
        case_id = snapshot.case.id
        self.cases.require_case(actor, case_id)
        if actor.role not in snapshot.case.allowed_roles:
            self.cases.fail(actor, case_id, 404, "Council snapshot not found")
        for view in snapshot.evidence:
            for record in (view.excerpt.record, view.captured_source.record):
                if self.cases.store.memory(actor, case_id, record.id, record.version) is None:
                    self.cases.fail(actor, case_id, 404, "Council snapshot not found")
        for calc in snapshot.calculations:
            if self.quantitative.store.result(actor, case_id, calc.id) is None:
                self.cases.fail(actor, case_id, 404, "Council snapshot not found")
        for claim in snapshot.user_assumptions:
            if self.cases.store.claim(actor, case_id, claim.id) is None:
                self.cases.fail(actor, case_id, 404, "Council snapshot not found")
            for reference in claim.evidence:
                self.cases.inspect_reference(actor, case_id, reference)

    def plan(
        self, actor: Principal, case_id: UUID, plan_id: UUID, version: int | None = None
    ) -> TeamPlan:
        self.cases.require_case(actor, case_id)
        plan = self.store.plan(actor, case_id, plan_id, version)
        if plan is None:
            self.cases.fail(actor, case_id, 404, "Team not found")
        self.authorize_snapshot(actor, plan.snapshot)
        return plan

    def plans(self, actor: Principal, case_id: UUID) -> tuple[TeamPlan, ...]:
        self.cases.require_case(actor, case_id)
        visible: list[TeamPlan] = []
        for plan in self.store.plans(actor, case_id):
            # Do not let one concealed plan disclose its existence through listing.
            try:
                self.authorize_snapshot(actor, plan.snapshot)
            except WorkflowError:
                continue
            else:
                visible.append(plan)
        return tuple(visible)

    def propose(self, actor: Principal, case_id: UUID, request: ProposalInput) -> TeamPlan:
        with self.configuration_transaction():
            # Capture immutable configuration before the council lock; explicit user routing wins.
            configuration = self.configuration(actor, case_id)
            if configuration and request.adaptive is None:
                request = ProposalInput.model_validate(
                    {
                        **request.model_dump(),
                        "adaptive": AdaptiveReview(
                            depth=configuration.default_depth,
                            rounds={"quick": 1, "standard": 2, "deep": 3}[
                                configuration.default_depth
                            ],
                            limits=configuration.limits,
                        ),
                    }
                )
            with self.store.transaction():
                case = self.cases.require_case(actor, case_id)
                self.cases.require_write(actor, case_id)
                self.cases.check_version(
                    actor, case_id, request.expected_case_version, case.version
                )
                if correction := option_correction(case.options):
                    self.cases.fail(actor, case_id, 422, correction)
                if len(self.store.plans(actor, case_id)) >= 20:
                    self.cases.fail(
                        actor, case_id, 422, "Demo limit: twenty team proposals per case"
                    )
                if request.previous_run_id:
                    previous = self.state(actor, case_id, request.previous_run_id)
                    if previous.record.status not in TERMINAL:
                        self.cases.fail(
                            actor,
                            case_id,
                            409,
                            "Cancel or finish the previous run before proposing an amendment",
                        )
                evidence = tuple(
                    self.cases.inspect_reference(actor, case_id, ref) for ref in request.evidence
                )
                calculations = tuple(
                    self.quantitative.result(actor, case_id, ref.record_id)
                    for ref in request.calculations
                )
                if any(
                    ref.version != calc.version
                    for ref, calc in zip(request.calculations, calculations, strict=True)
                ):
                    self.cases.fail(actor, case_id, 422, "Calculation version not found")
                if len(set((r.record_id, r.version) for r in request.evidence)) != len(
                    request.evidence
                ) or len(set(request.calculations)) != len(request.calculations):
                    self.cases.fail(actor, case_id, 422, "Select each exact reference only once")
                snapshot = CouncilSnapshot(
                    case=case,
                    evidence=evidence,
                    calculations=calculations,
                    user_assumptions=tuple(
                        c for c in self.cases.store.claims(actor, case_id) if c.kind == "assumption"
                    ),
                    captured_at=self.cases.clock(),
                )
                if units(snapshot.model_dump(mode="json")) > 5000:
                    self.cases.fail(
                        actor,
                        case_id,
                        422,
                        "Snapshot exceeds twenty thousand UTF-8 bytes; select less context",
                    )
                members = proposed_members(
                    request.adaptive,
                    has_evidence=bool(snapshot.evidence),
                    has_calculations=bool(snapshot.calculations),
                )
                limits = request.adaptive.limits if request.adaptive else RunLimits()
                try:
                    schedule = (
                        schedule_review(request.adaptive, members, limits, snapshot)
                        if request.adaptive
                        else None
                    )
                except ValueError as error:
                    self.cases.fail(actor, case_id, 422, str(error))
                plan_id = uuid4()
                event = self.cases.event(
                    actor,
                    "council_team_proposed",
                    case_id,
                    plan_id,
                    1,
                    request.reason,
                    policy_version="business-1.3",
                )
                plan = TeamPlan(
                    producing_configuration=configuration,
                    id=plan_id,
                    tenant_id=actor.tenant_id,
                    workspace_id=actor.workspace_id,
                    case_id=case_id,
                    owner_id=actor.subject_id,
                    created_at=event.occurred_at,
                    version=1,
                    members=members,
                    schema_version="4.0" if request.adaptive else "3.0",
                    registry_version="1.1" if request.adaptive else "1.0",
                    adaptive=request.adaptive,
                    schedule=schedule,
                    limits=limits,
                    snapshot=snapshot,
                    previous_run_id=request.previous_run_id,
                    reason=request.reason,
                    audit_event_id=event.id,
                )
                try:
                    self.store.save_plan(actor, plan, event)
                except ValueError as error:
                    self.cases.fail(actor, case_id, 422, str(error))
                return plan

    def revise(
        self, actor: Principal, case_id: UUID, plan_id: UUID, request: TeamUpdate
    ) -> TeamPlan:
        with self.store.transaction():
            old = self.plan(actor, case_id, plan_id)
            self.cases.require_write(actor, case_id)
            self.cases.check_version(actor, case_id, request.expected_version, old.version)
            if self.store.approved(old):
                self.cases.fail(
                    actor, case_id, 409, "This team was approved; propose an explicit amended run"
                )
            if old.version >= 20:
                self.cases.fail(actor, case_id, 422, "Demo limit: twenty team revisions")
            try:
                if bool(old.adaptive) != bool(request.adaptive):
                    raise ValueError(
                        "Adaptive configuration must be retained; edits need a new exact approval"
                    )
                validate_members(request.members, old.registry_version, request.adaptive)
                schedule = (
                    schedule_review(request.adaptive, request.members, request.limits, old.snapshot)
                    if request.adaptive
                    else None
                )
            except ValueError as error:
                self.cases.fail(actor, case_id, 422, str(error))
            event = self.cases.event(
                actor,
                "council_team_revised",
                case_id,
                old.id,
                old.version + 1,
                request.reason,
                previous_version=old.version,
                policy_version="business-1.3",
            )
            plan = old.model_copy(
                update={
                    "version": old.version + 1,
                    "members": request.members,
                    "adaptive": request.adaptive,
                    "schedule": schedule,
                    "limits": request.limits,
                    "reason": request.reason,
                    "audit_event_id": event.id,
                }
            )
            self.store.save_plan(actor, plan, event)
            return plan

    def state(self, actor: Principal, case_id: UUID, run_id: UUID) -> RunState:
        self.cases.require_case(actor, case_id)
        state = self.store.state(actor, case_id, run_id)
        if state is None:
            self.cases.fail(actor, case_id, 404, "Council run not found")
        self.authorize_snapshot(actor, state.record.team.snapshot)
        return state

    def view(
        self, actor: Principal, case_id: UUID, run_id: UUID, audit: bool = True
    ) -> CouncilRunView:
        with self.store.transaction():
            state = self.state(actor, case_id, run_id)
            record = state.record
            execution = execution_status(record)
            at = self.cases.clock()
            checking = CaseService(self.cases.store, self.cases.audit, lambda: at)
            issues: list[VerificationIssue] = []
            for output in record.outputs + tuple(
                o for r in record.round_results for o in r.outputs
            ):
                _, found = verify_output(
                    checking,
                    actor,
                    record.team.snapshot,
                    output.specialist,
                    output.model_dump(mode="json"),
                    registry_version=record.team.registry_version,
                )
                issues.extend(found)
            for round_result in record.round_results:
                if round_result.advisor is None:
                    continue
                _, found = verify_output(
                    checking,
                    actor,
                    record.team.snapshot,
                    Specialist.ADVISOR,
                    round_result.advisor.model_dump(mode="json"),
                    round_result.outputs,
                    registry_version=record.team.registry_version,
                )
                issues.extend(found)
            if record.advisor:
                _, found = verify_output(
                    checking,
                    actor,
                    record.team.snapshot,
                    Specialist.ADVISOR,
                    record.advisor.model_dump(mode="json"),
                    record.outputs,
                    registry_version=record.team.registry_version,
                )
                issues.extend(found)
            if audit:
                self.cases.audit.append(
                    self.cases.event(
                        actor,
                        "council_run_read",
                        case_id,
                        run_id,
                        record.version,
                        "Inspect authorized council history",
                        policy_version="business-1.3",
                    )
                )
            current = report(checking, tuple(issues)) if execution == "passed" else None
            allowed = current is not None and current.passed
            return CouncilRunView(
                run=record
                if allowed
                else record.model_copy(
                    update={
                        "outputs": (),
                        "advisor": None,
                        "round_results": tuple(
                            r.model_copy(update={"outputs": (), "advisor": None})
                            for r in record.round_results
                        ),
                    }
                ),
                disclosure_allowed=allowed,
                current_verification=current,
                execution_verification_status=execution,
                current_eligibility="eligible"
                if allowed
                else "withheld"
                if issues
                else "not_assessed",
                notice="Simulated local council. No live provider or statistical independence."
                if allowed
                else "Current policy withholds analysis; original history is retained."
                if issues
                else "Output is not released: verification has not completed successfully.",
            )

    def runs(self, actor: Principal, case_id: UUID) -> tuple[CouncilRunView, ...]:
        self.cases.require_case(actor, case_id)
        visible: list[CouncilRunView] = []
        for state in self.store.states(actor, case_id):
            try:
                visible.append(self.view(actor, case_id, state.record.id, audit=False))
            except WorkflowError:
                continue
        return tuple(visible)

    def approve(
        self, actor: Principal, case_id: UUID, plan_id: UUID, request: StartCouncil
    ) -> tuple[RunState, bool]:
        with self.configuration_transaction(), self.store.transaction():
            self.cases.require_case(actor, case_id)
            self.cases.require_write(actor, case_id)
            digest = hashlib.sha256((str(plan_id) + request.model_dump_json()).encode()).hexdigest()
            found = self.store.key(actor, case_id, request.idempotency_key)
            if found:
                if found[0] != digest:
                    self.cases.fail(
                        actor, case_id, 409, "Idempotency key was used for different approval data"
                    )
                return self.state(actor, case_id, found[1]), False
            plan = self.plan(actor, case_id, plan_id)
            if plan.producing_configuration:
                self.validate_configuration(actor, case_id, plan.producing_configuration)
            self.cases.check_version(actor, case_id, request.expected_team_version, plan.version)
            self.cases.check_version(
                actor,
                case_id,
                plan.snapshot.case.version,
                self.cases.require_case(actor, case_id).version,
            )
            if plan.adaptive:
                try:
                    schedule_review(plan.adaptive, plan.members, plan.limits, plan.snapshot)
                except ValueError as error:
                    self.cases.fail(actor, case_id, 422, str(error))
            if self.store.approved(plan):
                self.cases.fail(
                    actor,
                    case_id,
                    409,
                    "This exact team version already has a run; propose an amendment",
                )
            if len(self.store.states(actor, case_id)) >= 20 or self.store.active() >= 2:
                self.cases.fail(
                    actor,
                    case_id,
                    409,
                    "Local council capacity reached; finish or cancel an active run",
                )
            run_id = uuid4()
            event = self.cases.event(
                actor,
                "council_run_started",
                case_id,
                run_id,
                1,
                request.reason,
                policy_version="business-1.3",
            )
            first = CouncilEvent(
                sequence=1,
                occurred_at=event.occurred_at,
                status="queued",
                message="User approved this exact team and snapshot",
                audit_event_id=event.id,
            )
            record = CouncilRun(
                id=run_id,
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                case_id=case_id,
                actor_id=actor.subject_id,
                team=plan,
                previous_run_id=plan.previous_run_id,
                created_at=event.occurred_at,
                reason=request.reason,
                verification_status="not_started",
                schema_version="4.0" if plan.adaptive else "3.1",
                activities=tuple(
                    RoleActivity(specialist=m.specialist, round_number=n)
                    for n in range(1, (plan.adaptive.rounds if plan.adaptive else 1) + 1)
                    for m in plan.members
                ),
                events=(first,),
            )
            state = RunState(record)
            try:
                self.store.insert(actor, state, event, request.idempotency_key, digest)
            except ValueError as error:
                self.cases.fail(actor, case_id, 409, str(error))
            return state, True

    def change(
        self,
        actor: Principal,
        state: RunState,
        message: str,
        *,
        role: Specialist | None = None,
        activity: RoleActivity | None = None,
        action: Any = "specialist_attempt",
        **updates: Any,
    ) -> None:
        with self.store.transaction():
            old = state.record
            if old.status in TERMINAL:
                return
            event = self.cases.event(
                actor,
                action,
                old.case_id,
                old.id,
                old.version + 1,
                message,
                policy_version="business-1.3",
            )
            entry = CouncilEvent(
                sequence=len(old.events) + 1,
                occurred_at=event.occurred_at,
                specialist=role,
                status=activity.status if activity else str(updates.get("status", old.status)),
                message=message,
                audit_event_id=event.id,
                round_number=old.current_round,
            )
            activities = tuple(
                activity
                if activity
                and a.specialist == activity.specialist
                and a.round_number == activity.round_number
                else a
                for a in old.activities
            )
            record = old.model_copy(
                update={
                    "version": old.version + 1,
                    "events": old.events + (entry,),
                    "activities": activities,
                    **updates,
                }
            )
            self.store.update(actor, record, event)

    def cancel(
        self, actor: Principal, case_id: UUID, run_id: UUID, request: CancelCouncil
    ) -> CouncilRunView:
        with self.store.transaction():
            state = self.state(actor, case_id, run_id)
            self.cases.require_write(actor, case_id)
            if state.record.status == "cancelled":
                return self.view(actor, case_id, run_id)
            self.cases.check_version(
                actor, case_id, request.expected_control_version, state.record.control_version
            )
            if state.record.status in TERMINAL:
                self.cases.fail(actor, case_id, 409, "Run has already finished")
            activities = tuple(
                a.model_copy(
                    update={
                        "status": "cancelled",
                        "message": "Cancelled after an attempt began; accepted writes remain"
                        if a.attempts
                        else "Not started: cancelled before an attempt",
                    }
                )
                if a.status in ("queued", "running", "retrying")
                else a
                for a in state.record.activities
            )
            self.change(
                actor,
                state,
                request.reason,
                action="council_run_cancelled",
                status="cancelled",
                control_version=state.record.control_version + 1,
                finished_at=self.cases.clock(),
                verification_status="failed"
                if state.issues
                else "interrupted"
                if state.record.verification_status == "running"
                else state.record.verification_status,
                verification=None if not state.issues else report(self.cases, state.issues),
                activities=activities,
                outputs=(),
                advisor=None,
            )
            state.cancellation.set()
            return self.view(actor, case_id, run_id)

    @overload
    def tool(
        self,
        actor: Principal,
        state: RunState,
        member: TeamMember,
        tool: Literal[Tool.CASE],
        reference: EvidenceReference | None = None,
    ) -> CaseContext: ...
    @overload
    def tool(
        self,
        actor: Principal,
        state: RunState,
        member: TeamMember,
        tool: Literal[Tool.EVIDENCE],
        reference: EvidenceReference | None = None,
    ) -> tuple[LinkedEvidenceView, ...]: ...
    @overload
    def tool(
        self,
        actor: Principal,
        state: RunState,
        member: TeamMember,
        tool: Literal[Tool.CALCULATIONS],
        reference: EvidenceReference | None = None,
    ) -> tuple[CalculationContext, ...]: ...
    def tool(
        self,
        actor: Principal,
        state: RunState,
        member: TeamMember,
        tool: Tool,
        reference: EvidenceReference | None = None,
    ) -> CaseContext | tuple[LinkedEvidenceView, ...] | tuple[CalculationContext, ...]:
        self.state(actor, state.record.case_id, state.record.id)
        self.cases.require_write(actor, state.record.case_id)
        if actor.subject_id != state.record.actor_id:
            self.cases.fail(
                actor, state.record.case_id, 403, "Tool use requires the approved run actor"
            )
        if (
            tool not in DEFINITIONS[member.specialist].tools
            or member not in state.record.team.members
        ):
            self.cases.fail(actor, state.record.case_id, 403, "Specialist tool capability denied")
        snapshot = state.record.team.snapshot
        if tool == Tool.CASE:
            if reference is not None and reference != EvidenceReference(
                record_id=snapshot.case.id, version=snapshot.case.version
            ):
                self.cases.fail(actor, snapshot.case.id, 404, "Tool reference not selected")
            value = CaseContext.model_validate(snapshot.case.model_dump())
            self.check_domains(actor, state, member, value.model_dump(mode="json"))
            return value
        if tool == Tool.EVIDENCE:
            values = tuple(
                e
                for e in snapshot.evidence
                if reference is None
                or (
                    e.excerpt.record.id == reference.record_id
                    and e.excerpt.record.version == reference.version
                )
            )
        else:
            calculations = tuple(
                calculation_context(c)
                for c in snapshot.calculations
                if reference is None
                or (c.id == reference.record_id and c.version == reference.version)
            )
            if reference is not None and not calculations:
                self.cases.fail(actor, snapshot.case.id, 404, "Tool reference not selected")
            self.check_domains(
                actor, state, member, [c.model_dump(mode="json") for c in calculations]
            )
            return calculations
        if reference is not None and not values:
            self.cases.fail(actor, snapshot.case.id, 404, "Tool reference not selected")
        self.check_domains(actor, state, member, [v.model_dump(mode="json") for v in values])
        return values

    def check_domains(
        self, actor: Principal, state: RunState, member: TeamMember, value: object
    ) -> None:
        try:
            require_domains(value, DEFINITIONS[member.specialist].domains)
        except ValueError:
            self.cases.fail(actor, state.record.case_id, 403, "Specialist context domain denied")

    def provider_input(
        self,
        actor: Principal,
        state: RunState,
        member: TeamMember,
        attempt: int,
        peers: tuple[SpecialistOutput, ...] = (),
    ) -> SpecialistInput:
        self.state(actor, state.record.case_id, state.record.id)
        if (
            member not in state.record.team.members
            or attempt < 1
            or attempt > member.limits.retries + 1
            or actor.subject_id != state.record.actor_id
        ):
            self.cases.fail(
                actor,
                state.record.case_id,
                403,
                "Provider input must match the approved actor, member and attempt",
            )
        self.cases.require_write(actor, state.record.case_id)
        tools = DEFINITIONS[member.specialist].tools
        request = SpecialistInput(
            run_id=state.record.id,
            provider_contract_version="1.2" if state.record.team.adaptive else "1.1",
            round_number=state.record.current_round,
            member=member,
            attempt=attempt,
            case=self.tool(actor, state, member, Tool.CASE) if Tool.CASE in tools else None,
            evidence=self.tool(actor, state, member, Tool.EVIDENCE)
            if Tool.EVIDENCE in tools
            else (),
            calculations=self.tool(actor, state, member, Tool.CALCULATIONS)
            if Tool.CALCULATIONS in tools
            else (),
            user_assumptions=tuple(
                AssumptionContext.model_validate(c.model_dump())
                for c in state.record.team.snapshot.user_assumptions
            )
            if Tool.CASE in tools
            else (),
            prior_round_feedback=tuple(
                RoundFeedback(
                    round_number=r.round_number,
                    specialist=o.specialist,
                    uncertainties=o.uncertainties,
                    counterarguments=o.counterarguments,
                )
                for r in state.record.round_results[-1:]
                for o in r.outputs
            )
            if member.specialist == Specialist.RISK and state.record.current_round > 1
            else (),
            peer_outputs=peers
            if member.specialist in (Specialist.VERIFIER, Specialist.ADVISOR)
            else (),
        )
        self.check_domains(actor, state, member, request.model_dump(mode="json"))
        return request
