"""Manual quantitative workflows, explicit assumptions and historical authorization."""

from datetime import timedelta
from uuid import UUID, uuid4

from dis_os.case_contracts import CaseConsent, LinkedEvidenceView
from dis_os.case_service import CaseService, roles_for
from dis_os.contracts import (
    AccessClass,
    Authority,
    EvidenceReference,
    Freshness,
    Lifecycle,
    Principal,
    Source,
)
from dis_os.engines import calculate
from dis_os.quant_contracts import (
    CalculationResult,
    CalculationRun,
    CalculationSummary,
    EngineOutput,
    QuantInputData,
    QuantInputUpdate,
    QuantitativeInput,
)
from dis_os.quant_store import QuantitativeStore


class QuantitativeService:
    def __init__(self, cases: CaseService, store: QuantitativeStore) -> None:
        self.cases, self.store = cases, store

    def evidence(
        self, actor: Principal, case_id: UUID, refs: tuple[EvidenceReference, ...]
    ) -> tuple[LinkedEvidenceView, ...]:
        return tuple(self.cases.inspect_reference(actor, case_id, ref) for ref in refs)

    def inputs(self, actor: Principal, case_id: UUID) -> tuple[QuantitativeInput, ...]:
        self.cases.require_case(actor, case_id)
        self.cases.audit.append(
            self.cases.event(actor, "registry_read", case_id, policy_version="business-1.2")
        )
        return self.store.inputs(actor, case_id)

    def input(
        self, actor: Principal, case_id: UUID, record_id: UUID, version: int | None = None
    ) -> QuantitativeInput:
        self.cases.require_case(actor, case_id)
        record = self.store.input(actor, case_id, record_id, version)
        if record is None:
            self.cases.fail(actor, case_id, 404, "Quantitative input not found")
        self.cases.audit.append(
            self.cases.event(
                actor,
                "record_read",
                case_id,
                record.id,
                record.version,
                policy_version="business-1.2",
            )
        )
        return record

    def save_input(
        self,
        actor: Principal,
        case_id: UUID,
        data: QuantInputData,
        record_id: UUID | None = None,
        expected: int | None = None,
        reason: str = "Explicit user assumptions saved",
    ) -> QuantitativeInput:
        with self.store.transaction():
            case = self.cases.require_case(actor, case_id)
            self.cases.require_write(actor, case_id)
            old = self.input(actor, case_id, record_id) if record_id else None
            if old:
                self.cases.check_version(actor, case_id, expected or 0, old.version)
                if data.access_class != old.access_class:
                    self.cases.fail(
                        actor, case_id, 422, "Input access is immutable; save a separate input"
                    )
            snapshots = self.evidence(actor, case_id, data.evidence)
            if data.access_class == AccessClass.INTERNAL and any(
                s.excerpt.record.access_class == AccessClass.RESTRICTED for s in snapshots
            ):
                self.cases.fail(
                    actor, case_id, 422, "Choose restricted input access for restricted evidence"
                )
            if len(self.store.inputs(actor, case_id)) >= 100 and old is None:
                self.cases.fail(actor, case_id, 422, "Demo limit: 100 input records per case")
            if old and old.version >= 100:
                self.cases.fail(actor, case_id, 422, "Demo limit: 100 revisions per input")
            now, new_id = self.cases.clock(), old.id if old else uuid4()
            version = old.version + 1 if old else 1
            event = self.cases.event(
                actor,
                "quantitative_input_revised" if old else "quantitative_input_created",
                case_id,
                new_id,
                version,
                reason,
                previous_version=old.version if old else None,
                policy_version="business-1.2",
            )

            record = QuantitativeInput(
                id=new_id,
                case_id=case_id,
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                title=data.title,
                source=Source(
                    reference="synthetic:manual-quantitative-assumptions",
                    title=data.title,
                    kind="synthetic",
                ),
                access_class=data.access_class,
                allowed_roles=roles_for(data.access_class),
                lifecycle=Lifecycle.DRAFT,
                authority=Authority.UNVERIFIED,
                owner_id=old.owner_id if old else actor.subject_id,
                owner_name=old.owner_name if old else f"Demo {actor.role.value}",
                freshness=old.freshness
                if old
                else Freshness(
                    created_at=now,
                    effective_at=now,
                    review_at=now + timedelta(days=7),
                    expires_at=now + timedelta(days=30),
                ),
                evidence_strength="illustrative",
                version=version,
                audit_event_ids=(old.audit_event_ids if old else ()) + (event.id,),
                consent=old.consent
                if old
                else CaseConsent(
                    purpose="Local illustrative quantitative scenario",
                    basis="synthetic_demo",
                    reference="Explicit user assumption acknowledgement",
                    recorded_at=now,
                    actor_id=actor.subject_id,
                ),
                retention_basis="Process lifetime only; all inputs/results reset on API restart",
                data=data,
                case_snapshot=case,
                revised_at=now,
            )
            self.store.save_input(actor, record, event)
            return record

    def revise(
        self, actor: Principal, case_id: UUID, record_id: UUID, data: QuantInputUpdate
    ) -> QuantitativeInput:
        return self.save_input(
            actor,
            case_id,
            QuantInputData.model_validate(data.model_dump(exclude={"expected_version", "reason"})),
            record_id,
            data.expected_version,
            data.reason,
        )

    def run(self, actor: Principal, case_id: UUID, request: CalculationRun) -> CalculationResult:
        with self.store.transaction():
            current_case = self.cases.require_case(actor, case_id)
            self.cases.require_write(actor, case_id)
            record = self.input(actor, case_id, request.input.record_id, request.input.version)
            evidence = self.evidence(actor, case_id, record.data.evidence)
            if len(self.store.results(actor, case_id)) >= 200:
                self.cases.fail(
                    actor,
                    case_id,
                    422,
                    "Demo limit: 200 results per case; no results were overwritten",
                )
            output, reproducibility = calculate(record.data.specification)
            extra: tuple[str, ...] = ()
            if current_case.version != record.case_snapshot.version:
                extra += (
                    f"Using captured case v{record.case_snapshot.version};"
                    f" current case is v{current_case.version}.",
                )
            if not record.freshness.current(self.cases.clock()):
                extra += (
                    "Input review period is no longer current;"
                    " this remains an explicit illustrative assumption scenario.",
                )
            if extra:
                output = EngineOutput.model_validate(
                    output.model_dump() | {"warnings": output.warnings + extra}
                )
            result_id = uuid4()
            event = self.cases.event(
                actor,
                "calculation_run",
                case_id,
                result_id,
                1,
                request.reason,
                policy_version="business-1.2",
            )
            result = CalculationResult(
                id=result_id,
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                case_id=case_id,
                created_at=event.occurred_at,
                actor_id=actor.subject_id,
                input_reference=EvidenceReference(record_id=record.id, version=record.version),
                case_reference=EvidenceReference(
                    record_id=case_id, version=record.case_snapshot.version
                ),
                input_snapshot=record,
                evidence_snapshots=evidence,
                reproducibility=reproducibility,
                output=output,
                audit_event_id=event.id,
            )
            self.store.save_result(actor, result, event)
            return result

    def results(self, actor: Principal, case_id: UUID) -> tuple[CalculationSummary, ...]:
        self.cases.require_case(actor, case_id)
        self.cases.audit.append(
            self.cases.event(actor, "calculation_read", case_id, policy_version="business-1.2")
        )
        return tuple(
            CalculationSummary(
                id=r.id,
                title=r.input_snapshot.title,
                engine=r.input_snapshot.data.specification.engine,
                created_at=r.created_at,
                input_reference=r.input_reference,
                metrics=r.output.metrics,
            )
            for r in self.store.results(actor, case_id)
        )

    def result(self, actor: Principal, case_id: UUID, result_id: UUID) -> CalculationResult:
        self.cases.require_case(actor, case_id)
        result = self.store.result(actor, case_id, result_id)
        if result is None:
            self.cases.fail(actor, case_id, 404, "Calculation not found")
        self.cases.audit.append(
            self.cases.event(
                actor, "calculation_read", case_id, result_id, 1, policy_version="business-1.2"
            )
        )
        return result

    def inspect(
        self, actor: Principal, case_id: UUID, result_id: UUID, reference: EvidenceReference
    ) -> LinkedEvidenceView:
        with self.store.transaction():
            result = self.result(actor, case_id, result_id)
            if reference not in result.input_snapshot.data.evidence:
                self.cases.fail(actor, case_id, 404, "Calculation evidence not found")
            return self.cases.inspect_reference(actor, case_id, reference)
