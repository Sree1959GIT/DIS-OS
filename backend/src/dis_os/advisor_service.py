"""Deterministic planning rules. Never invokes a provider or council runtime."""

import hashlib
import json
from uuid import UUID, uuid4

from pydantic import ValidationError

from dis_os.advisor_contracts import (
    AdvisorInput,
    AdvisorPlan,
    AdvisorPlanSummary,
    AdvisorProposal,
    ApproveAdvisorPlan,
    PlannedPerspective,
    PlanningApproval,
    PlanningEvidence,
    SaveAdvisorPlan,
    SavedPlanningContext,
    Understanding,
)
from dis_os.advisor_store import AdvisorStore
from dis_os.case_service import CaseService, WorkflowError
from dis_os.contracts import ContextDomain, Principal, Role
from dis_os.council_contracts import Specialist
from dis_os.specialists import ADAPTIVE_REGISTRY

DEFINITIONS = {d.id: d for d in ADAPTIVE_REGISTRY.definitions}
MANDATORY = {Specialist.RISK, Specialist.VERIFIER, Specialist.ADVISOR}


def digest(value: object) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()


class AdvisorService:
    def __init__(self, cases: CaseService, store: AdvisorStore) -> None:
        self.cases, self.store = cases, store

    def contexts(self, actor: Principal, data: AdvisorInput) -> tuple[SavedPlanningContext, ...]:
        values: list[SavedPlanningContext] = []
        seen: set[UUID] = set()
        for selected in data.contexts:
            case = self.cases.require_case(actor, selected.case.record_id)
            if case.id in seen or len(set(selected.fields)) != len(selected.fields):
                raise WorkflowError(422, "Select each decision and context field only once")
            seen.add(case.id)
            if case.version != selected.case.version:
                raise WorkflowError(
                    409, "Saved context changed; inspect and confirm its current version"
                )
            intent = case.intent
            available = {
                "question": case.question,
                "goal": intent.desired_outcome if intent else None,
                "timing": intent.timing if intent else None,
                "constraints": case.constraints,
                "assumptions": intent.assumptions if intent else (),
                "uncertainties": intent.uncertainties if intent else (),
            }
            try:
                kept = Understanding.model_validate(
                    {name: available[name] for name in selected.fields}
                )
            except ValidationError:
                raise WorkflowError(
                    422, "Selected fields exceed bounds; explicitly choose less context"
                ) from None
            memory: list[PlanningEvidence] = []
            if len(set((r.record_id, r.version) for r in selected.memory)) != len(selected.memory):
                raise WorkflowError(422, "Select each exact source reference only once")
            for ref in selected.memory:
                record = self.cases.require_memory(actor, case.id, ref.record_id, ref.version)
                source = (
                    self.cases.require_memory(
                        actor, case.id, record.source_record.record_id, record.source_record.version
                    )
                    if record.source_record
                    else None
                )
                memory.append(
                    PlanningEvidence(
                        record=record,
                        captured_source=source,
                        freshness=self.cases.view(actor, record).freshness,
                    )
                )
            values.append(
                SavedPlanningContext(
                    case=selected.case,
                    title=case.title,
                    updated_at=case.updated_at,
                    selected_fields=selected.fields,
                    values=kept,
                    memory=tuple(memory),
                    user_correction=selected.correction,
                )
            )
        return tuple(values)

    def preview(self, actor: Principal, data: AdvisorInput) -> AdvisorProposal:
        with self.cases.store.transaction():
            actor.ensure_current()
            contexts = self.contexts(actor, data)
            merged = Understanding()
            for context in contexts:
                merged = Understanding.model_validate(
                    merged.model_dump() | context.values.model_dump(exclude_defaults=True)
                )
            summary = Understanding.model_validate(
                merged.model_dump() | data.understanding.model_dump(exclude_defaults=True)
            )
            if data.unknown_fields:
                summary = Understanding.model_validate(
                    summary.model_dump()
                    | {
                        name: ()
                        if name in {"constraints", "assumptions", "uncertainties"}
                        else None
                        for name in data.unknown_fields
                    }
                )
            if not summary.question:
                raise WorkflowError(
                    422, "Confirm a specific decision question before proposing a team"
                )
            prefs = data.preferences
            if set(prefs.requested) & set(prefs.excluded):
                raise WorkflowError(422, "A role cannot be both requested and excluded")
            if MANDATORY & set(prefs.excluded):
                raise WorkflowError(
                    422, "Risk, Verifier and Advisor cannot be removed from a specialist team"
                )
            team = data.impact == "complex" or bool(prefs.requested) or prefs.breadth == "more"
            selected = set(MANDATORY) | {Specialist.BUSINESS} if team else set()
            if team and (contexts or summary.uncertainties):
                selected.add(Specialist.LIBRARIAN)
            if team and summary.timing:
                selected.add(Specialist.PLANNER)
            if team and prefs.breadth == "fewer":
                selected = set(MANDATORY) | {Specialist.BUSINESS}
            if team and prefs.breadth == "more":
                selected |= {Specialist.LIBRARIAN, Specialist.PLANNER}
            selected |= set(prefs.requested)
            selected -= set(prefs.excluded)
            edits = {edit.role: edit.question for edit in data.assignments}
            if len(edits) != len(data.assignments):
                raise WorkflowError(422, "Assigned questions must name distinct roles")
            perspectives: list[PlannedPerspective] = []
            missing = [
                "No provider time/cost measurement or executable schedule exists for this plan"
            ]
            for name in ("goal", "constraints", "timing", "uncertainties"):
                if not getattr(summary, name):
                    missing.append(
                        f"{name.replace('_', ' ').capitalize()} not supplied; remains unknown"
                    )
            for context in contexts:
                for item in context.memory:
                    missing.append(
                        f"Planning reference {item.record.id} v{item.record.version}: "
                        f"{item.freshness}, {item.record.lifecycle}; not factual support"
                    )
            if not team:
                perspectives.append(
                    PlannedPerspective(
                        role="conversation_advisor",
                        name="One-to-one advisor (offline)",
                        required=True,
                        reason="Your chosen scope can stay one-to-one for clarification",
                        question=edits.get("conversation_advisor", summary.question),
                        domains=(ContextDomain.CASE_CONTEXT,),
                        expected_contribution="Rule-guided clarification, not expert judgment",
                    )
                )
            else:
                for definition in ADAPTIVE_REGISTRY.definitions:
                    if definition.id not in selected:
                        continue
                    reasons = {
                        Specialist.BUSINESS: "Compare your stated objective and constraints",
                        Specialist.LIBRARIAN: "Review provenance, currentness and missing evidence",
                        Specialist.PLANNER: "Clarify timing and dependencies",
                        Specialist.RISK: "Mandatory early challenge to assumptions and downside",
                        Specialist.VERIFIER: "Mandatory reference checks, not semantic truth",
                        Specialist.ADVISOR: "Assemble verified items; never make the choice",
                    }
                    perspectives.append(
                        PlannedPerspective(
                            role=definition.id,
                            name=definition.name,
                            required=definition.required,
                            reason=reasons.get(
                                definition.id,
                                "Requested perspective; applicability needs review",
                            ),
                            question=edits.get(
                                definition.id,
                                f"{definition.purpose[:350]} Decision: {summary.question}"[:500],
                            ),
                            domains=definition.domains,
                            expected_contribution=definition.purpose,
                        )
                    )
                if Specialist.QUANTITATIVE in selected:
                    missing.append(
                        "Explicit numerical model, units and inputs still needed; none are invented"
                    )
                if Specialist.GEOPOLITICAL in selected:
                    missing.append("Neutral supplied-source review only; no research or advocacy")
            omitted = tuple(
                f"{d.name} omitted: "
                + (
                    "your preference reduces coverage"
                    if d.id in prefs.excluded
                    else "not required by these answers/preferences"
                )
                for d in ADAPTIVE_REGISTRY.definitions
                if d.id not in selected
            )
            result = AdvisorProposal(
                mode="specialist_team" if team else "one_to_one",
                explanation=(
                    "Your explicit impact or role preference expands the proposed discussion room"
                    if team
                    else (
                        "One-to-one clarification is sufficient for now. A later executing council "
                        "would still require Risk, Verifier and Advisor"
                    )
                ),
                summary=summary,
                contexts=contexts,
                perspectives=tuple(perspectives),
                missing_information=tuple(missing),
                omissions=omitted,
                digest="",
            )
            content = {
                "input": data.model_dump(mode="json"),
                "proposal": result.model_dump(mode="json", exclude={"digest"}),
            }
            if len(json.dumps(content).encode()) > 20000:
                raise WorkflowError(
                    422, "Planning context exceeds20000bytes; explicitly select less context"
                )
            actor.ensure_current()
            return result.model_copy(update={"digest": digest(content)})

    def readable(self, actor: Principal, record: AdvisorPlan) -> None:
        actor.ensure_current()
        for context in record.proposal.contexts:
            old = self.cases.store.case_at(
                actor, context.case.record_id, record.created_at, context.case.version
            )
            if old is None:
                self.cases.fail(actor, None, 404, "Planning history unavailable")
            for item in context.memory:
                self.cases.require_memory(
                    actor, context.case.record_id, item.record.id, item.record.version
                )
                if item.captured_source:
                    source = item.captured_source
                    self.cases.require_memory(
                        actor, context.case.record_id, source.id, source.version
                    )
        actor.ensure_current()

    def get(self, actor: Principal, plan: UUID, version: int | None = None) -> AdvisorPlan:
        record = self.store.get(actor, plan, version)
        if record is None:
            self.cases.fail(actor, None, 404, "Planning record unavailable")
        self.readable(actor, record)
        return record

    def listing(self, actor: Principal) -> tuple[AdvisorPlanSummary, ...]:
        with self.cases.store.transaction():
            results = []
            for record in self.store.latest(actor):
                try:
                    self.readable(actor, record)
                except WorkflowError as error:
                    if error.status not in (403, 404):
                        raise
                    continue
                results.append(
                    AdvisorPlanSummary(
                        id=record.id,
                        version=record.version,
                        question=record.proposal.summary.question or "Decision plan",
                        approved_for_planning=record.approval is not None,
                        created_at=record.created_at,
                    )
                )
            return tuple(results)

    def replay(self, actor: Principal, key: UUID, request_digest: str) -> AdvisorPlan | None:
        saved = self.store.requests.get(
            (actor.tenant_id, actor.workspace_id, actor.subject_id, key)
        )
        if saved:
            if saved[0] != request_digest:
                raise WorkflowError(409, "Idempotency key belongs to different planning content")
            return self.get(actor, saved[1], saved[2])
        return None

    def save(
        self, actor: Principal, data: SaveAdvisorPlan, plan_id: UUID | None = None
    ) -> AdvisorPlan:
        with self.cases.store.transaction():
            self.cases.require_write(actor, None)
            request_digest = digest(
                {"operation": "save", "plan": str(plan_id), "data": data.model_dump(mode="json")}
            )
            if old_request := self.replay(actor, data.idempotency_key, request_digest):
                return old_request
            old = self.get(actor, plan_id) if plan_id else None
            if data.expected_version != (old.version if old else 0):
                raise WorkflowError(409, "Plan changed; reload before editing")
            proposal = self.preview(actor, data.input)
            if proposal.digest != data.preview_digest:
                raise WorkflowError(
                    409, "Proposal or selected context changed; preview the exact scope again"
                )
            identifier = old.id if old else uuid4()
            version = old.version + 1 if old else 1
            event = self.cases.event(
                actor, "advisor_plan_saved", None, identifier, version, data.reason
            )
            record = AdvisorPlan(
                id=identifier,
                version=version,
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                owner_id=old.owner_id if old else actor.subject_id,
                actor_id=actor.subject_id,
                allowed_roles=tuple(Role),
                created_at=self.cases.clock(),
                reason=data.reason,
                input=data.input,
                proposal=proposal,
                audit_event_id=event.id,
            )
            try:
                self.store.commit(actor, record, event, data.idempotency_key, request_digest)
            except ValueError as error:
                raise WorkflowError(409, str(error)) from error
            return record

    def approve(self, actor: Principal, plan: UUID, data: ApproveAdvisorPlan) -> AdvisorPlan:
        with self.cases.store.transaction():
            self.cases.require_write(actor, None)
            request_digest = digest(
                {"operation": "approve", "plan": str(plan), "data": data.model_dump(mode="json")}
            )
            if old_request := self.replay(actor, data.idempotency_key, request_digest):
                return old_request
            old = self.get(actor, plan)
            if old.version != data.expected_version or old.approval:
                raise WorkflowError(409, "Approval needs the exact current unapproved plan version")
            current = self.preview(actor, old.input)
            if current.digest != old.proposal.digest or data.proposal_digest != current.digest:
                raise WorkflowError(
                    409, "Current context/scope changed; revise and review before approval"
                )
            event = self.cases.event(
                actor, "advisor_plan_approved", None, plan, old.version + 1, data.reason
            )
            record = old.model_copy(
                update={
                    "version": old.version + 1,
                    "actor_id": actor.subject_id,
                    "created_at": self.cases.clock(),
                    "reason": data.reason,
                    "audit_event_id": event.id,
                    "approval": PlanningApproval(
                        actor_id=actor.subject_id,
                        proposal_version=old.version,
                        proposal_digest=current.digest,
                        occurred_at=self.cases.clock(),
                        reason=data.reason,
                    ),
                }
            )
            self.store.commit(actor, record, event, data.idempotency_key, request_digest)
            return record
