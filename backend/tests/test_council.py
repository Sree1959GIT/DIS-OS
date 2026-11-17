import asyncio
import time
from dataclasses import replace
from datetime import timedelta
from typing import Any, cast
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.case_contracts import CaseApproval, CaseMemory
from dis_os.case_service import CaseService, WorkflowError
from dis_os.council_contracts import (
    ProposalInput,
    Specialist,
    SpecialistInput,
    SpecialistOutput,
    StartCouncil,
    Tool,
)
from dis_os.council_provider import SimulatedSpecialists
from dis_os.council_service import CouncilService
from dis_os.council_store import TERMINAL, InMemoryCouncil
from dis_os.council_verifier import report, verify_output
from dis_os.quant_service import QuantitativeService
from dis_os.quant_store import InMemoryQuantitative
from tests.test_case_workflows import Clock, canonical, headers, new_case, new_excerpt, new_source
from tests.test_case_workflows import browser_api as browser_api
from tests.test_case_workflows import environment as environment
from tests.test_quant_workflows import calculate_input, create_input


def propose(c: TestClient, case_id: UUID, **data: Any) -> dict[str, Any]:
    response = c.post(
        f"/api/cases/{case_id}/council/teams",
        headers=headers(),
        json={"expected_case_version": 1, "reason": "Review fictional scenario", **data},
    )
    assert response.status_code == 201, response.text
    return cast(dict[str, Any], response.json())


def edit(
    c: TestClient, case_id: UUID, plan: dict[str, Any], role: str, mode: str
) -> dict[str, Any]:
    members = [{**m, "simulation": mode} if m["specialist"] == role else m for m in plan["members"]]
    response = c.put(
        f"/api/cases/{case_id}/council/teams/{plan['id']}",
        headers=headers(),
        json={
            "expected_version": plan["version"],
            "members": members,
            "limits": plan["limits"],
            "reason": "Explicit failure simulation",
        },
    )
    assert response.status_code == 200, response.text
    return cast(dict[str, Any], response.json())


def start(c: TestClient, case_id: UUID, plan: dict[str, Any], **data: Any) -> dict[str, Any]:
    response = c.post(
        f"/api/cases/{case_id}/council/teams/{plan['id']}/runs",
        headers=headers(),
        json={
            "expected_team_version": plan["version"],
            "approved": True,
            "idempotency_key": str(uuid4()),
            "reason": "Approve simulated review",
            **data,
        },
    )
    assert response.status_code == 202, response.text
    return cast(dict[str, Any], response.json())


def finished(c: TestClient, case_id: UUID, run_id: str) -> dict[str, Any]:
    deadline = time.monotonic() + 5
    while time.monotonic() < deadline:
        response = c.get(f"/api/cases/{case_id}/council/runs/{run_id}", headers=headers())
        assert response.status_code == 200, response.text
        view = cast(dict[str, Any], response.json())
        if view["run"]["status"] in TERMINAL:
            return view
        time.sleep(0.02)
    pytest.fail("Bounded local simulator did not finish")


def test_complete_snapshots_calculations_history_and_idempotency(browser_api: TestClient) -> None:
    c = browser_api
    case = new_case(c)
    source = canonical(c, case, new_source(c, case))
    excerpt = new_excerpt(c, case, source)
    calc = calculate_input(c, str(case.id), create_input(c, str(case.id)))
    plan = propose(
        c,
        case.id,
        evidence=[{"record_id": str(excerpt.record.id), "version": 1}],
        calculations=[{"record_id": str(calc.id), "version": 1}],
    )
    key = str(uuid4())
    run = start(c, case.id, plan, idempotency_key=key)
    assert start(c, case.id, plan, idempotency_key=key)["run"]["id"] == run["run"]["id"]
    canonical(c, case, excerpt)
    update = {
        "title": case.title,
        "question": "Revised fictional question",
        "options": ["A", "B"],
        "constraints": ["Updated constraint"],
        "access_class": "internal",
        "expected_version": 1,
        "reason": "Case changed while run was active",
    }
    assert c.put(f"/api/cases/{case.id}", headers=headers(), json=update).status_code == 200
    view = finished(c, case.id, run["run"]["id"])
    r = view["run"]
    assert r["status"] == "completed", r
    assert r["advisor"] and r["verification"]["passed"] and r["simulated"]
    assert r["team"]["snapshot"]["evidence"][0]["excerpt"]["record"]["version"] == 1
    assert r["team"]["snapshot"]["calculations"][0]["id"] == str(calc.id)
    assert r["team"]["snapshot"]["case"]["version"] == 1
    assert r["team"]["snapshot"]["case"]["question"] == case.question
    assert r["token_units"] <= plan["limits"]["token_units"] and r["external_cost_microusd"] == 0
    assert sum(a["token_units"] for a in r["activities"]) == r["token_units"]
    assert sum(a["cost_microusd"] for a in r["activities"]) == r["simulated_cost_microusd"]
    quant = next(o for o in r["outputs"] if o["specialist"] == "quantitative_analyst")
    assert quant["calculations"][0]["value"] == calc.output.metrics[0].value
    assert all(not o["claims"] for o in r["outputs"])
    events = c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward")).json()
    for event in r["events"]:
        bound = next(a for a in events if a["id"] == event["audit_event_id"])
        assert bound["case_id"] == str(case.id) and bound["policy_version"] == "business-1.3"
    amendment = propose(c, case.id, previous_run_id=r["id"], expected_case_version=2)
    again = finished(c, case.id, start(c, case.id, amendment)["run"]["id"])
    assert again["run"]["previous_run_id"] == r["id"]
    assert (
        c.get(f"/api/cases/{case.id}/council/runs/{r['id']}", headers=headers()).json()["run"] == r
    )


@pytest.mark.parametrize(
    "mode,code",
    [
        ("unsupported_claim", "unsupported_claim"),
        ("forged_citation", "forged_citation"),
        ("synthetic_claim", "ineligible_evidence"),
        ("unlabeled_assumption", "unlabeled_assumption"),
        ("unlineaged_number", "unlineaged_number"),
        ("prompt_injection", "invalid_contract"),
        ("advisor_reintroduction", "advisor_reintroduction"),
    ],
)
def test_server_verifier_blocks_provider_bypasses(
    browser_api: TestClient, mode: str, code: str
) -> None:
    c = browser_api
    case = new_case(c)
    source = canonical(c, case, new_source(c, case))
    excerpt = canonical(c, case, new_excerpt(c, case, source))
    plan = propose(c, case.id, evidence=[{"record_id": str(excerpt.record.id), "version": 4}])
    plan = edit(
        c,
        case.id,
        plan,
        "advisor" if mode == "advisor_reintroduction" else "evidence_librarian",
        mode,
    )
    r = finished(c, case.id, start(c, case.id, plan)["run"]["id"])["run"]
    assert r["status"] == "blocked" and r["advisor"] is None and r["outputs"] == []
    assert code in [i["code"] for i in r["verification"]["issues"]]


@pytest.mark.parametrize(
    "mode,status",
    [
        ("fail", "failed"),
        ("timeout", "timed_out"),
        ("budget_exhausted", "budget_exhausted"),
        ("transient_once", "completed"),
    ],
)
def test_optional_failure_timeout_retry_partial(
    browser_api: TestClient, mode: str, status: str
) -> None:
    c = browser_api
    case = new_case(c)
    plan = edit(c, case.id, propose(c, case.id), "business_analyst", mode)
    r = finished(c, case.id, start(c, case.id, plan)["run"]["id"])["run"]
    assert r["status"] == ("completed" if mode == "transient_once" else "partial"), r
    a = next(a for a in r["activities"] if a["specialist"] == "business_analyst")
    assert a["status"] == status and a["attempts"] == (2 if mode == "transient_once" else 1)
    assert r["advisor"] is not None
    assert a["token_units"] == plan["members"][0]["limits"]["token_units"] * a["attempts"]


def test_team_validation_versions_roles_scope_and_denials(browser_api: TestClient) -> None:
    c = browser_api
    case = new_case(c)
    other = new_case(c)
    p = propose(c, case.id)
    base = f"/api/cases/{case.id}/council"
    update = {
        "expected_version": 1,
        "members": p["members"],
        "limits": p["limits"],
        "reason": "Edit review",
    }
    for members in (
        [m for m in p["members"] if m["specialist"] != "risk_advocate"],
        p["members"][:-1] + [p["members"][0]],
    ):
        assert (
            c.put(
                f"{base}/teams/{p['id']}", headers=headers(), json={**update, "members": members}
            ).status_code
            == 422
        )
    revised = c.put(f"{base}/teams/{p['id']}", headers=headers(), json=update)
    assert revised.status_code == 200
    assert c.put(f"{base}/teams/{p['id']}", headers=headers(), json=update).status_code == 409
    assert c.get(f"{base}/teams/{p['id']}?version=1", headers=headers()).json() == p
    r = start(c, case.id, revised.json())["run"]
    for token in ("foreign-analyst", "elsewhere-analyst"):
        for suffix in (
            "/registry",
            "/teams",
            f"/teams/{p['id']}",
            "/runs",
            f"/runs/{r['id']}",
            f"/runs/{r['id']}/events",
        ):
            response = c.get(base + suffix, headers=headers(token))
            assert response.status_code == 404
            assert p["id"] not in response.text
    assert (
        c.get(f"/api/cases/{other.id}/council/runs/{r['id']}", headers=headers()).status_code == 404
    )
    for token in ("demo-viewer", "demo-auditor"):
        assert c.get(f"{base}/runs/{r['id']}", headers=headers(token)).status_code == 200
        assert (
            c.post(
                base + "/teams",
                headers=headers(token),
                json={"expected_case_version": 1, "reason": "Denied write"},
            ).status_code
            == 403
        )
        assert (
            c.put(f"{base}/teams/{p['id']}", headers=headers(token), json=update).status_code == 403
        )
        assert (
            c.post(
                f"{base}/runs/{r['id']}/cancel",
                headers=headers(token),
                json={"expected_control_version": 1, "reason": "Denied control"},
            ).status_code
            == 403
        )
    events = c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward")).json()
    assert any(e["action"] == "access_denied" and e["outcome"] == "denied" for e in events)


def test_cancel_stops_late_acceptance_and_new_key_requires_amendment(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    plan = edit(c, case.id, propose(c, case.id), "risk_advocate", "slow")
    r = start(c, case.id, plan)["run"]
    base = f"/api/cases/{case.id}/council"
    cancel = {"expected_control_version": 1, "reason": "Founder stopped fictional run"}
    assert (
        c.post(
            f"{base}/runs/{r['id']}/cancel",
            headers=headers(),
            json=cancel | {"expected_control_version": 9},
        ).status_code
        == 409
    )
    stopped = c.post(f"{base}/runs/{r['id']}/cancel", headers=headers(), json=cancel).json()["run"]
    time.sleep(1)
    assert c.get(f"{base}/runs/{r['id']}", headers=headers()).json()["run"] == stopped
    assert stopped["status"] == "cancelled" and stopped["advisor"] is None
    assert (
        c.post(
            f"{base}/teams/{plan['id']}/runs",
            headers=headers(),
            json={
                "approved": True,
                "expected_team_version": 2,
                "idempotency_key": str(uuid4()),
                "reason": "No implicit rerun",
            },
        ).status_code
        == 409
    )


class RecordingProvider(SimulatedSpecialists):
    def __init__(self) -> None:
        self.inputs: list[SpecialistInput] = []
        self.active = 0
        self.peak = 0

    async def execute(self, request: SpecialistInput, cancellation: asyncio.Event) -> Any:
        self.inputs.append(request)
        self.active += 1
        self.peak = max(self.peak, self.active)
        try:
            return await super().execute(request, cancellation)
        finally:
            self.active -= 1


def test_risk_precedes_peers_and_tool_capabilities(environment: tuple[Services, Clock]) -> None:
    provider = RecordingProvider()
    services = replace(environment[0], specialist_provider=provider)
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as c:
        case = new_case(c)
        p = propose(c, case.id)
        assert (
            finished(c, case.id, start(c, case.id, p)["run"]["id"])["run"]["status"] == "completed"
        )
    assert (
        provider.inputs[0].member.specialist == Specialist.RISK
        and not provider.inputs[0].peer_outputs
    )
    assert provider.peak <= 2
    assert all(
        not i.peer_outputs
        for i in provider.inputs
        if i.member.specialist not in (Specialist.ADVISOR, Specialist.VERIFIER)
    )
    advisor = next(i for i in provider.inputs if i.member.specialist == Specialist.ADVISOR)
    assert advisor.case is None and not advisor.evidence and not advisor.calculations


def test_exact_eligible_quotes_and_current_policy_withholding(
    environment: tuple[Services, Clock],
) -> None:
    services, clock = environment
    assert services.cases is not None
    actor = services.identity.authenticate("demo-steward")
    viewer = services.identity.authenticate("demo-viewer")
    assert actor and viewer
    cases = CaseService(services.cases, services.audit, clock)
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as c:
        case = new_case(c)
        source = new_source(c, case)
        excerpt = new_excerpt(c, case, source)
    for record in (source.record, excerpt.record):
        payload = record.model_dump()
        payload.update(
            version=2,
            lifecycle="canonical",
            authority="authoritative",
            evidence_strength="documented",
            source={
                "kind": "human",
                "reference": "local:isolated-unit-approved",
                "title": "Unit only",
            },
            consent={
                "basis": "user_supplied",
                "purpose": "Isolated unit fixture",
                "reference": "unit-consent",
                "recorded_at": clock(),
                "actor_id": actor.subject_id,
            },
            approval=CaseApproval(
                case_id=case.id,
                record_id=record.id,
                record_version=2,
                approved_by=actor.subject_id,
                approved_at=clock(),
                policy_version="business-1.1",
            ),
        )
        if record.record_type == "excerpt":
            payload["source_record"] = {"record_id": source.record.id, "version": 2}
        saved = CaseMemory.model_validate(payload)
        services.cases.save_memory(
            actor,
            saved,
            cases.event(
                actor, "lifecycle_changed", case.id, saved.id, 2, "Isolated genuine fixture"
            ),
        )
    quant = QuantitativeService(cases, InMemoryQuantitative(services.cases, services.audit))
    store = InMemoryCouncil(services.cases, quant.store, services.audit)
    council = CouncilService(cases, quant, store)
    plan = council.propose(
        actor,
        case.id,
        ProposalInput(
            expected_case_version=1,
            evidence=({"record_id": excerpt.record.id, "version": 2},),
            reason="Unit fixture snapshot",
        ),
    )
    raw = {
        "specialist": "evidence_librarian",
        "claims": [
            {
                "id": "quote",
                "statement": excerpt.record.excerpt,
                "citations": [{"record_id": str(excerpt.record.id), "version": 2}],
            }
        ],
    }
    output, issues = verify_output(cases, actor, plan.snapshot, Specialist.LIBRARIAN, raw)
    assert output is not None and not issues
    wrong_domain = {**raw, "specialist": "business_analyst"}
    _, denied_domain = verify_output(cases, actor, plan.snapshot, Specialist.BUSINESS, wrong_domain)
    assert any(
        i.message == "This role cannot certify evidence-domain content" for i in denied_domain
    )
    state, _ = council.approve(
        actor,
        case.id,
        plan.id,
        StartCouncil(
            expected_team_version=1,
            approved=True,
            idempotency_key=uuid4(),
            reason="Unit explicit approval",
        ),
    )
    assert council.tool(actor, state, plan.members[0], Tool.EVIDENCE)[0].excerpt.record.version == 2
    with pytest.raises(WorkflowError) as denied:
        council.tool(
            actor,
            state,
            next(m for m in plan.members if m.specialist == Specialist.ADVISOR),
            Tool.CASE,
        )
    assert denied.value.status == 403
    # A release fixture must represent completed mandatory verification, not merely
    # a terminal status. Keep the original eligibility/retention assertions below.
    council.change(
        actor,
        state,
        "Unit verified terminal",
        status="completed",
        outputs=(output,),
        advisor=SpecialistOutput(specialist=Specialist.ADVISOR, claims=output.claims),
        activities=tuple(
            a.model_copy(update={"status": "completed", "attempts": 1})
            for a in state.record.activities
        ),
        verification=report(cases, ()),
        verification_status="passed",
    )
    assert council.view(viewer, case.id, state.record.id).disclosure_allowed
    clock.value = source.record.freshness.review_at
    assert (
        verify_output(cases, actor, plan.snapshot, Specialist.LIBRARIAN, raw)[1][0].code
        == "ineligible_evidence"
    )
    view = council.view(viewer, case.id, state.record.id)
    assert not view.disclosure_allowed and not view.run.outputs and view.run.advisor is None
    assert view.current_verification is not None and not view.current_verification.passed
    assert view.execution_verification_status == "passed" and view.current_eligibility == "withheld"
    assert view.run.verification is not None and view.run.verification.passed
    assert state.record.outputs == (output,)  # History retained, disclosure is recomputed.
    clock.value -= timedelta(microseconds=1)
    assert verify_output(cases, actor, plan.snapshot, Specialist.LIBRARIAN, raw)[0] is not None
    # Simulate an authorized adapter-level ACL revocation with a new record version.
    # No HTTP permission-edit workflow is introduced and earlier versions remain.
    original = state.record.model_dump_json()
    revoked = saved.model_copy(
        update={
            "version": 3,
            "access_class": "restricted",
            "allowed_roles": tuple(r for r in saved.allowed_roles if r != viewer.role),
            "approval": saved.approval.model_copy(update={"record_version": 3})
            if saved.approval
            else None,
        }
    )
    services.cases.save_memory(
        actor,
        revoked,
        cases.event(
            actor, "lifecycle_changed", case.id, revoked.id, 3, "Isolated permission revocation"
        ),
    )
    with pytest.raises(WorkflowError) as hidden:
        council.view(viewer, case.id, state.record.id)
    assert hidden.value.status == 404 and "Unit-only" not in hidden.value.detail
    assert state.record.model_dump_json() == original


@pytest.mark.parametrize(
    "budget,duration,expected", [(256, 10000, "budget_exhausted"), (32768, 100, "timed_out")]
)
def test_total_budget_and_deadline(
    browser_api: TestClient, budget: int, duration: int, expected: str
) -> None:
    c = browser_api
    case = new_case(c)
    p = propose(c, case.id)
    response = c.put(
        f"/api/cases/{case.id}/council/teams/{p['id']}",
        headers=headers(),
        json={
            "expected_version": 1,
            "members": p["members"],
            "limits": {**p["limits"], "token_units": budget, "duration_ms": duration},
            "reason": "Explicit bounded run",
        },
    )
    assert response.status_code == 200
    r = finished(c, case.id, start(c, case.id, response.json())["run"]["id"])["run"]
    assert r["status"] == expected and r["advisor"] is None
    assert r["token_units"] <= budget


def test_snapshot_access_restricted_evidence_and_conflicting_idempotency(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    source = new_source(c, case, restricted=True)
    excerpt = new_excerpt(c, case, source)
    p = propose(c, case.id, evidence=[{"record_id": str(excerpt.record.id), "version": 1}])
    key = str(uuid4())
    r = start(c, case.id, p, idempotency_key=key)["run"]
    base = f"/api/cases/{case.id}/council"
    for suffix in (f"/teams/{p['id']}", f"/runs/{r['id']}", f"/runs/{r['id']}/events"):
        response = c.get(base + suffix, headers=headers("demo-viewer"))
        assert excerpt.record.excerpt is not None
        assert response.status_code == 404 and excerpt.record.excerpt not in response.text
    assert c.get(base + "/runs", headers=headers("demo-viewer")).json() == []
    assert (
        c.post(
            f"{base}/teams/{p['id']}/runs",
            headers=headers(),
            json={
                "expected_team_version": 1,
                "approved": True,
                "idempotency_key": key,
                "reason": "Changed reason",
            },
        ).status_code
        == 409
    )
    for supplied in ({"role": "steward"}, {"tenant_id": str(uuid4())}):
        assert (
            c.post(
                base + "/teams",
                headers=headers(),
                json={"expected_case_version": 1, "reason": "No identity override", **supplied},
            ).status_code
            == 422
        )


def test_unapproved_capability_escalation_and_global_capacity(browser_api: TestClient) -> None:
    c = browser_api
    cases = [new_case(c) for _ in range(3)]
    plans = [edit(c, case.id, propose(c, case.id), "risk_advocate", "slow") for case in cases]
    first = plans[0]
    base = f"/api/cases/{cases[0].id}/council"
    approval = {
        "approved": True,
        "expected_team_version": 2,
        "idempotency_key": str(uuid4()),
        "reason": "Explicit bounded test",
    }
    assert (
        c.post(
            f"{base}/teams/{first['id']}/runs",
            headers=headers(),
            json=approval | {"approved": False},
        ).status_code
        == 422
    )
    escalated = [{**m, "limits": {**m["limits"], "timeout_ms": 2000}} for m in first["members"]]
    assert (
        c.put(
            f"{base}/teams/{first['id']}",
            headers=headers(),
            json={
                "expected_version": 2,
                "members": escalated,
                "limits": first["limits"],
                "reason": "Attempt capability escalation",
            },
        ).status_code
        == 422
    )
    r1 = start(c, cases[0].id, plans[0])["run"]
    r2 = start(c, cases[1].id, plans[1])["run"]
    assert (
        c.post(
            f"/api/cases/{cases[2].id}/council/teams/{plans[2]['id']}/runs",
            headers=headers(),
            json=approval,
        ).status_code
        == 409
    )
    for case, run in zip(cases, (r1, r2), strict=False):
        assert (
            c.post(
                f"/api/cases/{case.id}/council/runs/{run['id']}/cancel",
                headers=headers(),
                json={"expected_control_version": 1, "reason": "End capacity fixture"},
            ).status_code
            == 200
        )


class LateProvider(SimulatedSpecialists):
    async def execute(self, request: SpecialistInput, cancellation: asyncio.Event) -> Any:
        # Deliberately ignores cancellation signal; executor must discard this response.
        await asyncio.sleep(0.2)
        return await super().execute(request, asyncio.Event())


def test_late_response_cannot_contaminate_cancelled_run_or_another_case(
    environment: tuple[Services, Clock],
) -> None:
    services = replace(environment[0], specialist_provider=LateProvider())
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as c:
        one = new_case(c)
        two = new_case(c)
        p = propose(c, one.id)
        r = start(c, one.id, p)["run"]
        stopped = c.post(
            f"/api/cases/{one.id}/council/runs/{r['id']}/cancel",
            headers=headers(),
            json={"expected_control_version": 1, "reason": "Discard late response"},
        ).json()["run"]
        next_run = start(c, two.id, propose(c, two.id))["run"]
        assert finished(c, two.id, next_run["id"])["run"]["status"] == "completed"
        assert (
            c.get(f"/api/cases/{one.id}/council/runs/{r['id']}", headers=headers()).json()["run"]
            == stopped
        )
        assert (
            c.get(f"/api/cases/{two.id}/council/runs/{r['id']}", headers=headers()).status_code
            == 404
        )


def test_council_adapter_audit_binding_and_terminal_immutability(
    environment: tuple[Services, Clock],
) -> None:
    services, clock = environment
    assert services.cases is not None
    actor = services.identity.authenticate("demo-steward")
    assert actor
    cases = CaseService(services.cases, services.audit, clock)
    from dis_os.case_contracts import CaseInput

    case = cases.create_case(
        actor, CaseInput(title="Audit unit", question="Is a forged event rejected?")
    )
    quant = QuantitativeService(cases, InMemoryQuantitative(services.cases, services.audit))
    store = InMemoryCouncil(services.cases, quant.store, services.audit)
    council = CouncilService(cases, quant, store)
    p = council.propose(
        actor, case.id, ProposalInput(expected_case_version=1, reason="Explicit unit proposal")
    )
    before = services.audit.read(actor)
    forged = p.model_copy(update={"version": 2, "reason": "Forged binding"})
    event = cases.event(
        actor, "memory_updated", case.id, p.id, 2, "Forged binding", policy_version="business-1.3"
    )
    with pytest.raises(ValueError, match="action"):
        store.save_plan(actor, forged.model_copy(update={"audit_event_id": event.id}), event)
    assert services.audit.read(actor) == before and store.plan(actor, case.id, p.id) == p
    state, _ = council.approve(
        actor,
        case.id,
        p.id,
        StartCouncil(
            expected_team_version=1,
            approved=True,
            idempotency_key=uuid4(),
            reason="Explicit unit approval",
        ),
    )
    council.change(
        actor, state, "Complete fixture", status="completed", action="council_run_finished"
    )
    terminal = state.record
    before = services.audit.read(actor)
    event = cases.event(
        actor,
        "council_run_finished",
        case.id,
        terminal.id,
        terminal.version + 1,
        "Overwrite terminal",
        policy_version="business-1.3",
    )
    with pytest.raises(ValueError, match="immutable"):
        store.update(actor, terminal.model_copy(update={"version": terminal.version + 1}), event)
    assert services.audit.read(actor) == before and state.record == terminal
