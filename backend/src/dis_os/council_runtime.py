"""Local asynchronous bounded executor. Providers never write or certify authority."""

import asyncio
from uuid import UUID

from dis_os.auth_guard import security_operation
from dis_os.case_service import CaseService, WorkflowError
from dis_os.contracts import Principal
from dis_os.council_contracts import (
    ActivityStatus,
    CouncilRound,
    CouncilRunView,
    ProviderReply,
    RoleActivity,
    RunStatus,
    Specialist,
    SpecialistInput,
    SpecialistOutput,
    StartCouncil,
    TeamMember,
    VerificationIssue,
    VerificationStatus,
)
from dis_os.council_provider import SpecialistProvider, TransientProviderFailure
from dis_os.council_service import CouncilService, units
from dis_os.council_store import TERMINAL, RunState
from dis_os.council_verifier import report, verify_output


class CouncilRuntime:
    def __init__(self, service: CouncilService, provider: SpecialistProvider) -> None:
        self.service, self.provider = service, provider
        self.slots = asyncio.Semaphore(2)
        self.tasks: set[asyncio.Task[None]] = set()
        self.provider_tasks: set[asyncio.Task[ProviderReply]] = set()

    def provider_done(self, task: asyncio.Task[ProviderReply]) -> None:
        self.provider_tasks.discard(task)
        if not task.cancelled():
            task.exception()  # Consume late failures without exposing provider text.

    async def dispatch(
        self, actor: Principal, request: SpecialistInput, state: RunState
    ) -> ProviderReply:
        # A slow/cooperatively cancelled response retains its global slot until it exits.
        async with self.slots:
            if (
                state.cancellation.is_set()
                or state.record.status in TERMINAL
                or request.round_number != state.record.current_round
            ):
                raise asyncio.CancelledError
            # Authorization may change while this attempt waits for global capacity.
            self.service.state(actor, state.record.case_id, state.record.id)
            expected = self.service.provider_input(
                actor,
                state,
                request.member,
                request.attempt,
                tuple(state.candidates.values())
                if request.member.specialist in (Specialist.VERIFIER, Specialist.ADVISOR)
                else (),
            )
            if request != expected:
                self.service.cases.fail(
                    actor,
                    state.record.case_id,
                    403,
                    "Provider payload differs from the exact authorized projection",
                )
            self.service.check_domains(
                actor, state, request.member, request.model_dump(mode="json")
            )
            return await self.provider.execute(request, state.cancellation)

    def start(
        self, actor: Principal, case_id: UUID, plan_id: UUID, data: StartCouncil
    ) -> CouncilRunView:
        state, created = self.service.approve(actor, case_id, plan_id, data)
        if created:
            task = asyncio.create_task(self.execute(actor, state))
            self.tasks.add(task)
            task.add_done_callback(self.tasks.discard)
        return self.service.view(actor, case_id, state.record.id)

    async def close(self) -> None:
        for task in tuple(self.tasks):
            task.cancel()
        await asyncio.gather(*tuple(self.tasks), return_exceptions=True)
        for pending in tuple(self.provider_tasks):
            pending.cancel()
        if self.provider_tasks:
            await asyncio.wait(tuple(self.provider_tasks), timeout=1)

    def activity(
        self,
        actor: Principal,
        state: RunState,
        member: TeamMember,
        status: ActivityStatus,
        attempt: int,
        message: str,
    ) -> None:
        previous = next(
            a
            for a in state.record.activities
            if a.specialist == member.specialist and a.round_number == state.record.current_round
        )
        self.service.change(
            actor,
            state,
            message,
            role=member.specialist,
            activity=RoleActivity(
                specialist=member.specialist,
                round_number=state.record.current_round,
                status=status,
                attempts=attempt,
                message=message,
                token_units=previous.token_units
                + (member.limits.token_units if status == "running" else 0),
                cost_microusd=previous.cost_microusd
                + (member.limits.cost_microusd if status == "running" else 0),
            ),
            token_units=state.reserved_tokens,
            simulated_cost_microusd=state.reserved_cost,
        )

    async def one(
        self,
        actor: Principal,
        state: RunState,
        member: TeamMember,
        peers: tuple[SpecialistOutput, ...] = (),
    ) -> bool:
        for attempt in range(1, member.limits.retries + 2):
            if state.record.status in TERMINAL or state.cancellation.is_set():
                return False
            round_number = state.record.current_round
            request = self.service.provider_input(actor, state, member, attempt, peers)
            # Reserve the entire attempt allowance before dispatch, including failed attempts.
            charge = member.limits.token_units
            cost = member.limits.cost_microusd
            limits = state.record.team.limits
            if (
                units(request.model_dump(mode="json")) >= charge
                or cost < charge
                or state.reserved_tokens + charge > limits.token_units
                or state.reserved_cost + cost > limits.cost_microusd
            ):
                self.activity(
                    actor,
                    state,
                    member,
                    "budget_exhausted",
                    attempt,
                    "Attempt declined: simulated budget is insufficient",
                )
                return False
            state.reserved_tokens += charge
            state.reserved_cost += cost
            self.activity(
                actor, state, member, "running", attempt, "Bounded simulated attempt started"
            )
            try:
                pending = asyncio.create_task(self.dispatch(actor, request, state))
                self.provider_tasks.add(pending)
                pending.add_done_callback(self.provider_done)
                try:
                    done, _ = await asyncio.wait({pending}, timeout=member.limits.timeout_ms / 1000)
                    if not done:
                        raise TimeoutError
                    reply = pending.result()
                finally:
                    if not pending.done():
                        pending.cancel()
                if state.record.status in TERMINAL or state.cancellation.is_set():
                    return False
                if round_number != state.record.current_round:
                    return False
                # Reauthorize after awaiting the untrusted provider.
                self.service.state(actor, state.record.case_id, state.record.id)
                total = units(request.model_dump(mode="json")) + units(reply.payload)
                if (
                    max(total, reply.reported_token_units) > charge
                    or max(total, reply.reported_cost_microusd) > cost
                ):
                    self.activity(
                        actor,
                        state,
                        member,
                        "budget_exhausted",
                        attempt,
                        "Response withheld: simulated attempt budget exceeded",
                    )
                    return False
                output, issues = verify_output(
                    self.service.cases,
                    actor,
                    state.record.team.snapshot,
                    member.specialist,
                    reply.payload,
                    peers if member.specialist == Specialist.ADVISOR else None,
                    registry_version=member.registry_version,
                )
                if issues or output is None:
                    state.issues += issues
                    self.activity(
                        actor,
                        state,
                        member,
                        "blocked",
                        attempt,
                        "Server verification withheld an invalid output",
                    )
                    return False
                state.candidates[member.specialist] = output
                self.activity(
                    actor,
                    state,
                    member,
                    "completed",
                    attempt,
                    "Structured output passed server verification",
                )
                return True
            except TransientProviderFailure:
                if attempt <= member.limits.retries:
                    self.activity(
                        actor,
                        state,
                        member,
                        "retrying",
                        attempt,
                        "Transient simulator failure; one bounded retry permitted",
                    )
                    continue
                self.activity(
                    actor,
                    state,
                    member,
                    "failed",
                    attempt,
                    "Transient simulator failure; retry allowance exhausted",
                )
            except TimeoutError:
                self.activity(
                    actor,
                    state,
                    member,
                    "timed_out",
                    attempt,
                    "Attempt timed out; no implicit retry",
                )
            except WorkflowError:
                state.issues += (
                    VerificationIssue(
                        specialist=member.specialist,
                        code="scope_denied",
                        message="Access changed; output withheld",
                    ),
                )
                self.activity(
                    actor, state, member, "blocked", attempt, "Access changed; output withheld"
                )
            except Exception:
                self.activity(
                    actor,
                    state,
                    member,
                    "failed",
                    attempt,
                    "Simulated provider failed; no raw provider content disclosed",
                )
            return False
        return False

    def finish(self, actor: Principal, state: RunState, status: RunStatus) -> None:
        with self.service.store.transaction():
            if state.record.status in TERMINAL:
                return
            self.finish_locked(actor, state, status)

    def finish_locked(self, actor: Principal, state: RunState, status: RunStatus) -> None:
        # One evaluation time, with the established adapter locks held until the
        # result/audit append. No await or provider decision can bypass this pass.
        at = self.service.cases.clock()
        cases = CaseService(self.service.cases.store, self.service.cases.audit, lambda: at)
        if status in ("completed", "partial"):
            self.service.state(actor, state.record.case_id, state.record.id)
            for prior in state.record.round_results:
                for output in prior.outputs + ((prior.advisor,) if prior.advisor else ()):
                    _, issues = verify_output(
                        cases,
                        actor,
                        state.record.team.snapshot,
                        output.specialist,
                        output.model_dump(mode="json"),
                        prior.outputs if output.specialist == Specialist.ADVISOR else None,
                        registry_version=state.record.team.registry_version,
                    )
                    state.issues += issues
            peers = tuple(o for r, o in state.candidates.items() if r != Specialist.ADVISOR)
            for role, output in state.candidates.items():
                _, issues = verify_output(
                    cases,
                    actor,
                    state.record.team.snapshot,
                    role,
                    output.model_dump(mode="json"),
                    peers if role == Specialist.ADVISOR else None,
                    registry_version=state.record.team.registry_version,
                )
                state.issues += issues
        if status == "failed":
            if any(a.status == "budget_exhausted" for a in state.record.activities):
                status = "budget_exhausted"
            elif any(a.status == "timed_out" for a in state.record.activities):
                status = "timed_out"
        outputs = tuple(o for role, o in state.candidates.items() if role != Specialist.ADVISOR)
        mandatory = {Specialist.RISK, Specialist.VERIFIER, Specialist.ADVISOR}
        released = (
            status in ("completed", "partial")
            and not state.issues
            and mandatory <= state.candidates.keys()
            and (
                not state.record.team.adaptive
                or len(state.record.round_results) == state.record.team.adaptive.rounds
            )
        )
        if status in ("completed", "partial") and not released:
            status = "blocked" if state.issues else "failed"
        verification_status: VerificationStatus = (
            "passed"
            if released
            else "failed"
            if state.issues
            else "interrupted"
            if state.record.verification_status == "running"
            else "not_started"
        )
        self.service.change(
            actor,
            state,
            "Run finished; accepted audit writes remain",
            action="council_run_finished",
            status=status,
            finished_at=self.service.cases.clock(),
            verification=report(cases, state.issues) if released or state.issues else None,
            verification_status=verification_status,
            outputs=outputs if released else (),
            advisor=state.candidates.get(Specialist.ADVISOR) if released else None,
            token_units=state.reserved_tokens,
            simulated_cost_microusd=state.reserved_cost,
            activities=tuple(
                a.model_copy(
                    update={
                        "status": "interrupted" if a.attempts else "cancelled",
                        "message": "Interrupted after an attempt began; accepted writes remain"
                        if a.attempts
                        else "Not started: run finished before an attempt",
                    }
                )
                if a.status in ("queued", "running", "retrying")
                else a
                for a in state.record.activities
            ),
        )

    async def review_round(self, actor: Principal, state: RunState) -> bool | None:
        members = {m.specialist: m for m in state.record.team.members}
        if not await self.one(actor, state, members[Specialist.RISK]):
            return None
        outcomes = []
        phases = state.record.team.schedule.phases if state.record.team.schedule else ()
        if phases:
            batches = [
                p.specialists
                for p in phases
                if p.round_number == state.record.current_round and p.phase == "preparation"
            ]
        else:
            roles = [
                m.specialist
                for m in members.values()
                if m.specialist not in (Specialist.RISK, Specialist.VERIFIER, Specialist.ADVISOR)
            ]
            size = state.record.team.limits.concurrency
            batches = [tuple(roles[i : i + size]) for i in range(0, len(roles), size)]
        for batch in batches:
            outcomes.extend(
                await asyncio.gather(*(self.one(actor, state, members[r]) for r in batch))
            )
        if state.record.status in TERMINAL or state.issues:
            return None
        self.service.change(
            actor,
            state,
            "Verification phase started; no output released",
            verification_status="running",
        )
        if not await self.one(
            actor, state, members[Specialist.VERIFIER], tuple(state.candidates.values())
        ):
            return None
        for output in tuple(state.candidates.values()):
            _, issues = verify_output(
                self.service.cases,
                actor,
                state.record.team.snapshot,
                output.specialist,
                output.model_dump(mode="json"),
                registry_version=state.record.team.registry_version,
            )
            state.issues += issues
        self.service.change(
            actor,
            state,
            "Server verification boundary evaluated exact references",
            action="council_verified",
            verification=report(self.service.cases, state.issues) if state.issues else None,
        )
        if state.issues or not await self.one(
            actor, state, members[Specialist.ADVISOR], tuple(state.candidates.values())
        ):
            return None
        if state.record.team.adaptive:
            with self.service.store.transaction():
                self.service.state(actor, state.record.case_id, state.record.id)
                at = self.service.cases.clock()
                checking = CaseService(
                    self.service.cases.store, self.service.cases.audit, lambda: at
                )
                peers = tuple(o for r, o in state.candidates.items() if r != Specialist.ADVISOR)
                for output in state.candidates.values():
                    _, issues = verify_output(
                        checking,
                        actor,
                        state.record.team.snapshot,
                        output.specialist,
                        output.model_dump(mode="json"),
                        peers if output.specialist == Specialist.ADVISOR else None,
                        registry_version=state.record.team.registry_version,
                    )
                    state.issues += issues
                if state.issues or state.record.status in TERMINAL:
                    return None
                result = CouncilRound(
                    round_number=state.record.current_round,
                    verification=report(checking, ()),
                    outputs=peers,
                    advisor=state.candidates[Specialist.ADVISOR],
                )
                self.service.change(
                    actor,
                    state,
                    f"Round {state.record.current_round} verified; final release still pending",
                    action="council_round_finished",
                    round_results=state.record.round_results + (result,),
                )
        return all(outcomes)

    async def execute(self, actor: Principal, state: RunState) -> None:
        try:
            async with asyncio.timeout(state.record.team.limits.duration_ms / 1000):
                complete = True
                rounds = state.record.team.adaptive.rounds if state.record.team.adaptive else 1
                for number in range(1, rounds + 1):
                    if state.record.status in TERMINAL:
                        return
                    state.candidates.clear()
                    self.service.change(
                        actor,
                        state,
                        "Risk assessment begins before peer conclusions"
                        if number == 1
                        else f"Round {number}: Risk begins without peer conclusions",
                        status="running",
                        current_round=number,
                    )
                    outcome = await self.review_round(actor, state)
                    if state.record.status in TERMINAL:
                        return
                    if outcome is None:
                        self.finish(actor, state, "blocked" if state.issues else "failed")
                        return
                    complete = complete and outcome
                self.finish(actor, state, "completed" if complete else "partial")
        except TimeoutError:
            self.finish(actor, state, "timed_out")
        except WorkflowError as error:
            if actor.auth is not None and error.status == 401:
                with security_operation():
                    self.service.store.interrupt_authorization(
                        state.record.id, self.service.cases.clock()
                    )
                return
            state.issues += (
                VerificationIssue(
                    specialist=Specialist.VERIFIER,
                    code="scope_denied",
                    message="Snapshot access denied; output withheld",
                ),
            )
            self.finish(actor, state, "blocked")
        except asyncio.CancelledError:
            if state.record.status not in TERMINAL:
                try:
                    self.finish(actor, state, "cancelled")
                except WorkflowError as error:
                    if actor.auth is None or error.status != 401:
                        raise
                    with security_operation():
                        self.service.store.interrupt_authorization(
                            state.record.id, self.service.cases.clock()
                        )
            raise
