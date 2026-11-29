"""User-controlled roadmap and outcome workflows; all references authorized on use."""

import hashlib
from datetime import timedelta
from decimal import Decimal
from typing import NoReturn
from uuid import UUID, uuid4

from dis_os.case_service import WorkflowError
from dis_os.contracts import EvidenceReference, Principal, Role
from dis_os.decision_contracts import ForecastRecord, SelectionRecord
from dis_os.decision_service import DecisionService
from dis_os.outcome_scores import score_outcomes
from dis_os.review_contracts import (
    CheckinCreate,
    MilestoneCheckin,
    ObservationCreate,
    OutcomeObservation,
    OutcomeReview,
    PlanStatus,
    ReviewDetail,
    ReviewMemory,
    ReviewMutation,
    ReviewRecord,
    ReviewSummary,
    ReviewWorkspace,
    RoadmapAction,
    RoadmapActionCreate,
    RoadmapCreate,
    RoadmapRecord,
)
from dis_os.review_store import ReviewStore, review_action
from dis_os.review_validation import missing_plan, risk_delta, risk_hash


def exact(record: ReviewRecord | SelectionRecord | ForecastRecord) -> EvidenceReference:
    return EvidenceReference(record_id=record.id, version=record.version)


def summary(record: ReviewRecord) -> ReviewSummary:
    return ReviewSummary(
        id=record.id,
        revision=record.revision,
        kind=record.kind,
        created_at=record.freshness.created_at,
    )


class ReviewService:
    def __init__(self, decisions: DecisionService, store: ReviewStore) -> None:
        self.decisions, self.store, self.cases = decisions, store, decisions.cases

    def fail(
        self,
        actor: Principal,
        case_id: UUID,
        status: int,
        message: str,
        target: RoadmapRecord | None = None,
    ) -> NoReturn:
        self.cases.audit.append(
            self.cases.event(
                actor,
                "access_denied",
                case_id,
                target.id if target else None,
                target.version if target else None,
                reason=message,
                policy_version="business-1.5",
            )
        )
        raise WorkflowError(status, message)

    def require(
        self, actor: Principal, case_id: UUID, reference: EvidenceReference
    ) -> ReviewRecord:
        self.cases.require_case(actor, case_id)
        record = self.store.get(actor, case_id, reference.record_id)
        if record is None or record.version != reference.version:
            self.fail(actor, case_id, 404, "Review record not found")
        return record

    def selection(
        self, actor: Principal, case_id: UUID, reference: EvidenceReference
    ) -> SelectionRecord:
        record = self.decisions.require(actor, case_id, reference.record_id)
        if not isinstance(record, SelectionRecord) or record.version != reference.version:
            self.fail(actor, case_id, 404, "Selection not found")
        self.decisions.comparison(actor, record)
        return record

    def plan(self, actor: Principal, case_id: UUID, reference: EvidenceReference) -> RoadmapRecord:
        record = self.require(actor, case_id, reference)
        if not isinstance(record, RoadmapRecord):
            self.fail(actor, case_id, 404, "Roadmap not found")
        previous = record.previous_plan
        seen = {record.id}
        while previous:
            ancestor = self.require(actor, case_id, previous)
            if (
                not isinstance(ancestor, RoadmapRecord)
                or ancestor.id in seen
                or len(seen) > 300
                or ancestor.root_id != record.root_id
                or ancestor.selection != record.selection
            ):
                self.fail(actor, case_id, 404, "Roadmap history unavailable")
            self.selection(actor, case_id, ancestor.selection)
            seen.add(ancestor.id)
            previous = ancestor.previous_plan
        return record

    def plan_state(
        self, actor: Principal, plan: RoadmapRecord
    ) -> tuple[PlanStatus, PlanStatus, EvidenceReference | None]:
        action_ref = self.store.tail(actor, plan.case_id, "roadmap_action", plan.id)
        last = self.require(actor, plan.case_id, action_ref) if action_ref else None
        historical: PlanStatus = "draft"
        confirmation = None
        if isinstance(last, RoadmapAction):
            historical = (
                "confirmed"
                if last.action == "confirm"
                else "approved"
                if last.action == "approve"
                else "reconsideration_requested"
            )
            confirmation = exact(last) if last.action == "confirm" else last.confirmation
            if last.confirmation:
                bound = self.require(actor, plan.case_id, last.confirmation)
                if (
                    not isinstance(bound, RoadmapAction)
                    or bound.plan != exact(plan)
                    or bound.action != "confirm"
                ):
                    self.fail(actor, plan.case_id, 404, "Confirmation history unavailable")
        current = historical
        latest = self.store.tail(actor, plan.case_id, "roadmap", plan.selection.record_id)
        if latest != exact(plan):
            current = "superseded"
        elif (
            not self.decisions.store.is_current_selection(
                actor, plan.case_id, plan.selection.record_id
            )
            or self.cases.require_case(actor, plan.case_id).version != plan.lineage.case.version
            or self.cases.clock() >= plan.data.review_at
        ):
            current = "stale"
        selection = self.selection(actor, plan.case_id, plan.selection)
        comparison = self.decisions.comparison(actor, selection)
        if (
            current not in ("superseded", "reconsideration_requested")
            and self.cases.clock() >= comparison.freshness.review_at
        ):
            current = "stale"
        return historical, current, confirmation

    def detail(
        self, actor: Principal, case_id: UUID, record_id: UUID, audit: bool = True
    ) -> ReviewDetail:
        with self.store.transaction():
            record = self.require(actor, case_id, EvidenceReference(record_id=record_id, version=1))
            selected = self.selection(actor, case_id, record.selection)
            plan = (
                record
                if isinstance(record, RoadmapRecord)
                else self.plan(actor, case_id, record.plan)
                if isinstance(record, (RoadmapAction, MilestoneCheckin))
                else None
            )
            if plan is not None:
                self.plan(actor, case_id, exact(plan))
                if plan.selection != record.selection or plan.comparison != record.comparison:
                    self.fail(actor, case_id, 404, "Review record not found")
            if isinstance(record, MilestoneCheckin):
                previous_checkin = record.previous_checkin
                seen_checkins = {record.id}
                while previous_checkin:
                    prior_checkin = self.require(actor, case_id, previous_checkin)
                    if (
                        not isinstance(prior_checkin, MilestoneCheckin)
                        or prior_checkin.plan != record.plan
                        or prior_checkin.data.milestone != record.data.milestone
                        or prior_checkin.id in seen_checkins
                        or len(seen_checkins) > 300
                    ):
                        self.fail(actor, case_id, 404, "Check-in history unavailable")
                    seen_checkins.add(prior_checkin.id)
                    previous_checkin = prior_checkin.previous_checkin
            if isinstance(record, RoadmapAction) and record.confirmation:
                bound_confirmation = self.require(actor, case_id, record.confirmation)
                if (
                    not isinstance(bound_confirmation, RoadmapAction)
                    or bound_confirmation.action != "confirm"
                    or bound_confirmation.plan != record.plan
                ):
                    self.fail(actor, case_id, 404, "Confirmation history unavailable")
            if isinstance(record, OutcomeObservation):
                parent_record = self.decisions.require(
                    actor, case_id, record.data.forecast.record_id
                )
                if (
                    not isinstance(parent_record, ForecastRecord)
                    or parent_record.version != record.data.forecast.version
                    or parent_record.selection != record.selection
                ):
                    self.fail(actor, case_id, 404, "Review record not found")
                previous = record.data.supersedes
                seen = {record.id}
                while previous:
                    ancestor = self.require(actor, case_id, previous)
                    if (
                        not isinstance(ancestor, OutcomeObservation)
                        or ancestor.data.forecast != record.data.forecast
                        or ancestor.id in seen
                        or len(seen) > 300
                    ):
                        self.fail(actor, case_id, 404, "Outcome history unavailable")
                    self.authorize_observation_links(actor, case_id, ancestor)
                    seen.add(ancestor.id)
                    previous = ancestor.data.supersedes
                self.authorize_observation_links(actor, case_id, record)
                parent_id = parent_record.id
            else:
                parent_id = selected.id
            parent = self.decisions.view(actor, case_id, parent_id, audit=False)
            released = (
                parent.record is not None
                and parent.current_content_eligibility == "eligible"
                and parent.historical_execution == "passed"
            )
            historical, current, confirmation = (
                self.plan_state(actor, plan) if plan else (None, None, None)
            )
            if isinstance(record, RoadmapAction):
                historical = (
                    "confirmed"
                    if record.action == "confirm"
                    else "approved"
                    if record.action == "approve"
                    else "reconsideration_requested"
                )
            if not released and plan:
                current = "withheld"
            issues = list(plan.missing_information) if plan else []
            if plan and current in ("draft", "confirmed"):
                issues.extend(
                    f"Milestone {m.key}: deadline reached; amend before new approval"
                    for m in plan.data.milestones
                    if m.deadline and m.deadline <= self.cases.clock()
                )
            if audit:
                self.read_event(actor, case_id, record_id)
            return ReviewDetail(
                summary=summary(record),
                record=record if released else None,
                plan=plan if released else None,
                parent=parent,
                selection=selected if released else None,
                historical_status=historical,
                current_status=current,
                currently_approved=released and current == "approved",
                confirmation=confirmation if released else None,
                missing_information=tuple(issues) if released else (),
                checked_at=self.cases.clock(),
            )

    def authorize_observation_links(
        self, actor: Principal, case_id: UUID, record: OutcomeObservation
    ) -> None:
        if record.data.checkin:
            linked = self.require(actor, case_id, record.data.checkin)
            if not isinstance(linked, MilestoneCheckin) or linked.selection != record.selection:
                self.fail(actor, case_id, 404, "Linked check-in unavailable")
            # Reuse complete check-in history and plan/selection release checks.
            if self.detail(actor, case_id, linked.id, audit=False).record is None:
                self.fail(actor, case_id, 404, "Linked check-in unavailable")

    def read_event(self, actor: Principal, case_id: UUID, record_id: UUID | None = None) -> None:
        self.cases.audit.append(
            self.cases.event(
                actor,
                "outcome_review_read",
                case_id,
                record_id,
                1 if record_id else None,
                "Inspect scoped roadmap/outcome history",
                policy_version="business-1.5",
            )
        )

    def outcomes(self, actor: Principal, case_id: UUID) -> OutcomeReview:
        entries = []
        for record in self.decisions.store.records(actor, case_id):
            if not isinstance(record, ForecastRecord):
                continue
            try:
                view = self.decisions.view(actor, case_id, record.id, audit=False)
            except WorkflowError:
                continue
            permitted = view.record is not None
            observation = None
            last = self.store.tail(actor, case_id, "outcome_observation", record.id)
            if last:
                try:
                    detail = self.detail(actor, case_id, last.record_id, audit=False)
                    if isinstance(detail.record, OutcomeObservation):
                        observation = detail.record
                    else:
                        permitted = False
                except WorkflowError:
                    permitted = False
            entries.append((record, observation, permitted))
        return score_outcomes(entries, self.cases.clock())

    def workspace(
        self,
        actor: Principal,
        case_id: UUID,
        record_id: UUID | None = None,
        anchor_id: UUID | None = None,
    ) -> ReviewWorkspace:
        with self.store.transaction():
            case = self.cases.require_case(actor, case_id)
            history = []
            for record in self.store.records(actor, case_id):
                try:
                    history.append(self.detail(actor, case_id, record.id, audit=False).summary)
                except WorkflowError:
                    continue
            anchor = (
                self.decisions.view(actor, case_id, anchor_id, audit=False) if anchor_id else None
            )
            if anchor and anchor.summary.kind not in ("selection", "forecast"):
                self.fail(actor, case_id, 422, "Choose an explicit selection or frozen forecast")
            detail = self.detail(actor, case_id, record_id, audit=False) if record_id else None
            anchor_selection = (
                anchor.record.id
                if anchor and isinstance(anchor.record, SelectionRecord)
                else anchor.record.selection.record_id
                if anchor and isinstance(anchor.record, ForecastRecord)
                else None
            )
            existing_plan = None
            if anchor_selection:
                latest = self.store.tail(actor, case_id, "roadmap", anchor_selection)
                if latest:
                    existing_plan = self.detail(actor, case_id, latest.record_id, audit=False)
            result = ReviewWorkspace(
                revision=self.store.revision(actor, case_id),
                case_version=case.version,
                history=tuple(history),
                commitments=self.decisions.history(actor, case_id),
                anchor=anchor,
                existing_plan=existing_plan,
                anchor_is_current_selection=bool(
                    anchor_selection
                    and self.decisions.store.is_current_selection(actor, case_id, anchor_selection)
                ),
                detail=detail,
                outcomes=self.outcomes(actor, case_id),
                checked_at=self.cases.clock(),
                notice=(
                    "Fictional manual roadmap/outcome records only; no external assignments "
                    "or execution. Specialists remain simulated. Records and audit follow "
                    "the configured storage mode; arithmetic is not factual authority, causality "
                    "or real calibration."
                ),
            )
            self.read_event(actor, case_id)
            return result

    def begin(
        self, actor: Principal, case_id: UUID, request: ReviewMutation, operation: str
    ) -> tuple[str, ReviewDetail | None]:
        case = self.cases.require_case(actor, case_id)
        self.cases.require_write(actor, case_id)
        digest = hashlib.sha256((operation + request.model_dump_json()).encode()).hexdigest()
        found = self.store.key(actor, case_id, request.idempotency_key)
        if found:
            if found[0] != digest:
                self.fail(
                    actor, case_id, 409, "Idempotency key belongs to another workflow request"
                )
            return digest, self.detail(actor, case_id, found[1])
        self.cases.check_version(actor, case_id, request.expected_case_version, case.version)
        if request.expected_revision != self.store.revision(actor, case_id):
            self.fail(
                actor,
                case_id,
                409,
                "Workflow changed. Refresh and explicitly reopen the latest revision",
            )
        return digest, None

    def envelope(
        self,
        actor: Principal,
        selection: SelectionRecord,
        request: ReviewMutation,
        title: str,
        roles: tuple[Role, ...] | None = None,
    ) -> ReviewMemory:
        base = self.decisions.envelope(
            actor,
            selection.case_id,
            selection.lineage,
            roles if roles is not None else selection.allowed_roles,
            request.reason,
            self.cases.clock() + timedelta(days=7),
            title,
        )
        return ReviewMemory(
            **base.model_dump(exclude={"projection_version"}),
            revision=uuid4(),
            selection=exact(selection),
            comparison=selection.comparison,
        )

    def append(
        self, actor: Principal, record: ReviewRecord, request: ReviewMutation, digest: str
    ) -> ReviewDetail:
        if len(record.model_dump_json().encode()) > 128000:
            self.fail(
                actor,
                record.case_id,
                422,
                "Workflow record exceeds128000 bytes; reduce explicit inputs",
            )
        event = self.cases.event(
            actor,
            review_action(record),
            record.case_id,
            record.id,
            1,
            record.reason,
            policy_version="business-1.5",
        )
        record = type(record).model_validate(
            {
                **record.model_dump(),
                "audit_event_ids": (event.id,),
                "freshness": {
                    **record.freshness.model_dump(),
                    "created_at": event.occurred_at,
                    "effective_at": event.occurred_at,
                },
            }
        )
        try:
            self.store.append(
                actor, record, event, request.idempotency_key, digest, request.expected_revision
            )
        except ValueError as error:
            self.fail(actor, record.case_id, 422, str(error))
        return self.detail(actor, record.case_id, record.id)

    def require_current(
        self, actor: Principal, plan: RoadmapRecord, request: ReviewMutation
    ) -> ReviewDetail:
        detail = self.detail(actor, plan.case_id, plan.id, audit=False)
        if detail.record is None or detail.current_status in (
            "superseded",
            "stale",
            "withheld",
            "reconsideration_requested",
        ):
            self.fail(
                actor,
                plan.case_id,
                409,
                "Roadmap is not current. Reconsideration requires a new explicit selection "
                "and new plan; otherwise amend the current revision",
                target=plan,
            )
        self.decisions.usable(
            actor,
            plan.case_id,
            self.selection(actor, plan.case_id, plan.selection),
            request.expected_case_version,
        )
        return detail

    def draft(self, actor: Principal, case_id: UUID, request: RoadmapCreate) -> ReviewDetail:
        with self.store.transaction():
            digest, replay = self.begin(actor, case_id, request, "roadmap")
            if replay:
                return replay
            selection = self.selection(actor, case_id, request.selection)
            comparison = self.decisions.usable(
                actor, case_id, selection, request.expected_case_version
            )
            if not self.decisions.store.is_current_selection(actor, case_id, selection.id):
                self.fail(actor, case_id, 409, "Planning requires the latest explicit selection")
            latest = self.store.tail(actor, case_id, "roadmap", selection.id)
            previous = None
            if request.previous_plan:
                previous = self.plan(actor, case_id, request.previous_plan)
                if previous.selection != request.selection or latest != exact(previous):
                    self.fail(actor, case_id, 409, "Amend the latest plan for this exact selection")
                self.require_current(actor, previous, request)
            elif latest:
                self.fail(
                    actor,
                    case_id,
                    409,
                    "A plan already exists; explicitly amend its latest revision",
                )
            now = self.cases.clock()
            if request.data.review_at <= now or request.data.review_at > now + timedelta(days=3650):
                self.fail(actor, case_id, 422, "Roadmap review must be in the next ten years")
            baseline = next(o for o in comparison.data.options if o.option == selection.option)
            base = self.envelope(
                actor,
                selection,
                request,
                request.data.title,
                tuple(
                    r
                    for r in selection.allowed_roles
                    if previous is None or r in previous.allowed_roles
                ),
            )
            record = RoadmapRecord(
                **base.model_dump(),
                root_id=previous.root_id if previous else base.id,
                previous_plan=request.previous_plan,
                data=request.data,
                risk_hash=risk_hash(request.data, baseline, comparison),
                risk_delta=risk_delta(request.data, baseline, comparison),
                missing_information=missing_plan(request.data),
            )
            return self.append(actor, record, request, digest)

    def action(
        self, actor: Principal, case_id: UUID, plan_id: UUID, request: RoadmapActionCreate
    ) -> ReviewDetail:
        with self.store.transaction():
            digest, replay = self.begin(actor, case_id, request, "action:" + str(plan_id))
            if replay:
                return replay
            plan = self.plan(actor, case_id, EvidenceReference(record_id=plan_id, version=1))
            detail = self.require_current(actor, plan, request)
            if request.risk_hash != plan.risk_hash:
                self.fail(
                    actor,
                    case_id,
                    409,
                    "Risk revision changed; inspect and acknowledge this exact plan",
                    target=plan,
                )
            selection = self.selection(actor, case_id, plan.selection)
            if request.action in ("confirm", "approve") and detail.missing_information:
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Roadmap incomplete: " + "; ".join(detail.missing_information[:4]),
                    target=plan,
                )
            if request.action == "confirm":
                if (
                    detail.current_status != "draft"
                    or not request.acknowledged_risks
                    or request.confirmed_option != selection.option
                    or request.confirmation is not None
                ):
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Explicit acknowledgement of the displayed risk revision and "
                        "confirmation of the exact chosen option are required",
                        target=plan,
                    )
            elif request.action == "approve":
                if (
                    detail.current_status != "confirmed"
                    or request.confirmation != detail.confirmation
                    or request.confirmation is None
                ):
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Approval requires the exact current confirmation",
                        target=plan,
                    )
                confirmation = self.require(actor, case_id, request.confirmation)
                if (
                    not isinstance(confirmation, RoadmapAction)
                    or confirmation.action != "confirm"
                    or confirmation.plan != exact(plan)
                    or confirmation.risk_hash != plan.risk_hash
                    or not confirmation.acknowledged_risks
                    or confirmation.confirmed_option != selection.option
                ):
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Approval confirmation does not bind this plan, risk revision "
                        "and selection",
                        target=plan,
                    )
            elif (
                request.confirmation is not None
                or request.acknowledged_risks
                or request.confirmed_option is not None
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Reconsideration accepts a reason and exact risk revision only",
                    target=plan,
                )
            base = self.envelope(
                actor, selection, request, "Explicit roadmap " + request.action, plan.allowed_roles
            )
            record = RoadmapAction(
                **base.model_dump(),
                plan=exact(plan),
                action=request.action,
                risk_hash=plan.risk_hash,
                acknowledged_risks=request.acknowledged_risks,
                confirmed_option=request.confirmed_option,
                confirmation=request.confirmation,
            )
            return self.append(actor, record, request, digest)

    def checkin(
        self, actor: Principal, case_id: UUID, plan_id: UUID, request: CheckinCreate
    ) -> ReviewDetail:
        with self.store.transaction():
            digest, replay = self.begin(actor, case_id, request, "checkin:" + str(plan_id))
            if replay:
                return replay
            plan = self.plan(actor, case_id, EvidenceReference(record_id=plan_id, version=1))
            detail = self.require_current(actor, plan, request)
            if not detail.currently_approved:
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Milestone check-ins require the current approved roadmap",
                    target=plan,
                )
            data, now = request.data, self.cases.clock()
            milestone = next((m for m in plan.data.milestones if m.key == data.milestone), None)
            if milestone is None:
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Milestone must belong to this exact approved plan",
                    target=plan,
                )
            if (
                data.event_time > now
                or data.available_at > now
                or data.available_at < data.event_time
                or data.event_time < plan.freshness.created_at
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Check-in event/availability must be after plan creation "
                    "and no later than entry",
                    target=plan,
                )
            if data.measurement is not None and data.measurement_unit != milestone.acceptance.unit:
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Measurement unit must match the approved acceptance threshold",
                    target=plan,
                )
            if data.status == "completed":
                if milestone.start_at and data.event_time < milestone.start_at:
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Completion cannot precede the approved start",
                        target=plan,
                    )
                if data.measurement is None or milestone.acceptance.threshold is None:
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Completion needs the approved measurable acceptance result",
                        target=plan,
                    )
                a, b = Decimal(data.measurement), Decimal(milestone.acceptance.threshold)
                met = (
                    a >= b
                    if milestone.acceptance.comparator == "at_least"
                    else a <= b
                    if milestone.acceptance.comparator == "at_most"
                    else a == b
                )
                if not met:
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Measured result does not meet the approved threshold",
                        target=plan,
                    )
                for dep in milestone.dependencies:
                    last = self.store.tail(actor, case_id, "milestone_checkin", plan.id, dep)
                    prior = self.require(actor, case_id, last) if last else None
                    if not isinstance(prior, MilestoneCheckin) or prior.data.status != "completed":
                        self.fail(
                            actor,
                            case_id,
                            422,
                            "Complete approved prerequisite milestones first",
                            target=plan,
                        )
                    if prior.data.event_time > data.event_time:
                        self.fail(
                            actor,
                            case_id,
                            422,
                            "Completion cannot precede prerequisite completion",
                            target=plan,
                        )
            # A correction must also preserve the event ordering of already completed dependents.
            for dependent in plan.data.milestones:
                if data.milestone not in dependent.dependencies:
                    continue
                tail = self.store.tail(actor, case_id, "milestone_checkin", plan.id, dependent.key)
                saved = self.require(actor, case_id, tail) if tail else None
                if isinstance(saved, MilestoneCheckin) and saved.data.status == "completed":
                    if data.status != "completed" or data.event_time > saved.data.event_time:
                        self.fail(
                            actor,
                            case_id,
                            422,
                            "Revise dependent completions before changing their prerequisite",
                            target=plan,
                        )
            last = self.store.tail(actor, case_id, "milestone_checkin", plan.id, data.milestone)
            if data.corrects:
                corrected = self.require(actor, case_id, data.corrects)
                if (
                    not isinstance(corrected, MilestoneCheckin)
                    or corrected.plan != exact(plan)
                    or corrected.data.milestone != data.milestone
                ):
                    self.fail(actor, case_id, 404, "Check-in not found", target=plan)
            if data.corrects and data.corrects != last:
                self.fail(
                    actor,
                    case_id,
                    409,
                    "Correct only the latest check-in for this milestone",
                    target=plan,
                )
            if last:
                self.require(actor, case_id, last)
            selection = self.selection(actor, case_id, plan.selection)
            base = self.envelope(
                actor, selection, request, "Recorded milestone check-in", plan.allowed_roles
            )
            record = MilestoneCheckin(
                **base.model_dump(),
                plan=exact(plan),
                data=data,
                previous_checkin=last,
                late=bool(milestone.deadline and data.event_time > milestone.deadline),
            )
            return self.append(actor, record, request, digest)

    def observe(self, actor: Principal, case_id: UUID, request: ObservationCreate) -> ReviewDetail:
        with self.store.transaction():
            digest, replay = self.begin(actor, case_id, request, "observation")
            if replay:
                return replay
            data, now = request.data, self.cases.clock()
            forecast = self.decisions.require(actor, case_id, data.forecast.record_id)
            if (
                not isinstance(forecast, ForecastRecord)
                or forecast.version != data.forecast.version
            ):
                self.fail(actor, case_id, 404, "Forecast not found")
            view = self.decisions.view(actor, case_id, forecast.id, audit=False)
            if view.record is None:
                self.fail(actor, case_id, 422, "Current forecast eligibility cannot be established")
            if not forecast.selected_option:
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Unchosen options remain unobserved; do not fabricate counterfactual outcomes",
                )
            f = forecast.data
            if (data.metric, data.population, data.context, data.target_start, data.target_end) != (
                f.metric,
                f.population,
                f.context,
                f.target_start,
                forecast.target_end,
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Outcome must exactly match forecast metric, population, units, "
                    "currency, horizon and target window",
                )
            if (
                data.event_time > now
                or data.available_at > now
                or data.event_time < forecast.issued_at
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Outcome event/availability must follow issuance and not be in the "
                    "future; entry time is server assigned",
                )
            if data.state == "observed":
                if (
                    now < forecast.target_end
                    or not f.target_start <= data.event_time <= forecast.target_end
                ):
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Final observed outcomes require a closed target window "
                        "and measurement within it",
                    )
                if f.outcome_type == "binary_event" and Decimal(data.value or "-2") not in (
                    Decimal(0),
                    Decimal(1),
                ):
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Binary outcome must resolve to exactly0 or1; no clipping",
                    )
                if f.context.unit == "probability" and not Decimal(0) <= Decimal(
                    data.value or "-2"
                ) <= Decimal(1):
                    self.fail(actor, case_id, 422, "Probability observations must be in[0,1]")
            elif data.state == "not_yet_due" and now >= forecast.target_end:
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Target window has closed; report observed, missing or censored",
                )
            elif data.state == "missing" and now < forecast.target_end:
                self.fail(actor, case_id, 422, "Use not_yet_due until the target window closes")
            last = self.store.tail(actor, case_id, "outcome_observation", forecast.id)
            if data.supersedes:
                corrected_outcome = self.require(actor, case_id, data.supersedes)
                if (
                    not isinstance(corrected_outcome, OutcomeObservation)
                    or corrected_outcome.data.forecast != data.forecast
                ):
                    self.fail(actor, case_id, 404, "Outcome observation not found")
            if last:
                self.require(actor, case_id, last)
            if last != data.supersedes:
                self.fail(
                    actor,
                    case_id,
                    409,
                    "Explicitly supersede the exact latest observation; "
                    "older entries remain unchanged",
                )
            if last:
                old = self.detail(actor, case_id, last.record_id, audit=False)
                if old.record is None:
                    self.fail(
                        actor, case_id, 422, "Current outcome eligibility cannot be established"
                    )
            roles = set(forecast.allowed_roles)
            if last:
                roles &= set(self.require(actor, case_id, last).allowed_roles)
            if data.checkin:
                linked = self.require(actor, case_id, data.checkin)
                if (
                    not isinstance(linked, MilestoneCheckin)
                    or linked.selection != forecast.selection
                    or self.detail(actor, case_id, linked.id, audit=False).record is None
                ):
                    self.fail(actor, case_id, 404, "Check-in not found")
                roles &= set(linked.allowed_roles)
            selection = self.selection(actor, case_id, forecast.selection)
            base = self.envelope(
                actor,
                selection,
                request,
                "Append-only fictional outcome observation",
                tuple(r for r in selection.allowed_roles if r in roles),
            )
            record = OutcomeObservation(**base.model_dump(), data=data)
            return self.append(actor, record, request, digest)
