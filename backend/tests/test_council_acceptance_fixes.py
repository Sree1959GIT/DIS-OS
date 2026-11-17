import asyncio
import json
from dataclasses import replace
from typing import Any
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.case_service import CaseService, WorkflowError
from dis_os.council_contracts import (
    ProposalInput,
    ProviderReply,
    Specialist,
    SpecialistOutput,
    StartCouncil,
    Tool,
)
from dis_os.council_service import CouncilService
from dis_os.council_store import InMemoryCouncil
from dis_os.council_verifier import report
from dis_os.quant_service import QuantitativeService
from dis_os.quant_store import InMemoryQuantitative
from tests.test_case_workflows import Clock, headers, new_case, new_excerpt, new_source
from tests.test_case_workflows import environment as environment
from tests.test_council import finished, propose, start
from tests.test_quant_workflows import calculate_input, create_input, input_payload


def test_expiry_during_advisor_cannot_record_a_false_execution_pass(
    environment: tuple[Services, Clock],
) -> None:
    from dis_os.case_contracts import CaseApproval, CaseInput, CaseMemory, ExcerptInput, SourceInput
    from dis_os.contracts import EvidenceReference
    from tests.test_case_workflows import source_payload

    services, clock = environment
    council = scope(services)
    actor = services.identity.authenticate("demo-steward")
    assert actor
    case = council.cases.create_case(
        actor,
        CaseInput(title="Final eligibility fixture", question="Recheck all outputs after Advisor"),
    )
    source = council.cases.add_source(
        actor, case.id, SourceInput.model_validate(source_payload())
    ).record
    excerpt = council.cases.add_excerpt(
        actor,
        case.id,
        ExcerptInput(
            title="Isolated quotation",
            source_record=EvidenceReference(record_id=source.id, version=1),
            excerpt="Fictional isolated quotation",
            locator="p1",
        ),
    ).record
    for original in (source, excerpt):
        data = original.model_dump()
        data.update(
            version=2,
            lifecycle="canonical",
            authority="authoritative",
            evidence_strength="documented",
            source={"kind": "human", "reference": "local:unit-policy", "title": "Unit only"},
            consent={
                "basis": "user_supplied",
                "purpose": "Isolated test",
                "reference": "unit-permission",
                "recorded_at": clock(),
                "actor_id": actor.subject_id,
            },
            approval=CaseApproval(
                case_id=case.id,
                record_id=original.id,
                record_version=2,
                approved_by=actor.subject_id,
                approved_at=clock(),
                policy_version="business-1.1",
            ),
        )
        if original.record_type == "excerpt":
            data["source_record"] = {"record_id": source.id, "version": 2}
        saved = CaseMemory.model_validate(data)
        council.cases.store.save_memory(
            actor,
            saved,
            council.cases.event(
                actor, "lifecycle_changed", case.id, saved.id, 2, "Unit-only eligible fixture"
            ),
        )

    class ExpiringAdvisor(BoundaryProvider):
        async def execute(self, request: Any, cancellation: asyncio.Event) -> ProviderReply:
            reply = await super().execute(request, cancellation)
            if request.member.specialist == Specialist.LIBRARIAN:
                return ProviderReply(
                    payload={
                        **reply.payload,
                        "claims": [
                            {
                                "id": "exact",
                                "statement": excerpt.excerpt,
                                "citations": [{"record_id": str(excerpt.id), "version": 2}],
                            }
                        ],
                    }
                )
            if request.member.specialist == Specialist.ADVISOR:
                # Advisor omits the quotation. Final verification must still
                # recheck the Librarian's earlier result before recording a pass.
                clock.value = source.freshness.review_at
            return reply

    app = create_app(
        replace(
            services,
            quantitative=council.quantitative.store,
            council=council.store,
            specialist_provider=ExpiringAdvisor(),
        )
    )
    with TestClient(app, base_url="http://localhost", client=("127.0.0.1", 50000)) as c:
        plan = propose(c, case.id, evidence=[{"record_id": str(excerpt.id), "version": 2}])
        view = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
        assert view["run"]["status"] == "blocked" and view["run"]["verification_status"] == "failed"
        assert not view["run"]["verification"]["passed"] and not view["disclosure_allowed"]
        assert view["run"]["outputs"] == [] and view["run"]["advisor"] is None
        assert any(
            i["code"] == "ineligible_evidence" for i in view["run"]["verification"]["issues"]
        )


class BoundaryProvider:
    def __init__(
        self, role: Specialist | None = None, delay: float = 0, fail: bool = False
    ) -> None:
        self.role, self.delay, self.fail = role, delay, fail
        self.requests: list[Any] = []

    async def execute(self, request: Any, cancellation: asyncio.Event) -> ProviderReply:
        self.requests.append(request)
        if request.member.specialist == self.role:
            if self.fail:
                raise RuntimeError("Test provider unavailable")
            await asyncio.sleep(self.delay)
        else:
            await asyncio.sleep(0.002)
        return ProviderReply(
            payload=SpecialistOutput(specialist=request.member.specialist).model_dump(mode="json")
        )


def scope(services: Services) -> CouncilService:
    assert services.cases is not None
    cases = CaseService(services.cases, services.audit, services.clock)
    quant = QuantitativeService(cases, InMemoryQuantitative(services.cases, services.audit))
    return CouncilService(
        cases, quant, InMemoryCouncil(services.cases, quant.store, services.audit)
    )


def test_queued_dispatch_reauthorizes_before_provider_receives_context(
    environment: tuple[Services, Clock],
) -> None:
    from dis_os.case_contracts import CaseInput, ExcerptInput, SourceInput
    from dis_os.contracts import EvidenceReference, Role
    from dis_os.council_runtime import CouncilRuntime
    from tests.test_case_workflows import source_payload

    services, _ = environment
    council = scope(services)
    actor = services.identity.authenticate("demo-analyst")
    steward = services.identity.authenticate("demo-steward")
    assert actor and steward
    case = council.cases.create_case(
        actor,
        CaseInput(title="Queued permission fixture", question="Reauthorize after capacity wait"),
    )
    source = council.cases.add_source(
        actor, case.id, SourceInput.model_validate(source_payload())
    ).record
    excerpt = council.cases.add_excerpt(
        actor,
        case.id,
        ExcerptInput(
            title="Queued excerpt",
            source_record=EvidenceReference(record_id=source.id, version=1),
            excerpt="Fictional scoped text",
            locator="p1",
        ),
    ).record
    plan = council.propose(
        actor,
        case.id,
        ProposalInput(
            expected_case_version=1,
            evidence=(EvidenceReference(record_id=excerpt.id, version=1),),
            reason="Approve exact queued context",
        ),
    )
    state, _ = council.approve(
        actor,
        case.id,
        plan.id,
        StartCouncil(
            expected_team_version=1,
            approved=True,
            idempotency_key=uuid4(),
            reason="Explicit queued test",
        ),
    )
    provider = BoundaryProvider()
    runtime = CouncilRuntime(council, provider)
    member = next(m for m in plan.members if m.specialist == Specialist.LIBRARIAN)
    request = council.provider_input(actor, state, member, 1)

    async def exercise() -> None:
        runtime.slots = asyncio.Semaphore(0)
        pending = asyncio.create_task(runtime.dispatch(actor, request, state))
        await asyncio.sleep(0)
        revoked = excerpt.model_copy(
            update={"version": 2, "access_class": "restricted", "allowed_roles": (Role.STEWARD,)}
        )
        council.cases.store.save_memory(
            steward,
            revoked,
            council.cases.event(
                steward, "memory_updated", case.id, revoked.id, 2, "Isolated queued ACL revocation"
            ),
        )
        runtime.slots.release()
        with pytest.raises(WorkflowError) as denied:
            await pending
        assert denied.value.status == 404 and provider.requests == []

    asyncio.run(exercise())


def domain_tags(value: Any) -> set[str]:
    if isinstance(value, dict):
        return ({value["domain"]} if "domain" in value else set()) | set().union(
            *(domain_tags(v) for v in value.values())
        )
    if isinstance(value, list):
        return set().union(*(domain_tags(v) for v in value))
    return set()


def test_recursive_provider_payload_and_tool_projection(
    environment: tuple[Services, Clock],
) -> None:
    base, _ = environment
    provider = BoundaryProvider()
    council = scope(base)
    services = replace(
        base,
        quantitative=council.quantitative.store,
        council=council.store,
        specialist_provider=provider,
    )
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as c:
        case = new_case(c)
        source = new_source(c, case)
        excerpt = new_excerpt(c, case, source)
        payload = input_payload()
        payload["evidence"] = [{"record_id": str(excerpt.record.id), "version": 1}]
        record = create_input(c, str(case.id), payload)
        calc = calculate_input(c, str(case.id), record)
        plan = propose(c, case.id, calculations=[{"record_id": str(calc.id), "version": 1}])
        view = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
        assert view["run"]["status"] == "completed" and view["disclosure_allowed"]
        permitted = {
            Specialist.LIBRARIAN: {"case_context", "canonical_evidence"},
            Specialist.QUANTITATIVE: {"case_context", "quantitative_lineage"},
            Specialist.BUSINESS: {"case_context"},
            Specialist.PLANNER: {"case_context", "risk_dissent"},
            Specialist.RISK: {
                "case_context",
                "canonical_evidence",
                "quantitative_lineage",
                "risk_dissent",
            },
            Specialist.VERIFIER: {
                "case_context",
                "canonical_evidence",
                "quantitative_lineage",
                "risk_dissent",
            },
            Specialist.ADVISOR: {"risk_dissent"},
        }
        for request in provider.requests:
            assert (
                domain_tags(request.model_dump(mode="json")) <= permitted[request.member.specialist]
            )
        request = next(
            r for r in provider.requests if r.member.specialist == Specialist.QUANTITATIVE
        )
        projected = request.calculations[0].model_dump(mode="json")
        assert request.provider_contract_version == "1.1" and not request.evidence
        assert projected["specification"] == record.data.specification.model_dump(mode="json")
        assert projected["output"] == calc.output.model_dump(mode="json")
        assert projected["evidence_references"] == payload["evidence"]
        for key in (
            "input_snapshot",
            "evidence_snapshots",
            "consent",
            "approval",
            "owner_name",
            "source",
        ):
            assert key not in projected
        assert excerpt.record.excerpt is not None
        assert excerpt.record.excerpt not in json.dumps(projected)
        assert source.record.source.reference not in json.dumps(projected)
        # Authorized user history retains the complete original evidence and source.
        historical = view["run"]["team"]["snapshot"]["calculations"][0]
        assert (
            historical["evidence_snapshots"][0]["excerpt"]["record"]["excerpt"]
            == excerpt.record.excerpt
        )
        assert historical["input_snapshot"]["version"] == 1
        actor = services.identity.authenticate("demo-analyst")
        assert actor
        state = council.state(actor, case.id, UUID(view["run"]["id"]))
        member = next(
            m for m in state.record.team.members if m.specialist == Specialist.QUANTITATIVE
        )
        assert (
            council.tool(actor, state, member, Tool.CALCULATIONS)[0].model_dump(mode="json")
            == projected
        )
        with pytest.raises(WorkflowError) as denied:
            council.tool(actor, state, member, Tool.EVIDENCE, record.data.evidence[0])
        assert denied.value.status == 403
        with pytest.raises(WorkflowError) as absent:
            council.tool(actor, state, member, Tool.CALCULATIONS, record.data.evidence[0])
        assert absent.value.status == 404
        with pytest.raises(WorkflowError) as nested:
            council.check_domains(
                actor,
                state,
                member,
                {"metadata": [{"record": {"domain": "canonical_evidence", "text": "forbidden"}}]},
            )
        assert nested.value.status == 403
        foreign = services.identity.authenticate(
            "review-foreign-analyst"
        ) or services.identity.authenticate("foreign-analyst")
        assert foreign
        with pytest.raises(WorkflowError) as scoped:
            council.tool(foreign, state, member, Tool.CALCULATIONS)
        assert scoped.value.status == 404
        # A bad adapter can attach an excluded domain inside an otherwise
        # accessible evidence view. The actual tool/provider boundary must deny it.
        from dis_os.case_contracts import ExcerptInput
        from dis_os.contracts import ContextDomain, EvidenceReference

        altered = source.record.model_copy(
            update={"version": 2, "domain": ContextDomain.DOMAIN_POLICY}
        )
        council.cases.store.save_memory(
            actor,
            altered,
            council.cases.event(
                actor, "memory_updated", case.id, altered.id, 2, "Isolated nested-domain fixture"
            ),
        )
        linked = council.cases.add_excerpt(
            actor,
            case.id,
            ExcerptInput(
                title="Nested domain fixture",
                source_record=EvidenceReference(record_id=altered.id, version=2),
                excerpt="Excluded-domain source content",
                locator="p1",
            ),
        )
        proposed = council.propose(
            actor,
            case.id,
            ProposalInput(
                expected_case_version=1,
                evidence=(EvidenceReference(record_id=linked.record.id, version=1),),
                reason="Validate recursive evidence boundary",
            ),
        )
        pending, _ = council.approve(
            actor,
            case.id,
            proposed.id,
            StartCouncil(
                expected_team_version=1,
                approved=True,
                idempotency_key=uuid4(),
                reason="Isolated boundary test",
            ),
        )
        librarian = next(m for m in proposed.members if m.specialist == Specialist.LIBRARIAN)
        before = len(provider.requests)
        with pytest.raises(WorkflowError) as nested_tool:
            council.provider_input(actor, pending, librarian, 1)
        assert nested_tool.value.status == 403 and len(provider.requests) == before


@pytest.mark.parametrize(
    "phase,delay,fail,duration,expected,verification",
    [
        (Specialist.RISK, 0.5, False, 100, "timed_out", "not_started"),
        (Specialist.RISK, 1.5, False, 10000, "timed_out", "not_started"),
        (Specialist.VERIFIER, 0.5, False, 100, "timed_out", "interrupted"),
        (Specialist.VERIFIER, 0, True, 10000, "failed", "interrupted"),
        (Specialist.BUSINESS, 0, True, 10000, "partial", "passed"),
    ],
)
def test_execution_verification_and_release_states(
    environment: tuple[Services, Clock],
    phase: Specialist,
    delay: float,
    fail: bool,
    duration: int,
    expected: str,
    verification: str,
) -> None:
    provider = BoundaryProvider(phase, delay, fail)
    services = replace(environment[0], specialist_provider=provider)
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as c:
        case = new_case(c)
        plan = propose(c, case.id)
        response = c.put(
            f"/api/cases/{case.id}/council/teams/{plan['id']}",
            headers=headers(),
            json={
                "expected_version": 1,
                "members": plan["members"],
                "limits": {**plan["limits"], "duration_ms": duration},
                "reason": "Explicit regression deadline",
            },
        )
        assert response.status_code == 200
        view = finished(c, case.id, start(c, case.id, response.json())["run"]["id"])
        record = view["run"]
        assert record["status"] == expected and record["verification_status"] == verification
        assert view["execution_verification_status"] == verification
        if verification == "passed":
            assert (
                record["verification"]["passed"]
                and view["current_verification"]["passed"]
                and view["disclosure_allowed"]
            )
        else:
            assert record["verification"] is None and view["current_verification"] is None
            assert (
                not view["disclosure_allowed"]
                and not record["outputs"]
                and record["advisor"] is None
            )
            for activity in record["activities"]:
                if activity["attempts"] > 0:
                    assert (
                        "Not started" not in activity["message"]
                        and "Not executed" not in activity["message"]
                    )


@pytest.mark.parametrize(
    "phase,expected", [(Specialist.RISK, "not_started"), (Specialist.VERIFIER, "interrupted")]
)
def test_cancellation_distinguishes_attempts_and_verification(
    environment: tuple[Services, Clock], phase: Specialist, expected: str
) -> None:
    import time

    provider = BoundaryProvider(phase, 0.7)
    services = replace(environment[0], specialist_provider=provider)
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as c:
        case = new_case(c)
        plan = propose(c, case.id)
        view = start(c, case.id, plan)
        run = view["run"]
        for _ in range(100):
            if any(r.member.specialist == phase for r in provider.requests):
                break
            time.sleep(0.005)
        result = c.post(
            f"/api/cases/{case.id}/council/runs/{run['id']}/cancel",
            headers=headers(),
            json={"expected_control_version": 1, "reason": "User stopped a started attempt"},
        )
        assert result.status_code == 200
        value = result.json()
        record = value["run"]
        assert record["status"] == "cancelled" and record["verification_status"] == expected
        assert (
            record["verification"] is None
            and not value["disclosure_allowed"]
            and record["advisor"] is None
        )
        assert any(
            a["attempts"] and "after an attempt began" in a["message"] for a in record["activities"]
        )
        assert any(
            not a["attempts"] and "Not started" in a["message"] for a in record["activities"]
        )


def test_legacy_early_pass_report_preserved_but_not_certified(
    environment: tuple[Services, Clock],
) -> None:
    services, _ = environment
    council = scope(services)
    actor = services.identity.authenticate("demo-steward")
    assert actor
    from dis_os.case_contracts import CaseInput

    case = council.cases.create_case(
        actor, CaseInput(title="Legacy fixture", question="Do not rewrite old reports")
    )
    plan = council.propose(
        actor, case.id, ProposalInput(expected_case_version=1, reason="Fixture proposal")
    )
    state, _ = council.approve(
        actor,
        case.id,
        plan.id,
        StartCouncil(
            expected_team_version=1,
            approved=True,
            idempotency_key=uuid4(),
            reason="Fixture approval",
        ),
    )
    state.record = state.record.model_copy(
        update={
            "schema_version": "3.0",
            "status": "timed_out",
            "verification_status": None,
            "verification": report(council.cases, ()),
        }
    )
    original = state.record.model_dump_json()
    view = council.view(actor, case.id, state.record.id)
    assert (
        state.record.model_dump_json() == original
        and view.run.verification
        and view.run.verification.passed
    )
    assert view.execution_verification_status == "unrecorded" and view.current_verification is None
    assert not view.disclosure_allowed and view.current_eligibility == "not_assessed"
