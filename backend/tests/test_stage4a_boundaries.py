import asyncio
import json
import time
from dataclasses import replace
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.case_contracts import CaseApproval, CaseMemory
from dis_os.case_service import WorkflowError
from dis_os.contracts import AuditEvent, EvidenceReference, Role
from dis_os.council_contracts import (
    ProposalInput,
    ProviderReply,
    Specialist,
    SpecialistInput,
    StartCouncil,
)
from dis_os.council_provider import SimulatedSpecialists
from dis_os.council_runtime import CouncilRuntime
from dis_os.decision_contracts import ComparisonRecord
from dis_os.decision_store import InMemoryDecisions
from dis_os.review_store import InMemoryReviews
from tests.test_case_workflows import Clock, headers, new_case, new_excerpt, new_source
from tests.test_case_workflows import environment as environment
from tests.test_council import finished, propose, start
from tests.test_council_acceptance_fixes import domain_tags, scope
from tests.test_quant_workflows import calculate_input, create_input, input_payload
from tests.test_stage4a import adaptive, choose, comparison_data, freeze


class CapturingProvider(SimulatedSpecialists):
    def __init__(self) -> None:
        self.requests: list[SpecialistInput] = []

    async def execute(self, request: SpecialistInput, cancellation: asyncio.Event) -> ProviderReply:
        self.requests.append(request)
        return await super().execute(request, cancellation)


def test_recursive_optional_projections_and_exact_provider_boundary(
    environment: tuple[Services, Clock],
) -> None:
    base, _ = environment
    council = scope(base)
    provider = CapturingProvider()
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
        plan = propose(
            c,
            case.id,
            evidence=[{"record_id": str(excerpt.record.id), "version": 1}],
            calculations=[{"record_id": str(calc.id), "version": 1}],
            adaptive=adaptive(
                "quick",
                preparation_units=3072,
                risk_units=4096,
                verification_units=4096,
                characteristics={
                    "domain_sme": "requested",
                    "adversarial": "requested",
                    "geopolitical": "requested",
                },
            ),
        )
        view = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
        assert view["run"]["status"] == "completed", view
        permitted = {
            Specialist.SME: {
                "case_context",
                "canonical_evidence",
                "quantitative_lineage",
                "domain_policy",
            },
            Specialist.ADVERSARIAL: {
                "case_context",
                "canonical_evidence",
                "quantitative_lineage",
                "risk_dissent",
            },
            Specialist.GEOPOLITICAL: {"case_context", "canonical_evidence", "domain_policy"},
        }
        for role, domains in permitted.items():
            request = next(r for r in provider.requests if r.member.specialist == role)
            assert domain_tags(request.model_dump(mode="json")) <= domains
            if role == Specialist.GEOPOLITICAL:
                assert not request.calculations
            else:
                numerical = json.dumps(request.calculations[0].model_dump(mode="json"))
                assert "input_snapshot" not in numerical and "evidence_snapshots" not in numerical
                assert excerpt.record.excerpt is not None
                assert excerpt.record.excerpt not in numerical
        assert (
            view["run"]["team"]["snapshot"]["calculations"][0]["evidence_snapshots"][0]["excerpt"][
                "record"
            ]["excerpt"]
            == excerpt.record.excerpt
        )


def test_provider_input_rejects_forged_actor_member_attempt_and_nested_payload(
    environment: tuple[Services, Clock],
) -> None:
    services, _ = environment
    council = scope(services)
    actor = services.identity.authenticate("demo-analyst")
    viewer = services.identity.authenticate("demo-viewer")
    assert actor and viewer
    from dis_os.case_contracts import CaseInput

    case = council.cases.create_case(
        actor, CaseInput(title="Provider boundary", question="Fictional case", options=("A", "B"))
    )
    plan = council.propose(
        actor,
        case.id,
        ProposalInput(expected_case_version=1, reason="Bound exact input", adaptive=adaptive()),
    )
    state, _ = council.approve(
        actor,
        case.id,
        plan.id,
        StartCouncil(
            expected_team_version=1,
            approved=True,
            idempotency_key=uuid4(),
            reason="Explicit approval",
        ),
    )
    member = next(m for m in plan.members if m.specialist == Specialist.ADVISOR)
    for who, which, attempt in [
        (viewer, member, 1),
        (actor, member.model_copy(update={"focus": "Forged focus"}), 1),
        (actor, member, 2),
    ]:
        with pytest.raises(WorkflowError) as denied:
            council.provider_input(who, state, which, attempt)
        assert denied.value.status == 403
    provider = CapturingProvider()
    runtime = CouncilRuntime(council, provider)
    member = next(m for m in plan.members if m.specialist == Specialist.RISK)
    request = council.provider_input(actor, state, member, 1)
    assert request.case
    forged = request.model_copy(
        update={
            "case": request.case.model_copy(update={"question": "Unapproved nested replacement"})
        }
    )
    with pytest.raises(WorkflowError) as rejected:
        asyncio.run(runtime.dispatch(actor, forged, state))
    assert rejected.value.status == 403 and provider.requests == []


def test_initial_risk_has_no_peers_later_round_feedback_is_only_finite_dissent_notes(
    environment: tuple[Services, Clock],
) -> None:
    base, _ = environment
    provider = CapturingProvider()
    with TestClient(
        create_app(replace(base, specialist_provider=provider)),
        base_url="http://localhost",
        client=("127.0.0.1", 50000),
    ) as c:
        case = new_case(c)
        plan = propose(c, case.id, adaptive=adaptive())
        view = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
        assert view["run"]["status"] == "completed"
        initial = next(
            r
            for r in provider.requests
            if r.member.specialist == Specialist.RISK and r.round_number == 1
        )
        later = next(
            r
            for r in provider.requests
            if r.member.specialist == Specialist.RISK and r.round_number == 2
        )
        assert not initial.peer_outputs and not initial.prior_round_feedback
        assert not later.peer_outputs and later.prior_round_feedback
        assert all(f.round_number == 1 for f in later.prior_round_feedback)
        assert all(
            not r.prior_round_feedback
            for r in provider.requests
            if r.member.specialist != Specialist.RISK
        )
        assert all(
            set(f.model_dump())
            == {"domain", "round_number", "specialist", "uncertainties", "counterarguments"}
            for f in later.prior_round_feedback
        )


def test_cancel_after_completed_round_keeps_history_but_releases_no_partial_analysis(
    environment: tuple[Services, Clock],
) -> None:
    base, _ = environment

    class SlowSecondRisk(SimulatedSpecialists):
        async def execute(
            self, request: SpecialistInput, cancellation: asyncio.Event
        ) -> ProviderReply:
            if request.round_number == 2 and request.member.specialist == Specialist.RISK:
                await asyncio.sleep(0.8)
            return await super().execute(request, cancellation)

    council = scope(base)
    with TestClient(
        create_app(
            replace(
                base,
                council=council.store,
                quantitative=council.quantitative.store,
                specialist_provider=SlowSecondRisk(),
            )
        ),
        base_url="http://localhost",
        client=("127.0.0.1", 50000),
    ) as c:
        case = new_case(c)
        plan = propose(c, case.id, adaptive=adaptive())
        started = start(c, case.id, plan)
        run_id = started["run"]["id"]
        deadline = time.monotonic() + 5
        while time.monotonic() < deadline:
            view = c.get(f"/api/cases/{case.id}/council/runs/{run_id}", headers=headers()).json()
            if view["run"]["current_round"] == 2:
                break
            time.sleep(0.01)
        assert view["run"]["current_round"] == 2
        cancelled = c.post(
            f"/api/cases/{case.id}/council/runs/{run_id}/cancel",
            headers=headers(),
            json={"expected_control_version": 1, "reason": "Cancel during second round"},
        ).json()
        assert (
            cancelled["run"]["status"] == "cancelled"
            and cancelled["execution_verification_status"] == "interrupted"
        )
        assert cancelled["run"]["round_results"][0]["verification"]["passed"]
        assert (
            cancelled["run"]["round_results"][0]["outputs"] == []
            and cancelled["run"]["round_results"][0]["advisor"] is None
        )
        assert not cancelled["disclosure_allowed"] and not cancelled["run"]["outputs"]
        risk = next(
            a
            for a in cancelled["run"]["activities"]
            if a["round_number"] == 2 and a["specialist"] == "risk_advocate"
        )
        assert risk["attempts"] == 1 and "after an attempt began" in risk["message"]
        actor = base.identity.authenticate("demo-analyst")
        assert actor
        assert council.state(actor, case.id, UUID(run_id)).record.round_results[0].outputs


def test_early_timeout_and_partial_failure_never_misstate_verification(
    environment: tuple[Services, Clock],
) -> None:
    base, _ = environment
    with TestClient(
        create_app(base), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as c:
        case = new_case(c)
        plan = propose(c, case.id, adaptive=adaptive("quick", attempt_timeout_ms=50))
        timed = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
        assert (
            timed["run"]["status"] == "timed_out"
            and timed["execution_verification_status"] == "not_started"
        )
        assert timed["run"]["verification"] is None and not timed["disclosure_allowed"]
        plan = propose(c, case.id, adaptive=adaptive("quick"), previous_run_id=timed["run"]["id"])
        members = [
            {**m, "simulation": "fail"} if m["specialist"] == "business_analyst" else m
            for m in plan["members"]
        ]
        response = c.put(
            f"/api/cases/{case.id}/council/teams/{plan['id']}",
            headers=headers(),
            json={
                "expected_version": 1,
                "members": members,
                "adaptive": plan["adaptive"],
                "limits": plan["limits"],
                "reason": "Explicit partial failure",
            },
        )
        assert response.status_code == 200, response.text
        partial = finished(c, case.id, start(c, case.id, response.json())["run"]["id"])
        assert (
            partial["run"]["status"] == "partial"
            and partial["execution_verification_status"] == "passed"
        )
        assert partial["run"]["previous_run_id"] == timed["run"]["id"]
        commitment, _ = freeze(c, case, partial)
        assert commitment["record"]["council_status"] == "partial"
        assert commitment["record"]["coverage_limitations"] == ["Round 1: business_analyst failed"]


def test_commitment_write_is_atomic_when_audit_fails(
    environment: tuple[Services, Clock], monkeypatch: pytest.MonkeyPatch
) -> None:
    base, _ = environment
    council = scope(base)
    decisions = InMemoryDecisions(council.store, base.audit)
    with TestClient(
        create_app(
            replace(
                base,
                council=council.store,
                quantitative=council.quantitative.store,
                decisions=decisions,
            )
        ),
        base_url="http://localhost",
        client=("127.0.0.1", 50000),
    ) as c:
        case = new_case(c)
        plan = propose(c, case.id, adaptive=adaptive("quick"))
        run = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
        original = base.audit.append

        def fail(event: AuditEvent) -> None:
            if event.action == "comparison_committed":
                raise RuntimeError("Injected commitment audit failure")
            original(event)

        monkeypatch.setattr(base.audit, "append", fail)
        body = {
            "expected_case_version": 1,
            "council_run_id": run["run"]["id"],
            "data": comparison_data(case.options),
            "reason": "Atomic test",
            "idempotency_key": str(uuid4()),
        }
        with pytest.raises(RuntimeError, match="Injected commitment"):
            c.post(f"/api/cases/{case.id}/comparisons", headers=headers(), json=body)
        actor = base.identity.authenticate("demo-analyst")
        assert actor
        assert (
            decisions.records(actor, case.id) == ()
            and decisions.key(actor, case.id, UUID(body["idempotency_key"])) is None
        )
        monkeypatch.setattr(base.audit, "append", original)
        response = c.post(f"/api/cases/{case.id}/comparisons", headers=headers(), json=body)
        assert response.status_code == 201, response.text
        record = ComparisonRecord.model_validate(response.json()["record"])
        bad = record.model_copy(
            update={
                "id": uuid4(),
                "lineage": record.lineage.model_copy(
                    update={"case": EvidenceReference(record_id=case.id, version=999)}
                ),
            }
        )
        event = council.cases.event(
            actor,
            "comparison_committed",
            case.id,
            bad.id,
            1,
            bad.reason,
            policy_version="business-1.4",
        )
        with pytest.raises(ValueError, match="exact snapshot lineage"):
            decisions.append(actor, bad, event, uuid4(), "forged")
        assert len(decisions.records(actor, case.id)) == 1


def test_current_eligibility_and_acl_revocation_withhold_committed_quotes_without_rewriting_history(
    environment: tuple[Services, Clock],
) -> None:
    base, clock = environment
    council = scope(base)
    decisions = InMemoryDecisions(council.store, base.audit)
    reviews = InMemoryReviews(decisions, base.audit)

    class Quoted(SimulatedSpecialists):
        async def execute(
            self, request: SpecialistInput, cancellation: asyncio.Event
        ) -> ProviderReply:
            reply = await super().execute(request, cancellation)
            if request.member.specialist == Specialist.LIBRARIAN:
                e = request.evidence[0].excerpt.record
                return ProviderReply(
                    payload={
                        **reply.payload,
                        "claims": [
                            {
                                "id": "isolated-quote",
                                "statement": e.excerpt,
                                "citations": [{"record_id": str(e.id), "version": e.version}],
                            }
                        ],
                    }
                )
            return reply

    with TestClient(
        create_app(
            replace(
                base,
                council=council.store,
                quantitative=council.quantitative.store,
                decisions=decisions,
                reviews=reviews,
                specialist_provider=Quoted(),
            )
        ),
        base_url="http://localhost",
        client=("127.0.0.1", 50000),
    ) as c:
        case = new_case(c)
        source = new_source(c, case)
        excerpt = new_excerpt(c, case, source)
        steward = base.identity.authenticate("demo-steward")
        actor = base.identity.authenticate("demo-analyst")
        assert steward and actor
        for original in (source.record, excerpt.record):
            data = original.model_dump()
            data.update(
                version=2,
                lifecycle="canonical",
                authority="authoritative",
                evidence_strength="documented",
                source={
                    "kind": "human",
                    "reference": "unit:isolated-policy",
                    "title": "Isolated eligibility test only",
                },
                consent={
                    "basis": "user_supplied",
                    "purpose": "Isolated non-demo metadata fixture",
                    "reference": "unit-permission",
                    "recorded_at": clock(),
                    "actor_id": steward.subject_id,
                },
                approval=CaseApproval(
                    case_id=case.id,
                    record_id=original.id,
                    record_version=2,
                    approved_by=steward.subject_id,
                    approved_at=clock(),
                    policy_version="business-1.1",
                ),
            )
            if original.record_type == "excerpt":
                data["source_record"] = {"record_id": source.record.id, "version": 2}
            saved = CaseMemory.model_validate(data)
            council.cases.store.save_memory(
                steward,
                saved,
                council.cases.event(
                    steward,
                    "lifecycle_changed",
                    case.id,
                    saved.id,
                    2,
                    "Isolated test adapter eligibility",
                ),
            )
        plan = propose(
            c,
            case.id,
            evidence=[{"record_id": str(excerpt.record.id), "version": 2}],
            adaptive=adaptive(
                "quick", preparation_units=2048, risk_units=4096, verification_units=4096
            ),
        )
        run = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
        assert run["disclosure_allowed"]
        comparison, _ = freeze(c, case, run)
        record_id = UUID(comparison["summary"]["id"])
        original_record = decisions.get(actor, case.id, record_id)
        assert original_record
        unchanged = original_record.model_dump_json()
        # Exercise the new workflow boundary with the same isolated eligible quote.
        # These metadata-only fixtures never change shipped demo provenance.
        from tests.test_stage4b import approved

        choice = choose(c, case, comparison)["record"]
        path = f"/api/cases/{case.id}"
        reviewed = approved(c, path, choice)
        roadmap_id = UUID(reviewed["plan"]["id"])
        saved_plan = reviews.get(actor, case.id, roadmap_id)
        assert saved_plan
        original_plan = saved_plan.model_dump_json()
        assert c.get(path + f"/review/records/{roadmap_id}", headers=headers("demo-viewer")).json()[
            "currently_approved"
        ]
        assert c.get(
            f"/api/cases/{case.id}/commitments/{record_id}", headers=headers("demo-viewer")
        ).json()["record"]
        clock.value = source.record.freshness.review_at
        withheld = c.get(
            f"/api/cases/{case.id}/commitments/{record_id}", headers=headers("demo-viewer")
        ).json()
        assert (
            withheld["historical_execution"] == "passed"
            and withheld["current_content_eligibility"] == "withheld"
        )
        assert withheld["record"] is None and withheld["comparison"] is None
        held_plan = c.get(
            path + f"/review/records/{roadmap_id}", headers=headers("demo-viewer")
        ).json()
        assert held_plan["record"] is None and held_plan["plan"] is None
        assert held_plan["historical_status"] == "approved"
        assert held_plan["current_status"] == "withheld" and not held_plan["currently_approved"]
        assert held_plan["parent"]["historical_execution"] == "passed"
        retained = reviews.get(actor, case.id, roadmap_id)
        assert retained and retained.model_dump_json() == original_plan
        current = decisions.get(actor, case.id, record_id)
        assert current and current.model_dump_json() == unchanged
        clock.value = source.record.freshness.created_at
        old = council.cases.store.memory(steward, case.id, source.record.id, 2)
        assert old
        data = old.model_dump()
        data.update(
            version=3,
            access_class="restricted",
            allowed_roles=(Role.ANALYST, Role.STEWARD, Role.AUDITOR),
            approval=old.approval.model_copy(update={"record_version": 3})
            if old.approval
            else None,
        )
        revoked = CaseMemory.model_validate(data)
        council.cases.store.save_memory(
            steward,
            revoked,
            council.cases.event(
                steward, "lifecycle_changed", case.id, revoked.id, 3, "Isolated ACL revocation"
            ),
        )
        denied = c.get(
            f"/api/cases/{case.id}/commitments/{record_id}", headers=headers("demo-viewer")
        )
        assert denied.status_code == 404 and "capacity" not in denied.text.lower()
        missing = c.get(
            f"/api/cases/{case.id}/commitments/{uuid4()}", headers=headers("demo-viewer")
        )
        assert missing.json() == denied.json()
        denied_plan = c.get(path + f"/review/records/{roadmap_id}", headers=headers("demo-viewer"))
        assert denied_plan.status_code == 404 and "pilot" not in denied_plan.text.lower()
        assert (
            c.get(f"/api/cases/{case.id}/commitments", headers=headers("demo-viewer")).json() == []
        )
        current = decisions.get(actor, case.id, record_id)
        assert current and current.model_dump_json() == unchanged
