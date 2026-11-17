"""Local asynchronous bounded executor. Providers never write or certify authority."""

import asyncio
from uuid import UUID

from dis_os.case_service import CaseService, WorkflowError
from dis_os.contracts import Principal
from dis_os.council_contracts import (
    ActivityStatus,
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
            if state.cancellation.is_set() or state.record.status in TERMINAL:
                raise asyncio.CancelledError
            # Authorization may change while this attempt waits for global capacity.
            self.service.state(actor, state.record.case_id, state.record.id)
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
        previous = next(a for a in state.record.activities if a.specialist == member.specialist)
        self.service.change(
            actor,
            state,
            message,
            role=member.specialist,
            activity=RoleActivity(
                specialist=member.specialist,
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
            peers = tuple(o for r, o in state.candidates.items() if r != Specialist.ADVISOR)
            for role, output in state.candidates.items():
                _, issues = verify_output(
                    cases,
                    actor,
                    state.record.team.snapshot,
                    role,
                    output.model_dump(mode="json"),
                    peers if role == Specialist.ADVISOR else None,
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

    async def execute(self, actor: Principal, state: RunState) -> None:
        try:
            async with asyncio.timeout(state.record.team.limits.duration_ms / 1000):
                self.service.change(
                    actor, state, "Risk assessment begins before peer conclusions", status="running"
                )
                members = {m.specialist: m for m in state.record.team.members}
                if not await self.one(actor, state, members[Specialist.RISK]):
                    self.finish(actor, state, "blocked" if state.issues else "failed")
                    return
                local = asyncio.Semaphore(state.record.team.limits.concurrency)

                async def preparatory(member: TeamMember) -> bool:
                    async with local:
                        return await self.one(actor, state, member)

                outcomes = await asyncio.gather(
                    *(
                        preparatory(m)
                        for m in members.values()
                        if m.specialist
                        not in (Specialist.RISK, Specialist.VERIFIER, Specialist.ADVISOR)
                    )
                )
                if state.record.status in TERMINAL:
                    return
                if state.issues:
                    self.finish(actor, state, "blocked")
                    return
                peers = tuple(state.candidates.values())
                self.service.change(
                    actor,
                    state,
                    "Verification phase started; no output released",
                    verification_status="running",
                )
                if not await self.one(actor, state, members[Specialist.VERIFIER], peers):
                    self.finish(actor, state, "blocked" if state.issues else "failed")
                    return
                # A verifier specialist is advisory. This server pass is the mandatory boundary.
                for output in tuple(state.candidates.values()):
                    _, issues = verify_output(
                        self.service.cases,
                        actor,
                        state.record.team.snapshot,
                        output.specialist,
                        output.model_dump(mode="json"),
                    )
                    state.issues += issues
                self.service.change(
                    actor,
                    state,
                    "Server verification boundary evaluated exact references",
                    action="council_verified",
                    verification=report(self.service.cases, state.issues) if state.issues else None,
                )
                if state.issues:
                    self.finish(actor, state, "blocked")
                    return
                if not await self.one(
                    actor, state, members[Specialist.ADVISOR], tuple(state.candidates.values())
                ):
                    self.finish(actor, state, "blocked" if state.issues else "failed")
                    return
                self.finish(actor, state, "completed" if all(outcomes) else "partial")
        except TimeoutError:
            self.finish(actor, state, "timed_out")
        except WorkflowError:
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
                self.finish(actor, state, "cancelled")
            raise
