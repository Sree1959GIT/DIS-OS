"""Independent Stage4B workflow, authorization, chronology and score oracles."""

from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from datetime import datetime, timedelta
from decimal import localcontext
from typing import Any, cast
from uuid import UUID, uuid4

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.contracts import Role
from dis_os.council_store import InMemoryCouncil
from dis_os.decision_store import InMemoryDecisions
from dis_os.quant_store import InMemoryQuantitative
from dis_os.review_contracts import RoadmapRecord
from dis_os.review_store import InMemoryReviews
from tests.conftest import NOW
from tests.test_case_workflows import Clock, headers
from tests.test_case_workflows import environment as environment
from tests.test_stage4a import choose, forecast_data, freeze, prepared


@pytest.fixture
def configured(environment: tuple[Services, Clock]) -> tuple[Services, Clock]:
    services, clock = environment
    assert services.cases
    quantitative = InMemoryQuantitative(services.cases, services.audit)
    council = InMemoryCouncil(services.cases, quantitative, services.audit)
    decisions = InMemoryDecisions(council, services.audit)
    reviews = InMemoryReviews(decisions, services.audit)
    return replace(
        services, quantitative=quantitative, council=council, decisions=decisions, reviews=reviews
    ), clock


@pytest.fixture
def api(configured: tuple[Services, Clock]) -> Iterator[TestClient]:
    with TestClient(
        create_app(configured[0]), base_url="http://localhost", client=("127.0.0.1", 51000)
    ) as c:
        yield c


def setup(c: TestClient) -> tuple[str, dict[str, Any], dict[str, Any]]:
    case, run = prepared(c, "quick")
    comparison, _ = freeze(c, case, run)
    selection = choose(c, case, comparison)
    return f"/api/cases/{case.id}", selection["record"], comparison["record"]


def reference(record: dict[str, Any]) -> dict[str, Any]:
    return {"record_id": record["id"], "version": record["version"]}


def mutation(c: TestClient, path: str, **extra: Any) -> dict[str, Any]:
    response = c.get(path + "/review", headers=headers())
    assert response.status_code == 200, response.text
    view = response.json()
    return {
        "expected_revision": view["revision"],
        "expected_case_version": view["case_version"],
        "reason": "Explicit fictional workflow intent",
        "idempotency_key": str(uuid4()),
        **extra,
    }


def resource(quantity: str = "8", unit: str = "hours") -> dict[str, Any]:
    return {"name": "Workshop allocation", "quantity": quantity, "unit": unit, "horizon_months": 1}


def cost(value: str = "0", currency: str = "USD") -> dict[str, Any]:
    return {
        "status": "user_estimate",
        "value": value,
        "context": {"unit": "currency", "currency": currency, "horizon_months": 1},
        "explanation": "Explicit fictional estimate only",
    }


def plan_data() -> dict[str, Any]:
    return {
        "title": "Fictional capacity pilot",
        "resources": [resource()],
        "risk": {
            "feasibility": "conditional",
            "feasibility_reason": "Fictional trial only",
            "resources": "Eight allocated hours",
            "dependencies": "Internal review",
            "qualitative_risks": "User judgment: trial could fail",
            "mitigation": "Bound the trial",
            "mitigation_cost": cost(),
            "residual_risks": "Demand remains uncertain",
            "timing": "One-day pilot",
            "uncertainty": "No measured confidence",
            "added_risks": "Trial delay risk identified by user",
            "removed_risks": "None asserted removed",
        },
        "milestones": [
            {
                "key": "pilot",
                "owner": "Fictional Ada",
                "deliverable": "One reviewed pilot report",
                "acceptance": {
                    "metric": "Accepted reports",
                    "method": "Manual checklist review",
                    "threshold": "1",
                    "unit": "reports",
                },
                "feasibility": "conditional",
                "feasibility_reason": "Explicit four-hour limit",
                "relevance": "Test the chosen workshop objective",
                "start_at": (NOW + timedelta(hours=1)).isoformat(),
                "deadline": (NOW + timedelta(days=1)).isoformat(),
                "timezone": "UTC",
                "dependencies": [],
                "resources": [resource("4")],
                "stage_risks": "Pilot may not complete",
                "mitigation": "Stop at four hours",
                "mitigation_cost": cost(),
                "residual_risks": "Result may be inconclusive",
                "warning_indicators": "No draft after two hours",
                "proceed_when": "A reviewer is available",
                "hold_when": "Reviewer is absent",
                "revise_when": "Scope needs correction",
                "stop_when": "Capacity limit is reached",
            }
        ],
        "review_at": (NOW + timedelta(days=5)).isoformat(),
        "acknowledged_illustrative": True,
    }


def draft(c: TestClient, path: str, selection: dict[str, Any], **changes: Any) -> dict[str, Any]:
    body = mutation(c, path, **{"selection": reference(selection), "data": plan_data(), **changes})
    response = c.post(path + "/roadmaps", headers=headers(), json=body)
    assert response.status_code == 201, response.text
    return cast(dict[str, Any], response.json())


def action(
    c: TestClient, path: str, plan: dict[str, Any], intent: str, **changes: Any
) -> dict[str, Any]:
    body = mutation(c, path, action=intent, risk_hash=plan["risk_hash"], **changes)
    response = c.post(path + f"/roadmaps/{plan['id']}/actions", headers=headers(), json=body)
    assert response.status_code == 201, response.text
    return cast(dict[str, Any], response.json())


def approved(c: TestClient, path: str, selection: dict[str, Any]) -> dict[str, Any]:
    view = draft(c, path, selection)
    assert view["missing_information"] == []
    p = view["record"]
    confirmed = action(
        c, path, p, "confirm", acknowledged_risks=True, confirmed_option=selection["option"]
    )
    return action(c, path, p, "approve", confirmation=reference(confirmed["record"]))


def forecast(
    c: TestClient,
    path: str,
    selection: dict[str, Any],
    point: str = "100",
    unit: str = "count",
    **changes: Any,
) -> dict[str, Any]:
    data = forecast_data(
        selection["option"],
        status="estimable",
        method="explicit_user_estimate",
        point=point,
        baseline="0",
        baseline_as_of=NOW.isoformat(),
        not_estimable_reason=None,
        evidence_plan=None,
        evidence_plan_owner=None,
        outcome_type="binary_event" if unit == "probability" else "continuous_point",
        resolution_rule="Measure total at target-window end",
        context={"unit": unit, "horizon_months": 1},
    )
    data.update(changes)
    body = {
        "expected_case_version": 1,
        "expected_selection_version": 1,
        "data": data,
        "reason": "Frozen explicit forecast with resolution rule",
        "idempotency_key": str(uuid4()),
    }
    response = c.post(
        path + f"/selections/{selection['id']}/forecasts", headers=headers(), json=body
    )
    assert response.status_code == 201, response.text
    return cast(dict[str, Any], response.json()["record"])


def observation(
    f: dict[str, Any], value: str | None, state: str = "observed", **changes: Any
) -> dict[str, Any]:
    return {
        "forecast": reference(f),
        "state": state,
        "metric": f["data"]["metric"],
        "population": f["data"]["population"],
        "context": f["data"]["context"],
        "target_start": f["data"]["target_start"],
        "target_end": f["target_end"],
        "event_time": f["target_end"],
        "available_at": f["target_end"],
        "value": value,
        "source_reference": "synthetic:manual-fictional-observation",
        "explanation": "Explicit fictional resolution",
        "external_changes": "No external changes asserted",
        "implementation_deviations": "No deviations asserted",
        "acknowledged_illustrative": True,
        **changes,
    }


def observe(c: TestClient, path: str, data: dict[str, Any]) -> dict[str, Any]:
    response = c.post(path + "/observations", headers=headers(), json=mutation(c, path, data=data))
    assert response.status_code == 201, response.text
    return cast(dict[str, Any], response.json())


def test_draft_unknowns_and_explicit_risk_confirmation_cannot_be_bypassed(api: TestClient) -> None:
    c = api
    path, selection, comparison = setup(c)
    incomplete = draft(
        c,
        path,
        selection,
        data={
            "title": "Unknown honest draft",
            "review_at": (NOW + timedelta(days=5)).isoformat(),
            "acknowledged_illustrative": True,
        },
    )
    assert incomplete["missing_information"] and incomplete["current_status"] == "draft"
    p = incomplete["record"]
    response = c.post(
        path + f"/roadmaps/{p['id']}/actions",
        headers=headers(),
        json=mutation(c, path, action="approve", risk_hash=p["risk_hash"]),
    )
    assert response.status_code == 422 and "incomplete" in response.text
    fixed = draft(c, path, selection, previous_plan=reference(p))
    p = fixed["record"]
    assert fixed["missing_information"] == []
    delta = {r["field"]: r for r in p["risk_delta"]}
    assert (
        delta["qualitative_risks"]["before"]
        == comparison["data"]["options"][1]["qualitative_risks"]
    )
    assert delta["mitigation_cost"]["change"] == "changed"
    assert delta["timing"]["before"] is None and delta["timing"]["after"] == "One-day pilot"
    for changes, expected in [
        ({}, 422),
        ({"acknowledged_risks": True, "confirmed_option": "wrong option"}, 422),
        (
            {
                "risk_hash": "forged",
                "acknowledged_risks": True,
                "confirmed_option": selection["option"],
            },
            409,
        ),
    ]:
        body = mutation(c, path, action="confirm", risk_hash=p["risk_hash"])
        body.update(changes)
        assert (
            c.post(path + f"/roadmaps/{p['id']}/actions", headers=headers(), json=body).status_code
            == expected
        )
    assert (
        c.post(
            path + f"/roadmaps/{p['id']}/actions",
            headers=headers(),
            json=mutation(c, path, action="approve", risk_hash=p["risk_hash"]),
        ).status_code
        == 422
    )
    confirmation = action(
        c, path, p, "confirm", acknowledged_risks=True, confirmed_option=selection["option"]
    )
    good = action(c, path, p, "approve", confirmation=reference(confirmation["record"]))
    assert good["currently_approved"] and good["historical_status"] == "approved"
    assert (
        good["selection"]["option"] == selection["option"]
        and good["selection"]["differed_from_recommendation"]
    )
    assert (
        good["record"]["authority"] == "unverified"
        and not good["record"]["factual_support_eligible"]
    )


@pytest.mark.parametrize(
    "problem", ["cycle", "foreign_dependency", "dates", "units", "duplicate", "timezone"]
)
def test_invalid_milestone_structure_is_rejected_before_a_write(
    api: TestClient, problem: str
) -> None:
    c = api
    path, selection, _ = setup(c)
    data = plan_data()
    m = data["milestones"][0]
    if problem == "cycle":
        other = {**m, "key": "other", "dependencies": ["pilot"], "start_at": None, "deadline": None}
        m.update(dependencies=["other"], start_at=None, deadline=None)
        data["milestones"].append(other)
    elif problem == "foreign_dependency":
        m["dependencies"] = ["not in plan"]
    elif problem == "dates":
        m["deadline"] = NOW.isoformat()
    elif problem == "units":
        m["resources"][0]["unit"] = "people"
    elif problem == "duplicate":
        data["milestones"].append(m.copy())
    else:
        m["timezone"] = "UTC+99:00"
    response = c.post(
        path + "/roadmaps",
        headers=headers(),
        json=mutation(c, path, selection=reference(selection), data=data),
    )
    assert response.status_code == 422
    assert c.get(path + "/review", headers=headers()).json()["history"] == []


def test_resource_unknowns_capacity_and_cost_conflicts_prevent_approval(api: TestClient) -> None:
    c = api
    path, selection, _ = setup(c)
    data = plan_data()
    data["resources"][0]["quantity"] = "2"
    data["risk"]["mitigation_cost"] = cost("1")
    data["milestones"][0]["mitigation_cost"] = cost("2", "EUR")
    saved = draft(c, path, selection, data=data)
    assert any("capacity" in v for v in saved["missing_information"])
    assert any("currencies" in v for v in saved["missing_information"])
    assert any("funding" in v for v in saved["missing_information"])
    assert (
        c.post(
            path + f"/roadmaps/{saved['record']['id']}/actions",
            headers=headers(),
            json=mutation(
                c,
                path,
                action="confirm",
                risk_hash=saved["record"]["risk_hash"],
                acknowledged_risks=True,
                confirmed_option=selection["option"],
            ),
        ).status_code
        == 422
    )


def test_amendment_race_invalidates_exact_approval_and_preserves_history(api: TestClient) -> None:
    c = api
    path, selection, _ = setup(c)
    p = draft(c, path, selection)["record"]
    confirmed = action(
        c, path, p, "confirm", acknowledged_risks=True, confirmed_option=selection["option"]
    )
    approve_body = mutation(
        c,
        path,
        action="approve",
        risk_hash=p["risk_hash"],
        confirmation=reference(confirmed["record"]),
    )
    data = plan_data()
    data["risk"]["added_risks"] = "Additional explicit amendment risk"
    amend_body = {
        **approve_body,
        "selection": reference(selection),
        "previous_plan": reference(p),
        "data": data,
        "idempotency_key": str(uuid4()),
    }
    for field in ("action", "risk_hash", "confirmation"):
        del amend_body[field]
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [
            pool.submit(
                c.post, path + f"/roadmaps/{p['id']}/actions", headers=headers(), json=approve_body
            ),
            pool.submit(c.post, path + "/roadmaps", headers=headers(), json=amend_body),
        ]
        responses = [f.result() for f in futures]
    assert sorted(r.status_code for r in responses) == [201, 409]
    if responses[1].status_code == 409:
        amended = draft(c, path, selection, previous_plan=reference(p), data=data)
    else:
        amended = responses[1].json()
    assert amended["current_status"] == "draft" and not amended["currently_approved"]
    assert amended["record"]["risk_hash"] != p["risk_hash"]
    old = c.get(path + f"/review/records/{p['id']}", headers=headers()).json()
    assert (
        old["record"] == p
        and old["current_status"] == "superseded"
        and not old["currently_approved"]
    )
    assert (
        c.post(
            path + f"/roadmaps/{amended['record']['id']}/actions",
            headers=headers(),
            json=mutation(
                c,
                path,
                action="approve",
                risk_hash=amended["record"]["risk_hash"],
                confirmation=reference(confirmed["record"]),
            ),
        ).status_code
        == 422
    )


def test_reconsideration_pauses_until_a_new_explicit_selection(api: TestClient) -> None:
    c = api
    path, selection, comparison = setup(c)
    p = approved(c, path, selection)["plan"]
    paused = action(c, path, p, "reconsider")
    assert (
        paused["current_status"] == "reconsideration_requested" and not paused["currently_approved"]
    )
    response = c.post(
        path + "/roadmaps",
        headers=headers(),
        json=mutation(
            c, path, selection=reference(selection), previous_plan=reference(p), data=plan_data()
        ),
    )
    assert response.status_code == 409
    body = {
        "expected_case_version": 1,
        "expected_comparison_version": 1,
        "option": comparison["data"]["options"][0]["option"],
        "reason": "Explicitly reconsidered user choice",
        "idempotency_key": str(uuid4()),
    }
    changed = c.post(
        path + f"/comparisons/{comparison['id']}/selections", headers=headers(), json=body
    )
    assert changed.status_code == 201
    new = changed.json()["record"]
    assert new["previous_selection"] == reference(selection)
    assert draft(c, path, new)["selection"]["option"] == new["option"]
    old = c.get(path + f"/commitments/{selection['id']}", headers=headers()).json()
    assert (
        old["record"] == selection
        and old["comparison"]["data"]["recommended_option"]
        == comparison["data"]["recommended_option"]
    )


def test_milestone_acceptance_dependencies_dates_and_audit(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, _ = setup(c)
    result = approved(c, path, selection)
    p = result["plan"]
    services, clock = configured
    clock.value = NOW + timedelta(hours=2)
    data = {
        "milestone": "pilot",
        "status": "completed",
        "decision": "hold",
        "measurement": "0",
        "measurement_unit": "reports",
        "event_time": clock.value.isoformat(),
        "available_at": clock.value.isoformat(),
        "note": "Manual checklist result",
        "warnings": "No warning asserted",
        "deviations": "No deviation asserted",
    }
    url = path + f"/roadmaps/{p['id']}/check-ins"
    assert c.post(url, headers=headers(), json=mutation(c, path, data=data)).status_code == 422
    data["measurement"] = "1"
    response = c.post(url, headers=headers(), json=mutation(c, path, data=data))
    assert response.status_code == 201, response.text
    first = response.json()["record"]
    assert first["data"]["decision"] == "hold" and not first["late"]
    correction = {
        **data,
        "status": "blocked",
        "measurement": None,
        "measurement_unit": None,
        "corrects": reference(first),
        "note": "Corrected checklist interpretation",
    }
    response = c.post(url, headers=headers(), json=mutation(c, path, data=correction))
    assert response.status_code == 201
    assert (
        c.get(path + f"/review/records/{first['id']}", headers=headers()).json()["record"] == first
    )
    audit = c.get(path + "/audit", headers=headers("demo-steward")).json()
    event = next(e for e in audit if e["id"] == first["audit_event_ids"][0])
    assert (
        event["action"] == "milestone_checked_in"
        and event["resource_id"] == first["id"]
        and event["occurred_at"] == first["freshness"]["created_at"]
        and event["policy_version"] == "business-1.5"
    )
    assert services.reviews


def test_acceptance_event_order_corrections_and_denial_binding(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, _ = setup(c)
    d = plan_data()
    first = d["milestones"][0]
    first.update(start_at=NOW.isoformat(), deadline=(NOW + timedelta(hours=1)).isoformat())
    d["milestones"].append(
        {
            **first,
            "key": "second",
            "dependencies": ["pilot"],
            "start_at": (NOW + timedelta(hours=1)).isoformat(),
            "deadline": (NOW + timedelta(days=1)).isoformat(),
        }
    )
    p = draft(c, path, selection, data=d)["record"]
    url = path + f"/roadmaps/{p['id']}/actions"
    denied = c.post(
        url, headers=headers(), json=mutation(c, path, action="approve", risk_hash=p["risk_hash"])
    )
    assert denied.status_code == 422
    event = next(
        e
        for e in c.get(path + "/audit", headers=headers("demo-steward")).json()
        if e["reason"] == "Approval requires the exact current confirmation"
    )
    assert (
        event["resource_id"] == p["id"]
        and event["resource_version"] == 1
        and event["outcome"] == "denied"
    )
    co = action(
        c, path, p, "confirm", acknowledged_risks=True, confirmed_option=selection["option"]
    )
    ap = action(c, path, p, "approve", confirmation=reference(co["record"]))["record"]
    configured[1].value = NOW + timedelta(hours=4)
    checkurl = path + f"/roadmaps/{p['id']}/check-ins"

    def check(key: str, hour: int, **changes: Any) -> Any:
        data = {
            "milestone": key,
            "status": "completed",
            "decision": "proceed",
            "measurement": "1",
            "measurement_unit": "reports",
            "event_time": (NOW + timedelta(hours=hour)).isoformat(),
            "available_at": configured[1].value.isoformat(),
            "note": "Manual fixture",
            "warnings": "Late fixture",
            "deviations": "None",
            **changes,
        }
        return c.post(checkurl, headers=headers(), json=mutation(c, path, data=data))

    prerequisite = check("pilot", 3)
    assert prerequisite.status_code == 201
    before = c.get(path + "/review", headers=headers()).json()["revision"]
    assert check("second", 2).status_code == 422
    assert c.get(path + "/review", headers=headers()).json()["revision"] == before
    assert check("second", 3).status_code == 201  # equality is permitted
    assert check("pilot", 4, corrects=reference(prerequisite.json()["record"])).status_code == 422
    assert check("pilot", 3, status="blocked").status_code == 422
    action(c, path, p, "reconsider")
    history = c.get(path + f"/review/records/{ap['id']}", headers=headers()).json()
    assert history["historical_status"] == "approved"
    assert (
        history["current_status"] == "reconsideration_requested"
        and not history["currently_approved"]
    )
    anchor = c.get(
        path + "/review", headers=headers(), params={"anchor_id": selection["id"]}
    ).json()
    assert anchor["existing_plan"]["current_status"] == "reconsideration_requested"


@pytest.mark.parametrize("confirmation", [None, "foreign"])
def test_reconsideration_rejection_has_no_accepted_mutation(
    api: TestClient, configured: tuple[Services, Clock], confirmation: str | None
) -> None:
    c = api
    path, selection, _ = setup(c)
    p = approved(c, path, selection)["plan"]
    state = c.get(path + "/review", headers=headers()).json()
    payload = mutation(
        c,
        path,
        action="reconsider",
        risk_hash=p["risk_hash"],
        confirmation={"record_id": str(uuid4()), "version": 1} if confirmation else reference(p),
    )
    res = c.post(path + f"/roadmaps/{p['id']}/actions", headers=headers(), json=payload)
    assert res.status_code == 422
    after = c.get(path + "/review", headers=headers()).json()
    assert after["revision"] == state["revision"] and after["history"] == state["history"]
    events = c.get(path + "/audit", headers=headers("demo-steward")).json()
    assert not any(e["action"] == "roadmap_reconsidered" for e in events)
    payload["confirmation"] = None
    accepted = c.post(path + f"/roadmaps/{p['id']}/actions", headers=headers(), json=payload)
    assert accepted.status_code == 201  # rejected payload did not reserve its key


@pytest.mark.parametrize("restricted", ["checkin", "plan"])
def test_older_outcome_link_revocation_and_overdue_state(
    api: TestClient, configured: tuple[Services, Clock], restricted: str
) -> None:
    c = api
    path, selection, _ = setup(c)
    p = approved(c, path, selection)["plan"]
    f = forecast(c, path, selection)
    services, clock = configured
    clock.value = NOW + timedelta(hours=2)
    ck = c.post(
        path + f"/roadmaps/{p['id']}/check-ins",
        headers=headers(),
        json=mutation(
            c,
            path,
            data={
                "milestone": "pilot",
                "status": "in_progress",
                "decision": "hold",
                "event_time": clock().isoformat(),
                "available_at": clock().isoformat(),
                "note": "Manual fixture",
                "warnings": "None",
                "deviations": "None",
            },
        ),
    ).json()["record"]
    pending = observe(
        c,
        path,
        observation(
            f, None, "not_yet_due", event_time=clock().isoformat(), available_at=clock().isoformat()
        ),
    )["record"]
    clock.value = datetime.fromisoformat(f["target_end"]) + timedelta(days=1)
    row = c.get(path + "/review", headers=headers()).json()["outcomes"]["rows"][0]
    assert row["state"] == "overdue_missing" and not row["scored"]
    original = observe(
        c, path, observation(f, "90", supersedes=reference(pending), checkin=reference(ck))
    )["record"]
    corrected = observe(c, path, observation(f, "91", supersedes=reference(original)))["record"]
    assert c.get(path + "/review", headers=headers("demo-viewer")).json()["outcomes"]["scored"] == 1
    assert isinstance(services.reviews, InMemoryReviews)
    old = services.reviews._records[UUID(ck["id"] if restricted == "checkin" else p["id"])]
    services.reviews._records[old.id] = old.model_copy(
        update={"allowed_roles": (Role.ANALYST, Role.STEWARD)}
    )
    assert (
        c.get(
            path + f"/review/records/{corrected['id']}", headers=headers("demo-viewer")
        ).status_code
        == 404
    )
    out = c.get(path + "/review", headers=headers("demo-viewer")).json()["outcomes"]
    assert out["scored"] == 0 and out["groups"] == [] and out["rows"][0]["outcome"] is None
    assert (
        c.get(path + f"/review/records/{corrected['id']}", headers=headers()).json()["record"]
        == corrected
    )


def test_independent_brier_mae_rmse_and_single_latest_correction(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, _ = setup(c)
    forecasts = [forecast(c, path, selection, p, "probability") for p in ("0.8", "0.3")]
    continuous = [forecast(c, path, selection, p) for p in ("100", "80")]
    originals = [f.copy() for f in forecasts + continuous]
    clock = configured[1]
    clock.value = datetime.fromisoformat(forecasts[0]["target_end"]) + timedelta(days=2)
    first = observe(c, path, observation(forecasts[0], "0"))["record"]
    corrected = observe(c, path, observation(forecasts[0], "1", supersedes=reference(first)))[
        "record"
    ]
    observe(c, path, observation(forecasts[1], "0"))
    observe(c, path, observation(continuous[0], "90"))
    observe(c, path, observation(continuous[1], "100"))
    with localcontext() as hostile_context:
        hostile_context.prec = 3
        review = c.get(path + "/review", headers=headers()).json()["outcomes"]
    scores = {g["method"]: g for g in review["groups"]}
    # Independent arithmetic: (.2²+.3²)/2=.065; (10+20)/2=15; sqrt((100+400)/2).
    assert scores["brier"]["brier"] == "0.065000" and scores["brier"]["denominator"] == 2
    assert scores["mae_rmse"]["mae"] == "15.000000" and scores["mae_rmse"]["rmse"] == "15.811388"
    assert review["scored"] == 4 and review["excluded"] == 0
    assert next(r for r in review["rows"] if r["forecast"]["record_id"] == forecasts[0]["id"])[
        "observation"
    ] == reference(corrected)
    assert (
        c.get(path + f"/review/records/{first['id']}", headers=headers()).json()["record"] == first
    )
    for f in originals:
        assert c.get(path + f"/commitments/{f['id']}", headers=headers()).json()["record"] == f
    assert corrected["freshness"]["created_at"] != corrected["data"]["event_time"]


def test_missing_censored_not_due_legacy_and_unchosen_abstain(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, comparison = setup(c)
    f = forecast(c, path, selection)
    early = observation(
        f, None, "not_yet_due", event_time=NOW.isoformat(), available_at=NOW.isoformat()
    )
    recorded = observe(c, path, early)["record"]
    assert c.get(path + "/review", headers=headers()).json()["outcomes"]["abstained"]
    other = forecast(c, path, selection, option=comparison["data"]["options"][0]["option"])
    legacy = forecast(c, path, selection, outcome_type=None, resolution_rule=None)
    clock = configured[1]
    clock.value = datetime.fromisoformat(f["target_end"]) + timedelta(days=1)
    before = c.get(path + "/review", headers=headers()).json()["outcomes"]
    assert before["scored"] == 0 and "overdue_missing" in before["rows"][0]["exclusion"]
    censored = observe(c, path, observation(f, None, "censored", supersedes=reference(recorded)))[
        "record"
    ]
    observe(c, path, observation(legacy, "90"))
    assert (
        c.post(
            path + "/observations",
            headers=headers(),
            json=mutation(c, path, data=observation(other, "99")),
        ).status_code
        == 422
    )
    view = c.get(path + "/review", headers=headers()).json()["outcomes"]
    assert view["groups"] == [] and view["excluded"] == 3 and view["abstained"]
    assert any("legacy/unclassified" in (r["exclusion"] or "") for r in view["rows"])
    assert (
        c.get(path + f"/review/records/{recorded['id']}", headers=headers()).json()["record"]
        == recorded
    )
    assert censored["data"]["value"] is None


@pytest.mark.parametrize(
    "bad",
    [
        "metric",
        "population",
        "currency",
        "horizon",
        "window",
        "future_event",
        "future_availability",
        "binary",
        "old_correction",
    ],
)
def test_outcome_matching_temporal_and_correction_negatives(
    api: TestClient, configured: tuple[Services, Clock], bad: str
) -> None:
    c = api
    path, selection, _ = setup(c)
    f = forecast(c, path, selection, "0.8", "probability")
    clock = configured[1]
    clock.value = datetime.fromisoformat(f["target_end"]) + timedelta(days=2)
    data = observation(f, "1")
    if bad in ("metric", "population"):
        data[bad] = "Different frozen definition"
    elif bad == "currency":
        data["context"] = {"unit": "currency", "currency": "USD", "horizon_months": 1}
    elif bad == "horizon":
        data["context"] = {"unit": "probability", "horizon_months": 2}
    elif bad == "window":
        data["target_start"] = (NOW + timedelta(days=2)).isoformat()
    elif bad == "future_event":
        data["event_time"] = (clock.value + timedelta(days=1)).isoformat()
        data["available_at"] = data["event_time"]
    elif bad == "future_availability":
        data["available_at"] = (clock.value + timedelta(days=1)).isoformat()
    elif bad == "binary":
        data["value"] = "0.5"
    else:
        data["supersedes"] = {"record_id": str(uuid4()), "version": 1}
    response = c.post(path + "/observations", headers=headers(), json=mutation(c, path, data=data))
    assert response.status_code == (404 if bad == "old_correction" else 422), response.text
    assert c.get(path + "/review", headers=headers()).json()["history"] == []


def test_all_roles_scopes_direct_ids_and_metadata_spoofing(api: TestClient) -> None:
    c = api
    path, selection, _ = setup(c)
    p = approved(c, path, selection)["plan"]
    f = forecast(c, path, selection)
    checkin = {
        "milestone": "pilot",
        "status": "in_progress",
        "decision": "hold",
        "event_time": NOW.isoformat(),
        "available_at": NOW.isoformat(),
        "note": "Fictional progress",
        "warnings": "None asserted",
        "deviations": "None asserted",
    }
    writes = [
        ("/roadmaps", mutation(c, path, selection=reference(selection), data=plan_data())),
        (
            f"/roadmaps/{p['id']}/actions",
            mutation(c, path, action="reconsider", risk_hash=p["risk_hash"]),
        ),
        (f"/roadmaps/{p['id']}/check-ins", mutation(c, path, data=checkin)),
        (
            "/observations",
            mutation(
                c,
                path,
                data=observation(
                    f, None, "not_yet_due", event_time=NOW.isoformat(), available_at=NOW.isoformat()
                ),
            ),
        ),
    ]
    for role in ("viewer", "auditor"):
        assert c.get(path + "/review", headers=headers("demo-" + role)).status_code == 200
        for suffix, body in writes:
            assert (
                c.post(
                    path + suffix,
                    headers={**headers("demo-" + role), "X-Role": "steward"},
                    json=body,
                ).status_code
                == 403
            )
    for prefix in ("foreign", "elsewhere"):
        for role in Role:
            h = headers(f"{prefix}-{role.value}")
            assert c.get(path + "/review", headers=h).status_code == 404
            assert c.get(path + f"/review/records/{p['id']}", headers=h).status_code == 404
            for suffix, body in writes:
                assert c.post(path + suffix, headers=h, json=body).status_code == 404
    other, _, _ = setup(c)
    assert c.get(other + f"/review/records/{p['id']}", headers=headers()).status_code == 404
    assert (
        c.post(
            other + "/roadmaps",
            headers=headers(),
            json=mutation(c, other, selection=reference(selection), data=plan_data()),
        ).status_code
        == 404
    )
    assert c.get(path + "/review").status_code == 401
    forged = mutation(
        c,
        path,
        selection=reference(selection),
        data=plan_data(),
        tenant_id=str(uuid4()),
        role="steward",
    )
    assert c.post(path + "/roadmaps", headers=headers(), json=forged).status_code == 422


def test_idempotency_atomic_audit_and_current_case_invalidation(
    api: TestClient, configured: tuple[Services, Clock], monkeypatch: pytest.MonkeyPatch
) -> None:
    c = api
    path, selection, _ = setup(c)
    services, _ = configured
    assert isinstance(services.reviews, InMemoryReviews)
    body = mutation(c, path, selection=reference(selection), data=plan_data())
    append = services.audit.append

    def fail(event: Any) -> None:
        if event.action == "roadmap_drafted":
            raise RuntimeError("Injected audit boundary failure")
        append(event)

    monkeypatch.setattr(services.audit, "append", fail)
    with pytest.raises(RuntimeError, match="Injected audit"):
        c.post(path + "/roadmaps", headers=headers(), json=body)
    assert len(services.reviews._records) == 0
    assert services.reviews._revisions == {} and services.reviews._keys == {}
    monkeypatch.setattr(services.audit, "append", append)
    first = c.post(path + "/roadmaps", headers=headers(), json=body)
    assert first.status_code == 201
    assert (
        c.post(path + "/roadmaps", headers=headers(), json=body).json()["record"]
        == first.json()["record"]
    )
    changed = {**body, "reason": "Another intent"}
    assert c.post(path + "/roadmaps", headers=headers(), json=changed).status_code == 409
    p = first.json()["record"]
    actor = services.identity.authenticate("demo-analyst")
    assert actor
    stored = services.reviews.get(actor, UUID(path.rsplit("/", 1)[-1]), UUID(p["id"]))
    assert isinstance(stored, RoadmapRecord)
    # New case content invalidates current approval without rewriting the plan snapshot.
    case = c.get(path, headers=headers()).json()["case"]
    changed_case = {
        k: case[k] for k in ("title", "question", "options", "constraints", "access_class")
    }
    changed_case.update(
        question="Changed objective context", expected_version=1, reason="Explicit case change"
    )
    assert c.put(path, headers=headers(), json=changed_case).status_code == 200
    old = c.get(path + f"/review/records/{p['id']}", headers=headers()).json()
    assert old["record"] == p and old["current_status"] == "stale" and not old["currently_approved"]


def test_historical_current_acl_revocation_cannot_leak_into_outcomes(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, _ = setup(c)
    p = draft(c, path, selection)["record"]
    f = forecast(c, path, selection)
    services, _ = configured
    assert isinstance(services.decisions, InMemoryDecisions)
    old = services.decisions._records[UUID(selection["id"])]
    services.decisions._records[old.id] = old.model_copy(
        update={"allowed_roles": tuple(r for r in old.allowed_roles if r != Role.VIEWER)}
    )
    h = headers("demo-viewer")
    assert c.get(path + f"/review/records/{p['id']}", headers=h).status_code == 404
    assert c.get(path + f"/commitments/{f['id']}", headers=h).status_code == 404
    view = c.get(path + "/review", headers=h).json()
    assert (
        view["history"] == []
        and view["outcomes"]["rows"] == []
        and view["outcomes"]["groups"] == []
    )


def test_probability_endpoints_negative_zero_extremes_and_zero_denominator(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, _ = setup(c)
    probabilities = [forecast(c, path, selection, p, "probability") for p in ("0", "1")]
    continuous = [forecast(c, path, selection, p) for p in ("-10", "0")]
    extreme = forecast(c, path, selection, "1000000000000", metric="Extreme explicit count")
    assert c.get(path + "/review", headers=headers()).json()["outcomes"]["groups"] == []
    configured[1].value = datetime.fromisoformat(extreme["target_end"]) + timedelta(days=2)
    for f, y in zip(probabilities, ("1", "1"), strict=True):
        observe(c, path, observation(f, y))
    for f, y in zip(continuous, ("-5", "0"), strict=True):
        observe(c, path, observation(f, y))
    observe(c, path, observation(extreme, "0"))
    scores = c.get(path + "/review", headers=headers()).json()["outcomes"]
    binary = next(g for g in scores["groups"] if g["method"] == "brier")
    ordinary = next(
        g
        for g in scores["groups"]
        if g["method"] == "mae_rmse" and g["metric"] != "Extreme explicit count"
    )
    large = next(g for g in scores["groups"] if g["metric"] == "Extreme explicit count")
    assert binary["brier"] == "0.500000"  # ((0-1)^2 + (1-1)^2)/2, no clipping.
    assert ordinary["mae"] == "2.500000" and ordinary["rmse"] == "3.535534"
    assert large["mae"] == large["rmse"] == "1000000000000.000000"
    assert scores["scored"] == 5


def test_forecast_revision_has_new_issuance_keeps_original_and_cannot_backdate_or_reclassify(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, comparison = setup(c)
    original = forecast(c, path, selection)
    clock = configured[1]
    clock.value += timedelta(hours=1)
    data = {
        **original["data"],
        "uncertainty": "Explicit wording-only revision",
        "target_start": (NOW + timedelta(days=2)).isoformat(),
    }
    body = {
        "expected_case_version": 1,
        "expected_selection_version": 1,
        "previous_forecast": reference(original),
        "data": data,
        "reason": "New issuance without replacing historical values",
        "idempotency_key": str(uuid4()),
    }
    url = path + f"/selections/{selection['id']}/forecasts"
    response = c.post(url, headers=headers(), json=body)
    assert response.status_code == 201, response.text
    revised = response.json()["record"]
    assert revised["previous_forecast"] == reference(original)
    assert revised["lineage"] == original["lineage"]
    assert datetime.fromisoformat(revised["issued_at"]) > datetime.fromisoformat(
        original["issued_at"]
    )
    assert (
        c.get(path + f"/commitments/{original['id']}", headers=headers()).json()["record"]
        == original
    )
    bad = {
        **body,
        "idempotency_key": str(uuid4()),
        "data": {**data, "target_start": NOW.isoformat()},
    }
    assert c.post(url, headers=headers(), json=bad).status_code == 422
    incompatible = {
        **body,
        "idempotency_key": str(uuid4()),
        "data": {**data, "population": "A different measurement population"},
    }
    assert c.post(url, headers=headers(), json=incompatible).status_code == 422
    legacy = forecast(c, path, selection, outcome_type=None, resolution_rule=None)
    retrofit = {**body, "idempotency_key": str(uuid4()), "previous_forecast": reference(legacy)}
    assert c.post(url, headers=headers(), json=retrofit).status_code == 422
    changed = c.post(
        path + f"/comparisons/{comparison['id']}/selections",
        headers=headers(),
        json={
            "expected_case_version": 1,
            "expected_comparison_version": 1,
            "option": comparison["data"]["options"][0]["option"],
            "reason": "Explicit later selection",
            "idempotency_key": str(uuid4()),
        },
    )
    assert changed.status_code == 201
    stale = {**body, "idempotency_key": str(uuid4())}
    assert c.post(url, headers=headers(), json=stale).status_code == 409


def test_checkin_dependency_completion_and_explicit_correction_are_enforced(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, _ = setup(c)
    data = plan_data()
    first = data["milestones"][0]
    first.update(
        start_at=(NOW + timedelta(minutes=1)).isoformat(),
        deadline=(NOW + timedelta(hours=1)).isoformat(),
    )
    second = {
        **first,
        "key": "second",
        "dependencies": ["pilot"],
        "start_at": (NOW + timedelta(hours=1)).isoformat(),
        "deadline": (NOW + timedelta(days=2)).isoformat(),
    }
    data["milestones"].append(second)
    p = draft(c, path, selection, data=data)["record"]
    confirmed = action(
        c, path, p, "confirm", acknowledged_risks=True, confirmed_option=selection["option"]
    )
    action(c, path, p, "approve", confirmation=reference(confirmed["record"]))
    configured[1].value = NOW + timedelta(hours=2)
    values = {
        "milestone": "second",
        "status": "completed",
        "decision": "proceed",
        "measurement": "1",
        "measurement_unit": "reports",
        "event_time": configured[1].value.isoformat(),
        "available_at": configured[1].value.isoformat(),
        "note": "Fictional measurement",
        "warnings": "None asserted",
        "deviations": "None asserted",
    }
    url = path + f"/roadmaps/{p['id']}/check-ins"
    assert c.post(url, headers=headers(), json=mutation(c, path, data=values)).status_code == 422
    first_result = c.post(
        url, headers=headers(), json=mutation(c, path, data={**values, "milestone": "pilot"})
    )
    assert first_result.status_code == 201 and first_result.json()["record"]["late"]
    assert c.post(url, headers=headers(), json=mutation(c, path, data=values)).status_code == 201
    forged = {**values, "corrects": reference(first_result.json()["record"])}
    assert c.post(url, headers=headers(), json=mutation(c, path, data=forged)).status_code == 404


def test_linked_checkin_history_revocation_withholds_aggregate_scores(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    c = api
    path, selection, _ = setup(c)
    p = approved(c, path, selection)["plan"]
    f = forecast(c, path, selection)
    services, clock = configured
    clock.value = NOW + timedelta(hours=2)
    data = {
        "milestone": "pilot",
        "status": "completed",
        "decision": "hold",
        "measurement": "1",
        "measurement_unit": "reports",
        "event_time": clock.value.isoformat(),
        "available_at": clock.value.isoformat(),
        "note": "Fictional progress only",
        "warnings": "None asserted",
        "deviations": "None asserted",
    }
    checked = c.post(
        path + f"/roadmaps/{p['id']}/check-ins",
        headers=headers(),
        json=mutation(c, path, data=data),
    )
    assert checked.status_code == 201
    clock.value = datetime.fromisoformat(f["target_end"]) + timedelta(days=2)
    outcome = observe(c, path, observation(f, "90", checkin=reference(checked.json()["record"])))[
        "record"
    ]
    assert isinstance(services.reviews, InMemoryReviews)
    old = services.reviews._records[UUID(p["id"])]
    services.reviews._records[old.id] = old.model_copy(
        update={"allowed_roles": tuple(r for r in old.allowed_roles if r != Role.VIEWER)}
    )
    denied = c.get(path + f"/review/records/{outcome['id']}", headers=headers("demo-viewer"))
    assert denied.status_code == 404
    view = c.get(path + "/review", headers=headers("demo-viewer")).json()
    assert view["outcomes"]["groups"] == [] and view["outcomes"]["scored"] == 0
    assert view["outcomes"]["rows"][0]["metric"] is None
    assert view["outcomes"]["rows"][0]["outcome"] is None


def test_production_factory_has_no_clock_control_and_test_clock_is_case_local(
    api: TestClient,
) -> None:
    c = api
    assert isinstance(c.app, FastAPI)
    assert (
        c.post(
            f"/api/__test__/clock/{uuid4()}", headers=headers(), json={"instant": NOW.isoformat()}
        ).status_code
        == 404
    )
    assert not any("__test__" in route for route in c.app.openapi()["paths"])
    from tests.browser_server import make_app

    with TestClient(
        make_app(), base_url="http://localhost", client=("127.0.0.1", 51000)
    ) as isolated:
        assert isinstance(isolated.app, FastAPI)
        cases = [
            isolated.post(
                "/api/cases",
                headers=headers(),
                json={
                    "title": f"Fictional clock{i}",
                    "question": "Clock isolation?",
                    "options": ["A", "B"],
                },
            ).json()
            for i in range(2)
        ]
        original = isolated.get(f"/api/cases/{cases[0]['id']}/review", headers=headers()).json()[
            "checked_at"
        ]
        advanced = datetime.fromisoformat(original) + timedelta(days=40)
        response = isolated.post(
            f"/api/__test__/clock/{cases[0]['id']}",
            headers=headers(),
            json={"instant": advanced.isoformat()},
        )
        assert response.status_code == 200, response.text
        assert (
            datetime.fromisoformat(
                isolated.get(f"/api/cases/{cases[0]['id']}/review", headers=headers()).json()[
                    "checked_at"
                ]
            )
            == advanced
        )
        untouched = datetime.fromisoformat(
            isolated.get(f"/api/cases/{cases[1]['id']}/review", headers=headers()).json()[
                "checked_at"
            ]
        )
        assert untouched < advanced - timedelta(days=39)
        assert not any("__test__" in route for route in isolated.app.openapi()["paths"])


def test_private_decimal_context_preserves_resource_capacity_validation() -> None:
    from dis_os.review_contracts import RoadmapData
    from dis_os.review_validation import missing_plan

    data = plan_data()
    data["resources"][0]["quantity"] = "1.0000"
    data["milestones"][0]["resources"][0]["quantity"] = "1.0001"
    with localcontext() as caller:
        caller.prec = 3
        missing = missing_plan(RoadmapData.model_validate(data))
    assert any("capacity" in issue for issue in missing)


@pytest.mark.parametrize("owner", [None, "TBD", "  ＵＮＫＮＯＷＮ  ", "Unassigned"])
def test_unresolved_accountable_owner_cannot_be_confirmed(
    api: TestClient, owner: str | None
) -> None:
    path, selection, _ = setup(api)
    data = plan_data()
    data["milestones"][0]["owner"] = owner
    saved = draft(api, path, selection, data=data)
    assert any("owner" in issue for issue in saved["missing_information"])
    plan = saved["record"]
    response = api.post(
        path + f"/roadmaps/{plan['id']}/actions",
        headers=headers(),
        json=mutation(
            api,
            path,
            action="confirm",
            risk_hash=plan["risk_hash"],
            acknowledged_risks=True,
            confirmed_option=selection["option"],
        ),
    )
    assert response.status_code == 422
    current = api.get(path + f"/review/records/{plan['id']}", headers=headers()).json()
    assert not current["currently_approved"] and current["current_status"] == "draft"


def test_checkin_whole_second_before_subsecond_creation_is_rejected(
    api: TestClient, configured: tuple[Services, Clock]
) -> None:
    _, clock = configured
    clock.value = NOW + timedelta(microseconds=750000)
    path, selection, _ = setup(api)
    plan = approved(api, path, selection)["plan"]
    values = {
        "milestone": "pilot",
        "status": "in_progress",
        "decision": "hold",
        "event_time": NOW.isoformat(),
        "available_at": NOW.isoformat(),
        "note": "Fictional subsecond-boundary regression",
        "warnings": "None asserted",
        "deviations": "None asserted",
    }
    url = path + f"/roadmaps/{plan['id']}/check-ins"
    rejected = api.post(url, headers=headers(), json=mutation(api, path, data=values))
    assert rejected.status_code == 422 and "after plan creation" in rejected.text
    history = api.get(path + "/review", headers=headers()).json()["history"]
    assert not any(record["kind"] == "milestone_checkin" for record in history)
    clock.value = NOW + timedelta(seconds=2)
    later = (NOW + timedelta(seconds=1)).isoformat()
    accepted = api.post(
        url,
        headers=headers(),
        json=mutation(api, path, data={**values, "event_time": later, "available_at": later}),
    )
    assert accepted.status_code == 201, accepted.text
    saved = accepted.json()["record"]
    assert saved["data"]["event_time"] == later.replace("+00:00", "Z")
    assert datetime.fromisoformat(saved["data"]["event_time"]) >= datetime.fromisoformat(
        plan["freshness"]["created_at"]
    )
    assert saved["freshness"]["created_at"] != saved["data"]["event_time"]
