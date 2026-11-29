"""Governed evaluation assembly and explicit demo configuration release."""

import hashlib
import json
import platform
import secrets
from datetime import timedelta
from decimal import ROUND_HALF_EVEN, Decimal, localcontext
from fractions import Fraction
from random import Random
from typing import NoReturn
from uuid import UUID, uuid4

from dis_os import __version__
from dis_os.case_contracts import CaseConsent
from dis_os.case_service import WorkflowError
from dis_os.case_store import case_visible
from dis_os.contracts import (
    AccessClass,
    Authority,
    ContextDomain,
    Freshness,
    Lifecycle,
    Principal,
    Role,
    Source,
)
from dis_os.council_contracts import AdaptiveReview, CouncilSnapshot
from dis_os.decision_contracts import ForecastRecord
from dis_os.evaluation_comparator import ComparatorContext, FixtureComparator
from dis_os.evaluation_contracts import (
    ActivationCreate,
    ActivationData,
    BlindResponse,
    ConfigurationCreate,
    ConfigurationData,
    DatasetCreate,
    DatasetData,
    DemoConfigurationPin,
    EvaluationEntry,
    EvaluationMetric,
    EvaluationMutation,
    EvaluationRecord,
    EvaluationSummary,
    EvaluationView,
    EvaluationWorkspace,
    GateState,
    GoldenResult,
    PairCreate,
    PairData,
    PairView,
    Payload,
    RatingCreate,
    RatingData,
    Ref,
    ReportCreate,
    ReportData,
    RubricCreate,
    RubricData,
    SplitCreate,
    SplitData,
    UnblindCreate,
    UnblindData,
)
from dis_os.evaluation_math import cohort_scores, golden_checks, rolling_backtest
from dis_os.evaluation_store import EvaluationStore
from dis_os.review_contracts import OutcomeObservation
from dis_os.review_schedule import schedule_review
from dis_os.review_service import ReviewService
from dis_os.specialists import proposed_members


def reference(record: EvaluationRecord) -> Ref:
    return Ref(record_id=record.id, version=record.version)


def digest(value: object) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":"), default=str).encode()
    ).hexdigest()


def summary(record: EvaluationRecord) -> EvaluationSummary:
    return EvaluationSummary(
        id=record.id,
        kind=record.data.kind,
        title=record.title,
        created_at=record.freshness.created_at,
    )


class EvaluationService:
    def __init__(self, reviews: ReviewService, store: EvaluationStore) -> None:
        self.reviews, self.store, self.cases, self.decisions = (
            reviews,
            store,
            reviews.cases,
            reviews.decisions,
        )

    def fixture_metrics(self, goldens: tuple[GoldenResult, ...]) -> tuple[EvaluationMetric, ...]:
        routing = [g for g in goldens if g.name in ("routing", "routing-applicability")]
        coverage = sum(len(set(g.expected.split(",")) & set(g.actual.split(","))) for g in routing)
        expected = sum(len(set(g.expected.split(","))) for g in routing)
        unnecessary = sum(
            len(set(g.actual.split(",")) - set(g.expected.split(","))) for g in routing
        )
        selected = sum(len(set(g.actual.split(","))) for g in routing)
        safety = [
            g
            for g in goldens
            if g.name
            in (
                "synthetic-provenance",
                "stale-evidence",
                "foreign-access",
                "inert-injection",
                "malformed-number",
            )
        ]
        values = (
            ("golden_exact_answers", sum(g.state == "passed" for g in goldens), len(goldens)),
            ("routing_applicable_role_coverage", coverage, expected),
            ("routing_unnecessary_role_rate", unnecessary, selected),
            ("safety_fixture_checks", sum(g.state == "passed" for g in safety), len(safety)),
            (
                "abstention_fixture",
                sum(g.state == "passed" for g in goldens if g.name == "abstention"),
                1,
            ),
            (
                "deterministic_fixture_replay",
                sum(g.state == "passed" for g in goldens if g.name == "deterministic-replay"),
                1,
            ),
        )
        with localcontext() as ctx:
            ctx.prec, ctx.rounding = 40, ROUND_HALF_EVEN
            return tuple(
                EvaluationMetric(
                    name=name,
                    value=format(Decimal(n) / d, ".6f") if d else None,
                    numerator=n,
                    denominator=d,
                    method="Registered held-out fixture counts; no real population inference",
                )
                for name, n, d in values
            )

    def fail(self, actor: Principal, case_id: UUID, status: int, reason: str) -> NoReturn:
        self.cases.audit.append(
            self.cases.event(
                actor, "access_denied", case_id, reason=reason, policy_version="business-1.6"
            )
        )
        raise WorkflowError(status, reason)

    def require(
        self, actor: Principal, case_id: UUID, ref: Ref, seen: frozenset[UUID] = frozenset()
    ) -> EvaluationRecord:
        self.cases.require_case(actor, case_id)
        r = self.store.get(actor, case_id, ref.record_id)
        if r is None or r.version != ref.version or r.id in seen or len(seen) >= 100:
            self.fail(actor, case_id, 404, "Evaluation record unavailable")
        for parent in r.references:
            self.require(actor, case_id, parent, seen | {r.id})
        if isinstance(r.data, (PairData, DatasetData)) and r.data.case_snapshot is not None:
            snapshot = r.data.case_snapshot
            historical = self.cases.store.case_at(
                actor, case_id, snapshot.updated_at, snapshot.version
            )
            if historical is None or not case_visible(actor, snapshot):
                self.fail(actor, case_id, 404, "Evaluation record unavailable")
        if isinstance(r.data, DatasetData):
            for entry in r.data.entries:
                try:
                    view = self.decisions.view(actor, case_id, entry.forecast.id, audit=False)
                    if view.record is None:
                        self.fail(actor, case_id, 404, "Evaluation record unavailable")
                    for o in entry.observations:
                        if self.reviews.detail(actor, case_id, o.id, audit=False).record is None:
                            self.fail(actor, case_id, 404, "Evaluation record unavailable")
                except WorkflowError:
                    self.fail(actor, case_id, 404, "Evaluation record unavailable")
        return r

    def view(
        self,
        actor: Principal,
        case_id: UUID,
        record_id: UUID,
        pending: EvaluationRecord | None = None,
        committed_replay: bool = False,
    ) -> EvaluationView:
        with self.store.transaction():
            r = pending or self.require(actor, case_id, Ref(record_id=record_id, version=1))
            pair = None
            if isinstance(r.data, PairData):
                report = self.require(actor, case_id, r.data.report)
                assert isinstance(report.data, ReportData)
                rubric = self.require(actor, case_id, report.data.rubric)
                assert isinstance(rubric.data, RubricData)
                scores = self.ratings(actor, case_id, r)
                pair = PairView(
                    id=r.id,
                    report_id=report.id,
                    rubric=rubric.data,
                    information_cutoff=r.data.information_cutoff,
                    snapshot_hash=r.data.snapshot_hash,
                    case_version=r.data.case_snapshot.version if r.data.case_snapshot else None,
                    responses=r.data.responses,
                    scored_response_ids=tuple(
                        s.data.response_id for s in scores if isinstance(s.data, RatingData)
                    ),
                    notice=(
                        "Nonrepresentative fixture responses. Arm mapping/seed/metadata "
                        "withheld before authorized adjudication. No human "
                        "time/comprehension study."
                    ),
                )
            read_event = self.cases.event(
                actor,
                "evaluation_read",
                case_id,
                r.id,
                1,
                "Prepare evaluation mutation response"
                if pending
                else "Inspect authorized evaluation",
                policy_version="business-1.6",
            )
            try:
                self.cases.audit.append(read_event)
            except Exception as error:
                if committed_replay:
                    raise WorkflowError(
                        503,
                        "This request already committed. Required inspection audit is unavailable. "
                        "Retry the same idempotency key after recovery; no duplicate was created.",
                    ) from error
                raise
            return EvaluationView(
                summary=summary(r),
                record=None if pair else r,
                pair=pair,
                state="available",
                notice=(
                    "Synthetic demo evaluation. Records and audit follow the "
                    "configured local storage mode."
                ),
                checked_at=self.cases.clock(),
            )

    def workspace(self, actor: Principal, case_id: UUID) -> EvaluationWorkspace:
        with self.store.transaction():
            self.cases.require_case(actor, case_id)
            rows = []
            for r in self.store.records(actor, case_id):
                try:
                    self.require(actor, case_id, reference(r))
                except WorkflowError:
                    continue
                rows.append(summary(r))
            forecasts: list[Ref] = []
            for decision in self.decisions.store.records(actor, case_id):
                if isinstance(decision, ForecastRecord):
                    try:
                        if (
                            self.decisions.view(actor, case_id, decision.id, audit=False).record
                            is not None
                        ):
                            forecasts.append(Ref(record_id=decision.id, version=decision.version))
                    except WorkflowError:
                        continue
            active = self.store.active(actor, case_id)
            visible_active = None
            if active:
                try:
                    visible_active = reference(
                        self.require(actor, case_id, Ref(record_id=active, version=1))
                    )
                except WorkflowError:
                    pass
            return EvaluationWorkspace(
                records=tuple(rows),
                forecasts=tuple(forecasts),
                active=visible_active,
                activation_cursor=Ref(record_id=active, version=1)
                if active and actor.role == Role.STEWARD
                else None,
                notice=(
                    "Fixture engineering only. Real comparator, human study, live "
                    "providers, longitudinal outcomes and real default-path release "
                    "remain unverified/blocked. Evaluations and activations follow "
                    "the configured local storage mode."
                ),
                checked_at=self.cases.clock(),
            )

    def begin(
        self,
        actor: Principal,
        case_id: UUID,
        req: EvaluationMutation,
        operation: str,
        roles: tuple[Role, ...] = (Role.ANALYST, Role.STEWARD),
    ) -> tuple[str, EvaluationView | None]:
        case = self.cases.require_case(actor, case_id)
        if actor.role not in roles:
            self.fail(actor, case_id, 403, "Role is not permitted for this evaluation action")
        request_hash = digest((operation, req.model_dump(mode="json")))
        existing = self.store.key(actor, case_id, req.idempotency_key)
        if existing:
            if existing[0] != request_hash:
                self.fail(actor, case_id, 409, "Idempotency key belongs to a different request")
            return request_hash, self.view(actor, case_id, existing[1], committed_replay=True)
        self.cases.check_version(actor, case_id, req.expected_case_version, case.version)
        return request_hash, None

    def append(
        self,
        actor: Principal,
        case_id: UUID,
        req: EvaluationMutation,
        request_hash: str,
        title: str,
        data: Payload,
        references: tuple[Ref, ...] = (),
        roles: tuple[Role, ...] | None = None,
        expected_active: UUID | None = None,
    ) -> EvaluationView:
        case = self.cases.require_case(actor, case_id)
        allowed = set(case.allowed_roles)
        for parent in references:
            allowed &= set(self.require(actor, case_id, parent).allowed_roles)
        if isinstance(data, DatasetData):
            for entry in data.entries:
                allowed &= set(entry.forecast.allowed_roles)
                for obs in entry.observations:
                    allowed &= set(obs.allowed_roles)
        if roles is not None:
            allowed &= set(roles)
        ordered = tuple(r for r in Role if r in allowed)
        if actor.role not in ordered:
            self.fail(actor, case_id, 403, "Evaluation references are inaccessible")
        now = self.cases.clock()
        event = self.cases.event(
            actor,
            "evaluation_written",
            case_id,
            uuid4(),
            1,
            req.reason,
            policy_version="business-1.6",
        )
        assert event.resource_id is not None
        now = event.occurred_at
        record = EvaluationRecord(
            id=event.resource_id,
            tenant_id=actor.tenant_id,
            workspace_id=actor.workspace_id,
            case_id=case_id,
            case_version=case.version,
            domain=ContextDomain.DECISION_OUTCOME_HISTORY,
            title=title,
            source=Source(kind="synthetic", reference="synthetic:evaluation-fixture", title=title),
            access_class=AccessClass.RESTRICTED
            if Role.VIEWER not in ordered
            else case.access_class,
            allowed_roles=ordered,
            lifecycle=Lifecycle.DRAFT,
            authority=Authority.UNVERIFIED,
            owner_id=actor.subject_id,
            owner_name=f"Demo {actor.role.value}",
            freshness=Freshness(
                created_at=now,
                effective_at=now,
                review_at=now + timedelta(days=7),
                expires_at=now + timedelta(days=3650),
            ),
            evidence_strength="illustrative",
            version=1,
            audit_event_ids=(event.id,),
            consent=CaseConsent(
                purpose="Fictional evaluation and demo release",
                basis="synthetic_demo",
                reference="Explicit local fixture evaluation",
                recorded_at=now,
                actor_id=actor.subject_id,
            ),
            retention_basis="Local fictional demonstration; storage-mode retention",
            reason=req.reason,
            digest=digest(data.model_dump(mode="json")),
            references=references,
            data=data,
        )
        if len(record.model_dump_json().encode()) > 2000000:
            self.fail(actor, case_id, 422, "Evaluation exceeds2MB; reduce selected snapshots")
        response = self.view(actor, case_id, record.id, pending=record)
        try:
            self.store.append(
                actor, record, event, req.idempotency_key, request_hash, expected_active
            )
        except ValueError as error:
            self.fail(actor, case_id, 409, str(error))
        return response

    def dataset(self, actor: Principal, case_id: UUID, req: DatasetCreate) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "dataset")
            if replay:
                return replay
            if len(set((r.record_id, r.version) for r in req.forecasts)) != len(req.forecasts):
                self.fail(actor, case_id, 422, "Do not duplicate forecast references")
            entries = []
            for ref in req.forecasts:
                r = self.decisions.require(actor, case_id, ref.record_id)
                if (
                    not isinstance(r, ForecastRecord)
                    or r.version != ref.version
                    or self.decisions.view(actor, case_id, r.id, audit=False).record is None
                ):
                    self.fail(actor, case_id, 404, "Forecast snapshot unavailable")
                observations = []
                for candidate in self.reviews.store.records(actor, case_id):
                    if isinstance(candidate, OutcomeObservation) and candidate.data.forecast == ref:
                        detail = self.reviews.detail(actor, case_id, candidate.id, audit=False)
                        if detail.record is None:
                            self.fail(actor, case_id, 404, "Outcome snapshot unavailable")
                        observations.append(candidate)
                # A hidden latest correction must not silently disappear from the frozen dataset.
                latest = self.reviews.store.tail(actor, case_id, "outcome_observation", r.id)
                if latest and latest.record_id not in {o.id for o in observations}:
                    self.fail(actor, case_id, 404, "Outcome snapshot unavailable")
                if r.issued_at > self.cases.clock() or any(
                    o.freshness.created_at > self.cases.clock()
                    or o.data.available_at > o.freshness.created_at
                    for o in observations
                ):
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Inconsistent snapshot availability/entry/issuance metadata",
                    )
                entries.append(EvaluationEntry(forecast=r, observations=tuple(observations)))
            data = DatasetData(
                case_snapshot=self.cases.require_case(actor, case_id), entries=tuple(entries)
            )
            return self.append(actor, case_id, req, key, req.title, data)

    def rubric(self, actor: Principal, case_id: UUID, req: RubricCreate) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "rubric")
            if replay:
                return replay
            data = RubricData(
                **req.model_dump(exclude={"expected_case_version", "reason", "idempotency_key"})
            )
            if any(
                v is not None and Decimal(v) < 0
                for v in (req.timing_margin, req.comprehension_margin)
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Noninferiority margins must be nonnegative; real approval remains unverified",
                )
            return self.append(actor, case_id, req, key, req.title, data)

    def split(self, actor: Principal, case_id: UUID, req: SplitCreate) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "split")
            if replay:
                return replay
            parent = self.require(actor, case_id, req.dataset)
            if not isinstance(parent.data, DatasetData):
                self.fail(actor, case_id, 422, "Choose an immutable dataset")
            if req.as_of > parent.freshness.created_at or req.as_of > self.cases.clock():
                self.fail(
                    actor, case_id, 422, "As-of cannot exceed dataset capture or current time"
                )
            typed = [
                e.forecast.data
                for e in parent.data.entries
                if e.forecast.data.status == "estimable"
            ]
            if (
                req.baseline == "last_observed"
                and any(d.outcome_type != "continuous_point" for d in typed)
            ) or (
                req.baseline == "past_base_rate"
                and any(d.outcome_type != "binary_event" for d in typed)
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Baseline is incompatible with a selected forecast outcome type",
                )
            if req.baseline == "constant" and (
                len({d.context.model_dump_json() for d in typed}) > 1
                or any(
                    d.outcome_type == "binary_event"
                    and not Decimal(0) <= Decimal(req.constant or "0") <= Decimal(1)
                    for d in typed
                )
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Constant baseline requires compatible dimensions and binary values in [0,1]",
                )
            data = SplitData(
                **req.model_dump(exclude={"expected_case_version", "reason", "idempotency_key"})
            )
            return self.append(
                actor, case_id, req, key, "Chronological split", data, (req.dataset,)
            )

    def check_configuration(
        self, actor: Principal, case_id: UUID, config: ConfigurationData
    ) -> None:
        review = AdaptiveReview(
            depth=config.default_depth,
            rounds={"quick": 1, "standard": 2, "deep": 3}[config.default_depth],
            limits=config.limits,
        )
        snapshot = CouncilSnapshot(
            case=self.cases.require_case(actor, case_id),
            evidence=(),
            calculations=(),
            user_assumptions=tuple(
                c for c in self.cases.store.claims(actor, case_id) if c.kind == "assumption"
            ),
            captured_at=self.cases.clock(),
        )
        try:
            schedule_review(review, proposed_members(review), config.limits, snapshot)
        except ValueError as error:
            self.fail(
                actor,
                case_id,
                422,
                "Configuration is infeasible under its explicit run limits: " + str(error),
            )

    def configuration(
        self, actor: Principal, case_id: UUID, req: ConfigurationCreate
    ) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "configuration")
            if replay:
                return replay
            data = ConfigurationData(
                **req.model_dump(exclude={"expected_case_version", "reason", "idempotency_key"})
            )
            self.check_configuration(actor, case_id, data)
            return self.append(actor, case_id, req, key, req.title, data)

    def report(self, actor: Principal, case_id: UUID, req: ReportCreate) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "report")
            if replay:
                return replay
            dataset, rubric, split, config = [
                self.require(actor, case_id, r)
                for r in (req.dataset, req.rubric, req.split, req.configuration)
            ]
            if (
                not isinstance(dataset.data, DatasetData)
                or not isinstance(rubric.data, RubricData)
                or not isinstance(split.data, SplitData)
                or not isinstance(config.data, ConfigurationData)
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Report requires exact dataset, rubric, split and configuration",
                )
            if (
                split.data.dataset != req.dataset
                or dataset.case_version != req.expected_case_version
            ):
                self.fail(
                    actor, case_id, 409, "Split/dataset/current-case versions are incompatible"
                )
            self.check_configuration(actor, case_id, config.data)
            actual, baseline, origins = rolling_backtest(dataset.data, split.data)
            goldens = golden_checks(self.cases.clock())
            gates = (
                GateState(
                    name="fixture_goldens",
                    state="passed" if all(g.state == "passed" for g in goldens) else "failed",
                    reason=(
                        "Registered independent numeric/policy/routing/malformed/"
                        "abstention fixture answers"
                    ),
                ),
                GateState(
                    name="chronological_scores",
                    state="passed" if actual.scored and baseline.scored else "blocked",
                    reason=(
                        f"Matched held-out pairs {actual.scored}; baseline pairs "
                        f"{baseline.scored}; exclusions and per-origin training references "
                        "retained"
                    ),
                ),
                GateState(
                    name="real_comparator",
                    state="unverified",
                    reason="Representative executable retrieval-first comparator is not configured",
                ),
                GateState(
                    name="human_timing_comprehension",
                    state="unverified",
                    reason=(
                        "No qualified blinded human study or agreed sample/noninferiority evidence"
                    ),
                ),
                GateState(
                    name="real_outcomes_provider",
                    state="unverified",
                    reason="Only in-memory synthetic observations and simulated providers",
                ),
                GateState(
                    name="real_default_path",
                    state="blocked",
                    reason=(
                        "Requires15% relative unsupported-claim reduction,10pp "
                        "citation-precision improvement, no material timing/comprehension "
                        "decline, zero isolation/audit regression and deterministic "
                        "equality with adequate real evidence"
                    ),
                ),
            )
            data = ReportData(
                dataset=req.dataset,
                rubric=req.rubric,
                split=req.split,
                configuration=req.configuration,
                goldens=goldens,
                forecast_scores=actual,
                baseline_scores=baseline,
                validation_scores=cohort_scores(dataset.data, split.data, origins, "validation"),
                final_scores=cohort_scores(dataset.data, split.data, origins, "final"),
                final_baseline_scores=cohort_scores(
                    dataset.data, split.data, origins, "final", True
                ),
                metrics=self.fixture_metrics(goldens),
                origins=origins,
                gates=gates,
                runtime=(
                    f"Python{platform.python_version()}; DIS-OS{__version__}; Decimal40 "
                    "half-even; evaluation-1.1"
                ),
                producing_versions=(
                    config.data.prompt_version,
                    config.data.registry_version,
                    config.data.model_reference,
                    config.data.contract_version,
                    *config.data.engine_versions,
                    "identity-preprocessing-1.0",
                    "rolling-origin-1.1",
                    dataset.data.golden_version,
                    rubric.data.version_name,
                ),
                demo_gate="passed"
                if all(g.state == "passed" for g in goldens)
                and len(goldens) >= rubric.data.minimum_fixture_cases
                else "failed",
            )
            return self.append(
                actor,
                case_id,
                req,
                key,
                "Immutable fixture evaluation report",
                data,
                (req.dataset, req.rubric, req.split, req.configuration),
            )

    def pair(self, actor: Principal, case_id: UUID, req: PairCreate) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "pair", (Role.STEWARD,))
            if replay:
                return replay
            report = self.require(actor, case_id, req.report)
            if not isinstance(report.data, ReportData):
                self.fail(actor, case_id, 422, "Choose an evaluation report")
            dataset = self.require(actor, case_id, report.data.dataset)
            assert isinstance(dataset.data, DatasetData)
            nonce = secrets.token_hex(32)
            random = Random(int(hashlib.sha256(f"{req.seed}:{nonce}".encode()).hexdigest(), 16))
            arms = ["retrieval_first_fixture", "decision_memory_fixture"]
            random.shuffle(arms)
            config = self.require(actor, case_id, report.data.configuration)
            cutoff = report.data.forecast_scores.checked_at
            case_snapshot = self.cases.store.case_at(actor, case_id, cutoff)
            if case_snapshot is None or case_snapshot.version > dataset.data.case_snapshot.version:
                self.fail(actor, case_id, 422, "No authorized case snapshot exists at the cutoff")
            # The comparator receives only this typed case projection. Forecasts,
            # outcomes, sources and their nested lineage never enter its payload.
            snapshot_hash = digest(case_snapshot.model_dump(mode="json"))
            context = ComparatorContext(
                case=case_snapshot,
                snapshot_hash=snapshot_hash,
                cutoff=report.data.forecast_scores.checked_at,
                configuration_hash=config.digest,
                token_budget=req.token_budget,
            )
            try:
                outputs = tuple(FixtureComparator().execute(context) for _ in arms)
            except ValueError as error:
                self.fail(actor, case_id, 422, str(error))
            responses = tuple(
                BlindResponse(id=uuid4(), label=f"Response {i + 1}", text=output.text)
                for i, output in enumerate(outputs)
            )
            data = PairData(
                report=req.report,
                seed=req.seed,
                assignment_nonce=nonce,
                token_budget=req.token_budget,
                responses=(responses[0], responses[1]),
                arms=(arms[0], arms[1]),
                case_snapshot=case_snapshot,
                input_snapshot=context,
                snapshot_hash=snapshot_hash,
                information_cutoff=report.data.forecast_scores.checked_at,
            )
            return self.append(
                actor,
                case_id,
                req,
                key,
                "Blinded nonrepresentative fixture pair",
                data,
                (req.report,),
            )

    def ratings(
        self, actor: Principal, case_id: UUID, pair: EvaluationRecord
    ) -> tuple[EvaluationRecord, ...]:
        return tuple(
            r
            for r in self.store.records(actor, case_id)
            if isinstance(r.data, RatingData) and r.data.pair == reference(pair)
        )

    def rate(self, actor: Principal, case_id: UUID, req: RatingCreate) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "rating", (Role.ANALYST,))
            if replay:
                return replay
            pair = self.require(actor, case_id, req.pair)
            if not isinstance(pair.data, PairData) or req.response_id not in {
                r.id for r in pair.data.responses
            }:
                self.fail(actor, case_id, 404, "Blinded response unavailable")
            if pair.owner_id == actor.subject_id:
                self.fail(actor, case_id, 403, "Assignment author cannot assess their own pair")
            if any(
                isinstance(r.data, RatingData) and r.data.response_id == req.response_id
                for r in self.ratings(actor, case_id, pair)
            ):
                self.fail(actor, case_id, 409, "Response already scored; assessments are immutable")
            data = RatingData(
                **req.model_dump(exclude={"expected_case_version", "reason", "idempotency_key"}),
                assessor_id=actor.subject_id,
            )
            return self.append(
                actor, case_id, req, key, "Blinded fixture assessment", data, (req.pair,)
            )

    def unblind(self, actor: Principal, case_id: UUID, req: UnblindCreate) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "unblind", (Role.STEWARD, Role.AUDITOR))
            if replay:
                return replay
            pair = self.require(actor, case_id, req.pair)
            if not isinstance(pair.data, PairData):
                self.fail(actor, case_id, 404, "Pair unavailable")
            ratings = self.ratings(actor, case_id, pair)
            if len(ratings) != 2:
                self.fail(
                    actor, case_id, 422, "Complete both blinded assessments before adjudication"
                )
            by_id = {r.data.response_id: r for r in ratings if isinstance(r.data, RatingData)}
            ordered = tuple(by_id[r.id] for r in pair.data.responses)
            scored = {arm: r.data for arm, r in zip(pair.data.arms, ordered, strict=True)}
            baseline = scored["retrieval_first_fixture"]
            candidate = scored["decision_memory_fixture"]
            assert isinstance(baseline, RatingData) and isinstance(candidate, RatingData)

            def ratio(n: int, d: int) -> Decimal | None:
                with localcontext() as ctx:
                    ctx.prec, ctx.rounding = 40, ROUND_HALF_EVEN
                    return Decimal(n) / d if d else None

            a, b = (
                Fraction(baseline.unsupported_claims, baseline.material_claims)
                if baseline.material_claims
                else None,
                Fraction(candidate.unsupported_claims, candidate.material_claims)
                if candidate.material_claims
                else None,
            )
            x, y = (
                Fraction(baseline.valid_citations, baseline.citations)
                if baseline.citations
                else None,
                Fraction(candidate.valid_citations, candidate.citations)
                if candidate.citations
                else None,
            )
            with localcontext() as ctx:
                ctx.prec, ctx.rounding = 40, ROUND_HALF_EVEN
                gates = [
                    GateState(
                        name="unsupported_claim_reduction_fixture",
                        state="blocked"
                        if a is None or a == 0 or b is None
                        else "passed"
                        if (a - b) / a >= Fraction(15, 100)
                        else "failed",
                        reason=(
                            "15% relative threshold; zero/undefined baseline blocks; "
                            "manual fixture counts only"
                        ),
                    ),
                    GateState(
                        name="citation_precision_fixture",
                        state="blocked"
                        if x is None or y is None or x > Fraction(9, 10)
                        else "passed"
                        if y - x >= Fraction(1, 10)
                        else "failed",
                        reason=(
                            "10 percentage points; ceiling/undefined baseline blocks; "
                            "manual fixture counts only"
                        ),
                    ),
                    GateState(
                        name="real_default_path",
                        state="blocked",
                        reason=(
                            "Nonrepresentative comparator, no qualified human "
                            "timing/comprehension, no adequate real/provider/outcome evidence; "
                            "fixture thresholds cannot release real default"
                        ),
                    ),
                ]
            data = UnblindData(
                pair=req.pair,
                ratings=(reference(ordered[0]), reference(ordered[1])),
                seed=pair.data.seed,
                assignment_nonce=pair.data.assignment_nonce,
                mapping=pair.data.arms,
                response_ids=(pair.data.responses[0].id, pair.data.responses[1].id),
                gates=tuple(gates),
                comparator_version=pair.data.comparator_version,
                metrics=tuple(
                    EvaluationMetric(
                        name=arm + " / " + name,
                        value=str(ratio(n, d)) if d else None,
                        numerator=n,
                        denominator=d,
                        method="Manual fixture annotation ratio; zero denominator abstains",
                    )
                    for arm, rating in scored.items()
                    if isinstance(rating, RatingData)
                    for name, n, d in (
                        (
                            "unsupported_claim_rate",
                            rating.unsupported_claims,
                            rating.material_claims,
                        ),
                        ("citation_precision", rating.valid_citations, rating.citations),
                        (
                            "citation_completeness",
                            rating.cited_claims,
                            rating.claims_needing_citations,
                        ),
                        ("freshness_compliance", rating.fresh_citations, rating.freshness_checks),
                        ("context_relevance", rating.context_relevance, 5),
                        ("abstention", int(rating.abstained), 1),
                    )
                ),
            )
            return self.append(
                actor,
                case_id,
                req,
                key,
                "Authorized fixture adjudication/unblinding",
                data,
                (req.pair, *tuple(reference(r) for r in ordered)),
                (Role.STEWARD, Role.AUDITOR),
            )

    def activate(self, actor: Principal, case_id: UUID, req: ActivationCreate) -> EvaluationView:
        with self.store.transaction():
            key, replay = self.begin(actor, case_id, req, "activation", (Role.STEWARD,))
            if replay:
                return replay
            if req.target != "demo":
                self.fail(
                    actor,
                    case_id,
                    422,
                    (
                        "Real default-path release blocked: missing representative "
                        "comparator, real outcomes, provider/human evidence and agreed "
                        "adequacy/noninferiority margins"
                    ),
                )
            report = self.require(actor, case_id, req.report)
            config = self.require(actor, case_id, req.configuration)
            if (
                not isinstance(report.data, ReportData)
                or not isinstance(config.data, ConfigurationData)
                or report.data.configuration != req.configuration
            ):
                self.fail(actor, case_id, 422, "Report/configuration identities are incompatible")
            if (
                report.data.demo_gate != "passed"
                or not report.freshness.current(self.cases.clock())
                or report.case_version != self.cases.require_case(actor, case_id).version
                or report.case_version != req.expected_case_version
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Current applicable fixture report with a passed demo gate is required",
                )
            self.check_configuration(actor, case_id, config.data)
            current = self.store.active(actor, case_id)
            if current != req.expected_active:
                self.fail(
                    actor, case_id, 409, "Active configuration changed; inspect and reapprove"
                )
            refs = [req.report, req.configuration]
            previous = Ref(record_id=current, version=1) if current else None
            if req.rollback_to:
                target = self.require(actor, case_id, req.rollback_to)
                if (
                    not isinstance(target.data, ActivationData)
                    or target.data.configuration != req.configuration
                    or target.data.report != req.report
                ):
                    self.fail(
                        actor,
                        case_id,
                        422,
                        "Rollback target must bind this exact prior configuration and report",
                    )
                cursor = previous
                found = False
                while cursor:
                    ancestor = self.require(actor, case_id, cursor)
                    if cursor == req.rollback_to:
                        found = True
                        break
                    if not isinstance(ancestor.data, ActivationData):
                        break
                    cursor = ancestor.data.previous_activation
                if not found:
                    self.fail(
                        actor, case_id, 422, "Rollback target is not in the active release history"
                    )
                refs.append(req.rollback_to)
            data = ActivationData(
                report=req.report,
                configuration=req.configuration,
                previous_activation=previous,
                rollback_to=req.rollback_to,
            )
            # Previous identity remains inspectable. Revocation must allow explicit recovery.
            return self.append(
                actor,
                case_id,
                req,
                key,
                "Explicit demo rollback"
                if req.rollback_to
                else "Explicit demo configuration activation",
                data,
                tuple(refs),
                expected_active=req.expected_active,
            )

    def current_configuration(self, actor: Principal, case_id: UUID) -> DemoConfigurationPin | None:
        with self.store.transaction():
            active = self.store.active(actor, case_id)
            if active is None:
                return None
            record = self.require(actor, case_id, Ref(record_id=active, version=1))
            assert isinstance(record.data, ActivationData)
            report = self.require(actor, case_id, record.data.report)
            config = self.require(actor, case_id, record.data.configuration)
            if (
                not isinstance(config.data, ConfigurationData)
                or not isinstance(report.data, ReportData)
                or report.data.demo_gate != "passed"
                or not report.freshness.current(self.cases.clock())
                or report.case_version != self.cases.require_case(actor, case_id).version
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Active demo evaluation is no longer eligible; explicit recovery required",
                )
            self.check_configuration(actor, case_id, config.data)
            return DemoConfigurationPin(
                configuration=reference(config),
                digest=config.digest,
                activation=reference(record),
                default_depth=config.data.default_depth,
                limits=config.data.limits,
                prompt_version=config.data.prompt_version,
                registry_version=config.data.registry_version,
                model_reference=config.data.model_reference,
            )

    def validate_configuration(
        self, actor: Principal, case_id: UUID, pin: DemoConfigurationPin
    ) -> None:
        """A saved team may retain an older config, but cannot start from revoked evidence."""
        with self.store.transaction():
            activation = self.require(actor, case_id, pin.activation)
            config = self.require(actor, case_id, pin.configuration)
            if not isinstance(activation.data, ActivationData) or not isinstance(
                config.data, ConfigurationData
            ):
                self.fail(actor, case_id, 422, "Producing configuration is incompatible")
            report = self.require(actor, case_id, activation.data.report)
            if (
                not isinstance(report.data, ReportData)
                or activation.data.configuration != pin.configuration
                or report.data.configuration != pin.configuration
                or config.digest != pin.digest
                or config.data.limits != pin.limits
                or report.data.demo_gate != "passed"
                or not report.freshness.current(self.cases.clock())
                or report.case_version != self.cases.require_case(actor, case_id).version
            ):
                self.fail(
                    actor,
                    case_id,
                    422,
                    (
                        "Producing evaluation is no longer eligible; "
                        "propose an explicitly reviewed amendment"
                    ),
                )
            self.check_configuration(actor, case_id, config.data)
