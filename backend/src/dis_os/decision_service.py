"""Explicit user commitments with deterministic assembly and exact historical links."""

import calendar
import hashlib
from datetime import datetime, timedelta
from decimal import Decimal
from uuid import UUID, uuid4

from dis_os.case_contracts import CaseConsent
from dis_os.case_options import option_correction
from dis_os.case_service import WorkflowError
from dis_os.contracts import (
    AccessClass,
    Authority,
    EvidenceReference,
    Freshness,
    Lifecycle,
    Principal,
    Role,
    Source,
)
from dis_os.council_service import CouncilService
from dis_os.decision_contracts import (
    CommitmentLineage,
    CommitmentSummary,
    CommitmentView,
    ComparisonCreate,
    ComparisonRecord,
    DecisionMemory,
    DecisionRecord,
    ForecastCreate,
    ForecastRecord,
    SavedMetric,
    SelectionCreate,
    SelectionRecord,
    assemble_lineage,
)
from dis_os.decision_store import DecisionStore


def horizon_end(start: datetime, months: int) -> datetime:
    month_index = start.year * 12 + start.month - 1 + months
    year, month = divmod(month_index, 12)
    month += 1
    return start.replace(
        year=year, month=month, day=min(start.day, calendar.monthrange(year, month)[1])
    )


class DecisionService:
    def __init__(self, council: CouncilService, store: DecisionStore) -> None:
        self.council, self.store, self.cases = council, store, council.cases

    def require(self, actor: Principal, case_id: UUID, record_id: UUID) -> DecisionRecord:
        self.cases.require_case(actor, case_id)
        record = self.store.get(actor, case_id, record_id)
        if record is None:
            self.cases.fail(actor, case_id, 404, "Commitment not found")
        return record

    def comparison(self, actor: Principal, record: DecisionRecord) -> ComparisonRecord:
        if isinstance(record, ComparisonRecord):
            result = record
        else:
            candidate = self.require(actor, record.case_id, record.comparison.record_id)
            if (
                not isinstance(candidate, ComparisonRecord)
                or candidate.version != record.comparison.version
            ):
                self.cases.fail(actor, record.case_id, 404, "Exact comparison history unavailable")
            result = candidate
        self.council.authorize_snapshot(actor, result.snapshot)
        return result

    def view(
        self, actor: Principal, case_id: UUID, record_id: UUID, audit: bool = True
    ) -> CommitmentView:
        try:
            return self._view(actor, case_id, record_id, audit)
        except WorkflowError as error:
            if error.status == 404:
                # The original authorization boundary already recorded the denial.
                raise WorkflowError(404, "Commitment not found") from None
            raise

    def _view(
        self, actor: Principal, case_id: UUID, record_id: UUID, audit: bool
    ) -> CommitmentView:
        with self.store.transaction():
            record = self.require(actor, case_id, record_id)
            comparison = self.comparison(actor, record)
            if isinstance(record, ForecastRecord):
                selection_parent = self.require(actor, case_id, record.selection.record_id)
                if (
                    not isinstance(selection_parent, SelectionRecord)
                    or selection_parent.version != record.selection.version
                    or selection_parent.comparison != record.comparison
                ):
                    self.cases.fail(actor, case_id, 404, "Exact selection history unavailable")
                self.view(actor, case_id, selection_parent.id, audit=False)
            previous = (
                record.previous_forecast
                if isinstance(record, ForecastRecord)
                else record.previous_selection
                if isinstance(record, SelectionRecord)
                else None
            )
            seen = {record.id}
            while previous:
                if previous.record_id in seen or len(seen) > 200:
                    self.cases.fail(actor, case_id, 404, "Exact predecessor history unavailable")
                ancestor = self.require(actor, case_id, previous.record_id)
                if ancestor.version != previous.version or not isinstance(ancestor, type(record)):
                    self.cases.fail(actor, case_id, 404, "Exact predecessor history unavailable")
                self.comparison(actor, ancestor)  # ACLs, without releasing predecessor content.
                seen.add(ancestor.id)
                previous = (
                    ancestor.previous_forecast
                    if isinstance(ancestor, ForecastRecord)
                    else ancestor.previous_selection
                    if isinstance(ancestor, SelectionRecord)
                    else None
                )
            current = self.council.view(
                actor, case_id, comparison.lineage.council_run.record_id, audit=False
            )
            if current.run.version != comparison.lineage.council_run.version:
                self.cases.fail(actor, case_id, 404, "Exact council history unavailable")
            if audit:
                self.cases.audit.append(
                    self.cases.event(
                        actor,
                        "decision_history_read",
                        case_id,
                        record_id,
                        1,
                        "Inspect scoped immutable decision/forecast history",
                        policy_version="business-1.4",
                    )
                )
            allowed = (
                current.disclosure_allowed and current.execution_verification_status == "passed"
            )
            return CommitmentView(
                summary=CommitmentSummary(
                    id=record.id,
                    kind=record.kind,
                    created_at=record.freshness.created_at,
                    case_version=record.lineage.case.version,
                ),
                record=record if allowed else None,
                comparison=comparison if allowed else None,
                historical_execution=current.execution_verification_status,
                current_content_eligibility=current.current_eligibility,
                checked_at=self.cases.clock(),
                notice=(
                    "Historical fictional user assessments/forecasts, not verified "
                    "facts. Full lineage is retained; restart resets all data."
                )
                + (
                    " Review date reached; do not use this old assessment for a new selection."
                    if self.cases.clock() >= comparison.freshness.review_at
                    else ""
                )
                if allowed
                else (
                    "Current eligibility withholds commitment content. Original records "
                    "and execution checks remain unchanged."
                ),
            )

    def history(self, actor: Principal, case_id: UUID) -> tuple[CommitmentSummary, ...]:
        self.cases.require_case(actor, case_id)
        result = []
        for record in self.store.records(actor, case_id):
            try:
                result.append(self.view(actor, case_id, record.id, audit=False).summary)
            except WorkflowError:
                continue
        self.cases.audit.append(
            self.cases.event(
                actor,
                "decision_history_read",
                case_id,
                reason="List scoped commitment metadata",
                policy_version="business-1.4",
            )
        )
        return tuple(result)

    def replay(
        self, actor: Principal, case_id: UUID, key: UUID, body: str
    ) -> tuple[str, CommitmentView | None]:
        self.cases.require_case(actor, case_id)
        self.cases.require_write(actor, case_id)
        digest = hashlib.sha256(body.encode()).hexdigest()
        found = self.store.key(actor, case_id, key)
        if found:
            if found[0] != digest:
                self.cases.fail(
                    actor,
                    case_id,
                    409,
                    "Idempotency key already belongs to another commitment request",
                )
            return digest, self.view(actor, case_id, found[1])
        return digest, None

    def envelope(
        self,
        actor: Principal,
        case_id: UUID,
        lineage: CommitmentLineage,
        roles: tuple[Role, ...],
        reason: str,
        review_at: datetime,
        title: str,
    ) -> DecisionMemory:
        now = self.cases.clock()
        if review_at <= now or review_at > now + timedelta(days=3650):
            self.cases.fail(actor, case_id, 422, "Review date must be in the next ten years")
        return DecisionMemory(
            id=uuid4(),
            case_id=case_id,
            tenant_id=actor.tenant_id,
            workspace_id=actor.workspace_id,
            title=title,
            source=Source(
                reference="synthetic:explicit-user-commitment", kind="synthetic", title=title
            ),
            access_class=AccessClass.RESTRICTED
            if Role.VIEWER not in roles
            else self.cases.require_case(actor, case_id).access_class,
            allowed_roles=roles,
            lifecycle=Lifecycle.DRAFT,
            authority=Authority.UNVERIFIED,
            owner_id=actor.subject_id,
            owner_name=f"Demo {actor.role.value}",
            freshness=Freshness(
                created_at=now,
                effective_at=now,
                review_at=review_at,
                expires_at=review_at + timedelta(days=30),
            ),
            evidence_strength="illustrative",
            audit_event_ids=(uuid4(),),
            consent=CaseConsent(
                purpose="Explicit fictional decision/forecast commitment",
                basis="synthetic_demo",
                reference="User acknowledged illustrative manual entry",
                recorded_at=now,
                actor_id=actor.subject_id,
            ),
            retention_basis="Process lifetime only; all commitments and audit reset on API restart",
            lineage=lineage,
            reason=reason,
        )

    def append(
        self, actor: Principal, record: DecisionRecord, key: UUID, digest: str
    ) -> CommitmentView:
        if len(record.model_dump_json().encode()) > 128000:
            self.cases.fail(
                actor,
                record.case_id,
                422,
                "Commitment exceeds 128000 bytes; reduce explicit input/context",
            )
        action = {
            "comparison": "comparison_committed",
            "selection": "decision_selected",
            "forecast": "forecast_committed",
        }[record.kind]
        from typing import cast

        from dis_os.contracts import AuditAction

        event = self.cases.event(
            actor,
            cast(AuditAction, action),
            record.case_id,
            record.id,
            1,
            record.reason,
            policy_version="business-1.4",
        )
        values = {
            **record.model_dump(),
            "audit_event_ids": (event.id,),
            "freshness": {
                **record.freshness.model_dump(),
                "created_at": event.occurred_at,
                "effective_at": event.occurred_at,
            },
        }
        if isinstance(record, ForecastRecord):
            values["issued_at"] = event.occurred_at
        record = type(record).model_validate(values)
        try:
            self.store.append(actor, record, event, key, digest)
        except ValueError as error:
            self.cases.fail(actor, record.case_id, 422, str(error))
        return self.view(actor, record.case_id, record.id)

    def validate_metric(
        self, actor: Principal, comparison: ComparisonRecord, metric: SavedMetric
    ) -> None:
        calculation = next(
            (
                c
                for c in comparison.snapshot.calculations
                if c.id == metric.calculation.record_id and c.version == metric.calculation.version
            ),
            None,
        )
        if calculation is None or not any(
            m.name == metric.metric and m.value == metric.value and m.unit == metric.unit
            for m in calculation.output.metrics
        ):
            self.cases.fail(
                actor,
                comparison.case_id,
                422,
                "Metric must match an exact selected calculation, value and unit",
            )

    def save_comparison(
        self, actor: Principal, case_id: UUID, request: ComparisonCreate
    ) -> CommitmentView:
        with self.store.transaction():
            digest, replay = self.replay(
                actor, case_id, request.idempotency_key, request.model_dump_json()
            )
            if replay:
                return replay
            case = self.cases.require_case(actor, case_id)
            self.cases.check_version(actor, case_id, request.expected_case_version, case.version)
            run = self.council.view(actor, case_id, request.council_run_id, audit=False)
            if not run.disclosure_allowed or run.execution_verification_status != "passed":
                self.cases.fail(
                    actor,
                    case_id,
                    422,
                    "An execution-verified and currently releasable council run is required",
                )
            snapshot = run.run.team.snapshot
            self.cases.check_version(actor, case_id, snapshot.case.version, case.version)
            if correction := option_correction(case.options):
                self.cases.fail(actor, case_id, 422, correction)
            if (
                len(set(case.options)) != len(case.options)
                or tuple(o.option for o in request.data.options) != case.options
            ):
                self.cases.fail(
                    actor,
                    case_id,
                    422,
                    "Compare each unique case option exactly once in saved order",
                )
            if (
                request.data.recommended_option is not None
                and request.data.recommended_option not in case.options
            ):
                self.cases.fail(
                    actor,
                    case_id,
                    422,
                    "Recommendation must identify a compared option or explicitly remain undecided",
                )
            if request.previous_comparison:
                previous = self.require(actor, case_id, request.previous_comparison.record_id)
                self.comparison(actor, previous)
                if (
                    not isinstance(previous, ComparisonRecord)
                    or previous.version != request.previous_comparison.version
                ):
                    self.cases.fail(
                        actor,
                        case_id,
                        422,
                        "Previous comparison must be an exact accessible comparison",
                    )
            lineage = assemble_lineage(run.run)
            allowed = set(case.allowed_roles) & set(snapshot.case.allowed_roles)
            for e in snapshot.evidence:
                allowed &= set(e.excerpt.record.allowed_roles) & set(
                    e.captured_source.record.allowed_roles
                )
            for calc in snapshot.calculations:
                allowed &= set(calc.input_snapshot.allowed_roles)
            base = self.envelope(
                actor,
                case_id,
                lineage,
                tuple(r for r in Role if r in allowed),
                request.reason,
                request.data.review_at,
                "Fictional option comparison",
            )
            assert run.run.verification is not None
            record = ComparisonRecord(
                **base.model_dump(),
                previous_comparison=request.previous_comparison,
                data=request.data,
                snapshot=snapshot,
                execution_verified_at=run.run.verification.checked_at,
                council_status="partial" if run.run.status == "partial" else "completed",
                coverage_limitations=tuple(
                    f"Round {a.round_number}: {a.specialist} {a.status}"
                    for a in run.run.activities
                    if a.status != "completed"
                ),
            )
            for option in request.data.options:
                for metric in option.quantitative_risks:
                    self.validate_metric(actor, record, metric)
                    calc = next(
                        c for c in snapshot.calculations if c.id == metric.calculation.record_id
                    )
                    if calc.input_snapshot.data.specification.engine == "weighted":
                        self.cases.fail(
                            actor,
                            case_id,
                            422,
                            (
                                "Preference scores are not quantified risk; use an applicable "
                                "explicit scenario model"
                            ),
                        )
            return self.append(actor, record, request.idempotency_key, digest)

    def usable(
        self, actor: Principal, case_id: UUID, record: DecisionRecord, expected_case_version: int
    ) -> ComparisonRecord:
        case = self.cases.require_case(actor, case_id)
        self.cases.check_version(actor, case_id, expected_case_version, case.version)
        if correction := option_correction(case.options):
            self.cases.fail(actor, case_id, 422, correction)
        comparison = self.comparison(actor, record)
        self.cases.check_version(actor, case_id, comparison.lineage.case.version, case.version)
        if (
            self.cases.clock() >= comparison.freshness.review_at
            or self.view(actor, case_id, record.id, audit=False).record is None
        ):
            self.cases.fail(
                actor,
                case_id,
                422,
                "Comparison needs renewed review/current eligibility; append a new comparison",
            )
        return comparison

    def select(
        self, actor: Principal, case_id: UUID, comparison_id: UUID, request: SelectionCreate
    ) -> CommitmentView:
        with self.store.transaction():
            digest, replay = self.replay(
                actor,
                case_id,
                request.idempotency_key,
                str(comparison_id) + request.model_dump_json(),
            )
            if replay:
                return replay
            parent = self.require(actor, case_id, comparison_id)
            if (
                not isinstance(parent, ComparisonRecord)
                or request.expected_comparison_version != parent.version
            ):
                self.cases.fail(actor, case_id, 404, "Comparison not found")
            self.usable(actor, case_id, parent, request.expected_case_version)
            if request.option not in parent.snapshot.case.options:
                self.cases.fail(
                    actor, case_id, 422, "Explicit choice must be one of the exact compared options"
                )
            try:
                previous_selection = self.store.latest_selection(actor, case_id)
            except PermissionError:
                self.cases.fail(actor, case_id, 404, "Selection unavailable")
            if previous_selection:
                self.comparison(actor, previous_selection)
            allowed = tuple(
                r
                for r in parent.allowed_roles
                if previous_selection is None or r in previous_selection.allowed_roles
            )
            base = self.envelope(
                actor,
                case_id,
                parent.lineage,
                allowed,
                request.reason,
                parent.freshness.review_at,
                "Explicit fictional user selection",
            )
            record = SelectionRecord(
                **base.model_dump(),
                comparison=EvidenceReference(record_id=parent.id, version=1),
                option=request.option,
                differed_from_recommendation=request.option != parent.data.recommended_option,
                previous_selection=EvidenceReference(record_id=previous_selection.id, version=1)
                if previous_selection
                else None,
            )
            return self.append(actor, record, request.idempotency_key, digest)

    def forecast(
        self, actor: Principal, case_id: UUID, selection_id: UUID, request: ForecastCreate
    ) -> CommitmentView:
        with self.store.transaction():
            digest, replay = self.replay(
                actor,
                case_id,
                request.idempotency_key,
                str(selection_id) + request.model_dump_json(),
            )
            if replay:
                return replay
            selection = self.require(actor, case_id, selection_id)
            if (
                not isinstance(selection, SelectionRecord)
                or request.expected_selection_version != selection.version
            ):
                self.cases.fail(actor, case_id, 404, "Selection not found")
            parent = self.usable(actor, case_id, selection, request.expected_case_version)
            if not self.store.is_current_selection(actor, case_id, selection.id):
                self.cases.fail(
                    actor, case_id, 409, "Issue new forecasts for the latest explicit selection"
                )
            previous_forecast = None
            if request.previous_forecast:
                prior = self.require(actor, case_id, request.previous_forecast.record_id)
                if (
                    not isinstance(prior, ForecastRecord)
                    or prior.version != request.previous_forecast.version
                ):
                    self.cases.fail(actor, case_id, 404, "Forecast not found")
                self.comparison(actor, prior)
                if (
                    prior.data.option,
                    prior.data.metric,
                    prior.data.population,
                    prior.data.context,
                    prior.data.outcome_type,
                    prior.data.resolution_rule,
                ) != (
                    request.data.option,
                    request.data.metric,
                    request.data.population,
                    request.data.context,
                    request.data.outcome_type,
                    request.data.resolution_rule,
                ):
                    self.cases.fail(
                        actor,
                        case_id,
                        422,
                        "A forecast revision must preserve the option, metric, population, "
                        "dimensions and resolution rule",
                    )
                previous_forecast = prior
            data, now = request.data, self.cases.clock()
            if (
                data.option not in parent.snapshot.case.options
                or data.target_start < now
                or data.target_start > now + timedelta(days=3650)
                or data.review_at <= now
            ):
                self.cases.fail(
                    actor,
                    case_id,
                    422,
                    (
                        "Forecast requires a compared option and future/current target "
                        "start and future review"
                    ),
                )
            end = horizon_end(data.target_start, data.context.horizon_months)
            if data.review_at > end or (
                data.baseline_as_of is not None and data.baseline_as_of > now
            ):
                self.cases.fail(
                    actor,
                    case_id,
                    422,
                    (
                        "Baseline must be available by issuance and review must not follow "
                        "the target horizon"
                    ),
                )
            method_identity = (
                f"User-supplied {data.method} / {data.method_version}; no trained model"
            )
            if data.calculation:
                self.validate_metric(actor, parent, data.calculation)
                calc = next(
                    c
                    for c in parent.snapshot.calculations
                    if c.id == data.calculation.calculation.record_id
                )
                if (
                    calc.input_snapshot.data.specification.context != data.context
                    or data.point != data.calculation.value
                ):
                    self.cases.fail(
                        actor,
                        case_id,
                        422,
                        (
                            "Forecast calculation context, horizon, currency and point must "
                            "match exactly"
                        ),
                    )
                if calc.input_snapshot.data.specification.engine == "weighted":
                    self.cases.fail(
                        actor,
                        case_id,
                        422,
                        "Preference scores cannot be used as an outcome forecast",
                    )
                method_identity = (
                    f"{calc.reproducibility.formula_version}; engine "
                    f"{calc.reproducibility.engine_version}; schema "
                    f"{calc.reproducibility.schema_version}; "
                    f"{calc.reproducibility.runtime}"
                )
            if data.context.unit == "probability" and any(
                v is not None and not Decimal(0) <= Decimal(v) <= Decimal(1)
                for v in (data.point, data.baseline)
            ):
                self.cases.fail(
                    actor,
                    case_id,
                    422,
                    "Probability forecast values must be explicit values between zero and one",
                )
            if data.context.unit == "score":
                self.cases.fail(
                    actor, case_id, 422, "Preference scores are not measured outcome forecasts"
                )
            base = self.envelope(
                actor,
                case_id,
                parent.lineage,
                tuple(
                    r
                    for r in parent.allowed_roles
                    if previous_forecast is None or r in previous_forecast.allowed_roles
                ),
                request.reason,
                data.review_at,
                "Frozen fictional forecast commitment",
            )
            record = ForecastRecord(
                **base.model_dump(),
                comparison=EvidenceReference(record_id=parent.id, version=1),
                selection=EvidenceReference(record_id=selection.id, version=1),
                data=data,
                target_end=end,
                issued_at=now,
                selected_option=data.option == selection.option,
                method_identity=method_identity,
                previous_forecast=request.previous_forecast,
            )
            return self.append(actor, record, request.idempotency_key, digest)
