"""Independent Stage 4A workflow, work-bound and scope regressions."""

from datetime import timedelta
from typing import Any, cast
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.council_contracts import Specialist
from tests.conftest import NOW
from tests.test_case_workflows import browser_api as browser_api
from tests.test_case_workflows import environment as environment
from tests.test_case_workflows import headers, new_case
from tests.test_council import finished, propose, start


def adaptive(depth: str = "standard", **changes: Any) -> dict[str, Any]:
    return {
        "depth": depth,
        "rounds": {"quick": 1, "standard": 2, "deep": 3}[depth],
        "limits": {"duration_ms": 15000 if depth == "deep" else 10000},
        **changes,
    }


def assessment(option: str) -> dict[str, Any]:
    return {
        "option": option,
        "feasibility": "unknown",
        "feasibility_reason": "Need capacity evidence",
        "resources": "Unknown staff availability",
        "dependencies": "Capacity review",
        "qualitative_risks": "User judgment: capacity may be insufficient",
        "quantitative_limitations": "No justified probability supplied",
        "mitigation": "Obtain a capacity estimate",
        "mitigation_cost": {
            "status": "not_estimable",
            "explanation": "Supplier estimate is missing",
        },
        "residual_risks": "Review may not remove the capacity risk",
        "missing_information": "Owner must gather capacity and cost evidence",
    }


def comparison_data(options: tuple[str, ...] | list[str]) -> dict[str, Any]:
    return {
        "objective": "Fictional review",
        "options": [assessment(o) for o in options],
        "recommended_option": options[0],
        "recommendation_reason": "Explicit user preference, not an engine winner",
        "dissent": "Preferred option may fail the capacity constraint",
        "uncertainty": "No measured confidence",
        "leading_indicators": ["Capacity review available"],
        "review_at": (NOW + timedelta(days=7)).isoformat(),
        "change_triggers": ["Changed costs or options"],
        "assumptions": [{"name": "Capacity", "value": "Unknown", "unit": "qualitative"}],
        "acknowledged_illustrative": True,
    }


def prepared(c: TestClient, depth: str = "standard") -> tuple[Any, dict[str, Any]]:
    case = new_case(c)
    plan = propose(c, case.id, adaptive=adaptive(depth))
    return case, finished(c, case.id, start(c, case.id, plan)["run"]["id"])


def freeze(
    c: TestClient, case: Any, run: dict[str, Any], **changes: Any
) -> tuple[dict[str, Any], dict[str, Any]]:
    body = {
        "expected_case_version": case.version,
        "council_run_id": run["run"]["id"],
        "data": comparison_data(case.options),
        "reason": "Freeze exact fictional comparison",
        "idempotency_key": str(uuid4()),
        **changes,
    }
    response = c.post(f"/api/cases/{case.id}/comparisons", headers=headers(), json=body)
    assert response.status_code == 201, response.text
    return cast(dict[str, Any], response.json()), body


def choose(c: TestClient, case: Any, comparison: dict[str, Any], **changes: Any) -> dict[str, Any]:
    response = c.post(
        f"/api/cases/{case.id}/comparisons/{comparison['summary']['id']}/selections",
        headers=headers(),
        json={
            "expected_case_version": case.version,
            "expected_comparison_version": 1,
            "option": case.options[1],
            "reason": "I intentionally choose a different option",
            "idempotency_key": str(uuid4()),
            **changes,
        },
    )
    assert response.status_code == 201, response.text
    return cast(dict[str, Any], response.json())


def forecast_data(option: str, **changes: Any) -> dict[str, Any]:
    return {
        "option": option,
        "status": "not_estimable",
        "metric": "Net workshop units",
        "population": "Fictional workshop",
        "direction": "increase",
        "context": {"unit": "count", "horizon_months": 1},
        "target_start": (NOW + timedelta(days=1)).isoformat(),
        "method": "not_estimable",
        "method_version": "manual-spec-1",
        "assumptions": [{"name": "Capacity", "value": "Unknown", "unit": "qualitative"}],
        "uncertainty": "No interval justified",
        "invalidation_conditions": "Changed workshop scope",
        "review_at": (NOW + timedelta(days=6)).isoformat(),
        "change_triggers": "Capacity data arrives",
        "not_estimable_reason": "Missing capacity baseline",
        "evidence_plan": "Collect reviewed capacity values",
        "evidence_plan_owner": "Fictional owner",
        "acknowledged_illustrative": True,
        **changes,
    }


@pytest.mark.parametrize("depth,rounds", [("quick", 1), ("standard", 2), ("deep", 3)])
def test_depth_executes_exact_approved_rounds_without_budget_multiplication(
    browser_api: TestClient, depth: str, rounds: int
) -> None:
    c = browser_api
    case, view = prepared(c, depth)
    run = view["run"]
    assert run["status"] == "completed", view
    assert run["team"]["adaptive"]["rounds"] == rounds
    assert len(run["round_results"]) == rounds
    schedule = run["team"]["schedule"]
    assert schedule["provider_cost_estimate_microusd"] is None
    assert schedule["provider_time_estimate_ms"] is None
    assert schedule["maximum_simulated_units"] <= 32768
    assert (
        schedule["maximum_simulated_units"]
        == {"quick": 7424, "standard": 19456, "deep": 29184}[depth]
    )
    assert schedule["maximum_attempts"] == {"quick": 4, "standard": 14, "deep": 21}[depth]
    assert (
        schedule["scheduled_timeout_ms"] == {"quick": 4000, "standard": 10000, "deep": 15000}[depth]
    )
    assert run["token_units"] == schedule["maximum_simulated_units"]
    assert run["token_units"] <= run["team"]["limits"]["token_units"]
    assert run["external_cost_microusd"] == 0
    for n in range(1, rounds + 1):
        events = [e for e in run["events"] if e["round_number"] == n and e["specialist"]]
        assert events[0]["specialist"] == Specialist.RISK
        risk_done = next(
            i
            for i, e in enumerate(events)
            if e["specialist"] == Specialist.RISK and e["status"] == "completed"
        )
        assert not any(e["specialist"] != Specialist.RISK for e in events[:risk_done])
        assert run["round_results"][n - 1]["verification"]["passed"]


def test_commitments_preserve_recommendation_allow_other_choice_and_append_forecasts(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case, run = prepared(c)
    comparison, body = freeze(c, case, run)
    record = comparison["record"]
    assert record["data"]["options"] == [
        {
            **a,
            "label": "structured_user_assessment_not_verified_fact",
            "quantitative_risks": [],
            "mitigation_cost": {
                **a["mitigation_cost"],
                "value": None,
                "context": None,
                "label": "explicit_user_assumption",
            },
        }
        for a in body["data"]["options"]
    ]
    selection = choose(c, case, comparison)
    assert selection["record"]["option"] == case.options[1]
    assert selection["record"]["differed_from_recommendation"]
    assert selection["comparison"]["data"]["recommended_option"] == case.options[0]
    base = f"/api/cases/{case.id}"
    data = {
        "expected_case_version": 1,
        "expected_selection_version": 1,
        "data": forecast_data(case.options[1]),
        "reason": "Cannot estimate without evidence",
        "idempotency_key": str(uuid4()),
    }
    path = f"{base}/selections/{selection['summary']['id']}/forecasts"
    first = c.post(path, headers=headers(), json=data)
    assert first.status_code == 201, first.text
    frozen = first.json()["record"]
    assert frozen["data"]["point"] is None and frozen["data"]["status"] == "not_estimable"
    assert frozen["lineage"] == record["lineage"]
    assert frozen["assembled_by"] == "documentation_steward_deterministic_v1"
    assert frozen["authority"] == "unverified" and not frozen["factual_support_eligible"]
    assert c.post(path, headers=headers(), json=data).json()["record"] == frozen
    updated = {
        **data,
        "idempotency_key": str(uuid4()),
        "data": forecast_data(
            case.options[1],
            status="estimable",
            method="explicit_user_estimate",
            point="12",
            baseline="10",
            baseline_as_of=NOW.isoformat(),
            not_estimable_reason=None,
            evidence_plan=None,
            evidence_plan_owner=None,
        ),
    }
    second = c.post(path, headers=headers(), json=updated)
    assert second.status_code == 201, second.text
    assert second.json()["summary"]["id"] != frozen["id"]
    changed = c.put(
        base,
        headers=headers(),
        json={
            "title": case.title,
            "question": "A revised question",
            "options": ["Different A", "Different B"],
            "constraints": list(case.constraints),
            "expected_version": 1,
            "reason": "Revise the case",
        },
    )
    assert changed.status_code == 200, changed.text
    historical = c.get(f"{base}/commitments/{frozen['id']}", headers=headers()).json()
    assert historical["record"] == frozen
    assert historical["comparison"]["snapshot"]["case"]["options"] == list(case.options)
    assert (
        c.post(
            path,
            headers=headers(),
            json={**data, "expected_case_version": 2, "idempotency_key": str(uuid4())},
        ).status_code
        == 409
    )
    assert (
        c.put(
            f"{base}/commitments/{frozen['id']}", headers=headers(), json={"data": {"point": "99"}}
        ).status_code
        == 405
    )


def test_infeasible_schedule_and_optional_applicability_fail_before_writes(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    path = f"/api/cases/{case.id}/council/teams"
    for config in [
        adaptive("quick", rounds=2),
        adaptive("deep", limits={"token_units": 256}),
        adaptive("deep", limits={"duration_ms": 100}),
    ]:
        response = c.post(
            path,
            headers=headers(),
            json={"expected_case_version": 1, "reason": "Try invalid schedule", "adaptive": config},
        )
        assert response.status_code == 422, response.text
    assert c.get(path, headers=headers()).json() == []
    plan = propose(c, case.id, adaptive=adaptive("quick"))
    extra = {**plan["members"][1], "specialist": "domain_sme"}
    response = c.put(
        f"{path}/{plan['id']}",
        headers=headers(),
        json={
            "expected_version": 1,
            "members": plan["members"] + [extra],
            "limits": plan["limits"],
            "adaptive": plan["adaptive"],
            "reason": "Try role without applicability",
        },
    )
    assert response.status_code == 422, response.text
    assert c.get(f"{path}/{plan['id']}", headers=headers()).json()["version"] == 1


def test_team_changes_invalidate_old_approval_and_record_explicit_schedule(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    plan = propose(
        c,
        case.id,
        adaptive=adaptive(
            "quick",
            characteristics={
                "domain_sme": "requested",
                "adversarial": "requested",
                "geopolitical": "requested",
            },
        ),
    )
    assert {"domain_sme", "adversarial_reviewer", "geopolitical_analyst"} <= {
        m["specialist"] for m in plan["members"]
    }
    path = f"/api/cases/{case.id}/council/teams/{plan['id']}"
    revised = c.put(
        path,
        headers=headers(),
        json={
            "expected_version": 1,
            "members": plan["members"],
            "limits": plan["limits"],
            "adaptive": {
                **plan["adaptive"],
                "characteristics": {
                    **plan["adaptive"]["characteristics"],
                    "impact": "high",
                    "impact_reason": "Explicit business impact",
                },
            },
            "reason": "Correct routing assumption",
        },
    )
    assert revised.status_code == 200, revised.text
    rejected = c.post(
        f"{path}/runs",
        headers=headers(),
        json={
            "expected_team_version": 1,
            "approved": True,
            "idempotency_key": str(uuid4()),
            "reason": "Stale exact approval",
        },
    )
    assert rejected.status_code == 409
    run = finished(c, case.id, start(c, case.id, revised.json())["run"]["id"])
    assert run["run"]["status"] == "completed", run
    assert "high" in " ".join(run["run"]["team"]["schedule"]["routing_explanation"])


@pytest.mark.parametrize("role", ["viewer", "auditor", "analyst", "steward"])
def test_scoped_history_direct_ids_and_role_mutations(browser_api: TestClient, role: str) -> None:
    c = browser_api
    case, run = prepared(c, "quick")
    comparison, body = freeze(c, case, run)
    other = new_case(c)
    resource = comparison["summary"]["id"]
    base = f"/api/cases/{case.id}"
    assert (
        c.get(f"{base}/commitments/{resource}", headers=headers(f"demo-{role}")).status_code == 200
    )
    assert (
        c.get(
            f"/api/cases/{other.id}/commitments/{resource}", headers=headers(f"demo-{role}")
        ).status_code
        == 404
    )
    for scope in ["foreign", "elsewhere"]:
        assert (
            c.get(f"{base}/commitments/{resource}", headers=headers(f"{scope}-{role}")).status_code
            == 404
        )
        assert c.get(f"{base}/commitments", headers=headers(f"{scope}-{role}")).status_code == 404
    if role in ("viewer", "auditor"):
        assert (
            c.post(f"{base}/comparisons", headers=headers(f"demo-{role}"), json=body).status_code
            == 403
        )
        assert (
            c.post(
                f"{base}/comparisons/{resource}/selections",
                headers=headers(f"demo-{role}"),
                json={
                    "expected_case_version": 1,
                    "expected_comparison_version": 1,
                    "option": case.options[0],
                    "reason": "Attempt write",
                    "idempotency_key": str(uuid4()),
                },
            ).status_code
            == 403
        )


def test_missing_comparison_and_forecast_inputs_reject_without_success_events(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case, run = prepared(c, "quick")
    comparison, body = freeze(c, case, run)
    for field in ("resources", "residual_risks", "dependencies", "qualitative_risks"):
        bad = {
            **body,
            "idempotency_key": str(uuid4()),
            "data": {
                **body["data"],
                "options": [
                    {k: v for k, v in body["data"]["options"][0].items() if k != field},
                    *body["data"]["options"][1:],
                ],
            },
        }
        assert (
            c.post(f"/api/cases/{case.id}/comparisons", headers=headers(), json=bad).status_code
            == 422
        )
    selection = choose(c, case, comparison)
    path = f"/api/cases/{case.id}/selections/{selection['summary']['id']}/forecasts"
    invalid = [
        forecast_data(case.options[1], point="99"),
        forecast_data(case.options[1], evidence_plan=None),
        forecast_data(
            case.options[1], status="estimable", method="explicit_user_estimate", point="NaN"
        ),
        forecast_data(case.options[1], context={"unit": "currency", "horizon_months": 1}),
        forecast_data(case.options[1], target_start="9999-12-31T00:00:00Z"),
    ]
    for data in invalid:
        response = c.post(
            path,
            headers=headers(),
            json={
                "expected_case_version": 1,
                "expected_selection_version": 1,
                "data": data,
                "reason": "Invalid fictional forecast",
                "idempotency_key": str(uuid4()),
            },
        )
        assert response.status_code == 422, response.text
    history = c.get(f"/api/cases/{case.id}/commitments", headers=headers()).json()
    assert [r["kind"] for r in history] == ["comparison", "selection"]


def test_routing_uses_explicit_factors_and_never_changes_the_chosen_depth(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    plan = propose(
        c,
        case.id,
        adaptive=adaptive(
            characteristics={
                "subject": "Fictional business capacity",
                "impact": "low",
                "reversibility": "reversible",
                "uncertainty": "low",
            }
        ),
    )
    assert plan["adaptive"]["depth"] == "standard" and plan["adaptive"]["rounds"] == 2
    assert plan["schedule"]["suggested_depth"] == "quick"
    assert {m["specialist"] for m in plan["members"]} == {
        "risk_advocate",
        "business_analyst",
        "verifier",
        "advisor",
    }
    risk = propose(
        c,
        case.id,
        adaptive=adaptive(
            "quick", characteristics={"impact": "high", "review_emphasis": "quantitative"}
        ),
    )
    assert risk["schedule"]["suggested_depth"] == "deep"
    assert risk["adaptive"]["depth"] == "quick"
    assert {"quantitative_analyst", "decision_planner"} <= {
        m["specialist"] for m in risk["members"]
    }
    assert "geopolitical_analyst" not in {m["specialist"] for m in risk["members"]}


def test_explicit_comparison_amendment_and_idempotency_cannot_replace_prior_choice(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case, run = prepared(c, "quick")
    first, body = freeze(c, case, run)
    choice = choose(c, case, first)
    amended = {
        **body,
        "previous_comparison": {"record_id": first["summary"]["id"], "version": 1},
        "data": {
            **body["data"],
            "recommended_option": case.options[1],
            "dissent": "Changed explicit dissent",
        },
        "reason": "New comparison after reconsidering assumptions",
        "idempotency_key": str(uuid4()),
    }
    response = c.post(f"/api/cases/{case.id}/comparisons", headers=headers(), json=amended)
    assert response.status_code == 201, response.text
    assert response.json()["summary"]["id"] != first["summary"]["id"]
    assert response.json()["record"]["previous_comparison"] == {
        "record_id": first["summary"]["id"],
        "version": 1,
    }
    original = c.get(
        f"/api/cases/{case.id}/commitments/{choice['summary']['id']}", headers=headers()
    ).json()
    assert original["record"] == choice["record"]
    assert original["comparison"]["data"]["dissent"] == first["record"]["data"]["dissent"]
    conflict = c.post(
        f"/api/cases/{case.id}/comparisons",
        headers=headers(),
        json={**amended, "reason": "Different body on same key"},
    )
    assert conflict.status_code == 409
    assert len(c.get(f"/api/cases/{case.id}/commitments", headers=headers()).json()) == 3


def test_retry_allowances_are_reserved_in_schedule_and_require_explicit_time_budget(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    plan = propose(c, case.id, adaptive=adaptive())
    members = [
        {**m, "simulation": "transient_once", "limits": {**m["limits"], "retries": 1}}
        if m["specialist"] == "business_analyst"
        else m
        for m in plan["members"]
    ]
    path = f"/api/cases/{case.id}/council/teams/{plan['id']}"
    edit = {
        "expected_version": 1,
        "members": members,
        "limits": plan["limits"],
        "adaptive": plan["adaptive"],
        "reason": "Explicit retry allowance",
    }
    assert c.put(path, headers=headers(), json=edit).status_code == 422
    limits = {**plan["limits"], "duration_ms": 15000}
    response = c.put(
        path,
        headers=headers(),
        json={**edit, "limits": limits, "adaptive": {**plan["adaptive"], "limits": limits}},
    )
    assert response.status_code == 200, response.text
    revised = response.json()
    assert revised["schedule"]["maximum_simulated_units"] == 20992
    run = finished(c, case.id, start(c, case.id, revised)["run"]["id"])["run"]
    assert run["status"] == "completed"
    assert run["token_units"] == 20992
    assert [a["attempts"] for a in run["activities"] if a["specialist"] == "business_analyst"] == [
        2,
        2,
    ]
    assert sum(a["token_units"] for a in run["activities"]) == run["token_units"]


def test_new_optional_injection_is_blocked_and_cannot_create_commitments(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    plan = propose(
        c, case.id, adaptive=adaptive("quick", characteristics={"domain_sme": "requested"})
    )
    members = [
        {**m, "simulation": "prompt_injection"} if m["specialist"] == "domain_sme" else m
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
            "reason": "Hostile simulated SME output",
        },
    )
    assert response.status_code == 200, response.text
    view = finished(c, case.id, start(c, case.id, response.json())["run"]["id"])
    assert view["run"]["status"] == "blocked"
    assert view["execution_verification_status"] == "failed"
    assert (
        not view["disclosure_allowed"]
        and not view["run"]["outputs"]
        and view["run"]["advisor"] is None
    )
    body = {
        "expected_case_version": 1,
        "council_run_id": view["run"]["id"],
        "data": comparison_data(case.options),
        "reason": "Try using blocked run",
        "idempotency_key": str(uuid4()),
    }
    assert (
        c.post(f"/api/cases/{case.id}/comparisons", headers=headers(), json=body).status_code == 422
    )


@pytest.mark.parametrize("field", ["tenant_id", "role", "authority", "approval", "outcome"])
def test_caller_cannot_grant_identity_authority_or_later_stage_fields(
    browser_api: TestClient, field: str
) -> None:
    c = browser_api
    case, run = prepared(c, "quick")
    _, body = freeze(c, case, run)
    response = c.post(
        f"/api/cases/{case.id}/comparisons",
        headers=headers(),
        json={**body, "idempotency_key": str(uuid4()), field: "forged"},
    )
    assert response.status_code == 422


def test_audit_events_bind_exact_immutable_commitment_versions(browser_api: TestClient) -> None:
    c = browser_api
    case, run = prepared(c, "quick")
    comparison, _ = freeze(c, case, run)
    selection = choose(c, case, comparison)
    events = c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward")).json()
    for view, action in [(comparison, "comparison_committed"), (selection, "decision_selected")]:
        record = view["record"]
        bound = [e for e in events if e["id"] in record["audit_event_ids"]]
        assert len(bound) == 1 and bound[0]["action"] == action
        event = bound[0]
        assert event["resource_id"] == record["id"] and event["resource_version"] == 1
        assert event["actor_id"] == record["owner_id"] and event["policy_version"] == "business-1.4"
        assert event["occurred_at"] == record["freshness"]["created_at"]
    assert c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-viewer")).status_code == 403


@pytest.mark.parametrize(
    "change",
    [
        {"context": {"unit": "probability", "horizon_months": 1}, "point": "1.01"},
        {"context": {"unit": "probability", "horizon_months": 1}, "baseline": "-0.01"},
        {"context": {"unit": "score", "horizon_months": 1}},
        {"baseline_as_of": (NOW + timedelta(seconds=1)).isoformat()},
        {"review_at": (NOW + timedelta(days=45)).isoformat()},
        {"point": "NaN"},
    ],
)
def test_invalid_forecasts_never_create_a_success_or_rewrite_parent(
    browser_api: TestClient, change: dict[str, Any]
) -> None:
    c = browser_api
    case, run = prepared(c, "quick")
    comparison, _ = freeze(c, case, run)
    selection = choose(c, case, comparison)
    data = forecast_data(
        case.options[1],
        status="estimable",
        method="explicit_user_estimate",
        point="0.5",
        baseline="0.2",
        baseline_as_of=NOW.isoformat(),
        not_estimable_reason=None,
        evidence_plan=None,
        evidence_plan_owner=None,
    )
    data.update(change)
    path = f"/api/cases/{case.id}/selections/{selection['summary']['id']}/forecasts"
    response = c.post(
        path,
        headers=headers(),
        json={
            "expected_case_version": 1,
            "expected_selection_version": 1,
            "data": data,
            "reason": "Invalid scenario",
            "idempotency_key": str(uuid4()),
        },
    )
    assert response.status_code == 422, response.text
    history = c.get(f"/api/cases/{case.id}/commitments", headers=headers()).json()
    assert len(history) == 2 and not any(v["kind"] == "forecast" for v in history)
    events = c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward")).json()
    assert not any(e["action"] == "forecast_committed" for e in events)
    assert (
        c.get(
            f"/api/cases/{case.id}/commitments/{selection['summary']['id']}", headers=headers()
        ).json()["record"]
        == selection["record"]
    )
