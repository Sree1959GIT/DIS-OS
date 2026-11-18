"""Option write policy, full accepted capacity and historical correction regressions."""

from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services
from dis_os.case_contracts import DecisionCase
from dis_os.case_service import CaseService
from tests.test_case_workflows import Clock, headers
from tests.test_case_workflows import browser_api as browser_api
from tests.test_case_workflows import environment as environment
from tests.test_council import finished, propose, start
from tests.test_stage4a import adaptive, choose, comparison_data, freeze, prepared


def case_body(options: list[str]) -> dict[str, Any]:
    return {
        "title": "Fictional accepted option capacity",
        "question": "Which fictional alternative should we choose?",
        "options": options,
        "constraints": ["Explicit fictional assumptions only"],
    }


@pytest.mark.parametrize("count", [20, 21, 30])
def test_every_accepted_option_can_be_compared_selected_and_edited(
    browser_api: TestClient, count: int
) -> None:
    c = browser_api
    labels = [f"Alternative {i:02}" for i in range(1, count + 1)]
    response = c.post("/api/cases", headers=headers(), json=case_body(labels))
    assert response.status_code == 201, response.text
    case = DecisionCase.model_validate(response.json())
    plan = propose(c, case.id, adaptive=adaptive("quick"))
    view = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
    assert view["run"]["status"] == "completed", view
    comparison, _ = freeze(c, case, view)
    assert [o["option"] for o in comparison["record"]["data"]["options"]] == labels
    selection = choose(c, case, comparison, option=labels[-1])
    assert selection["record"]["option"] == labels[-1]
    changed = c.put(
        f"/api/cases/{case.id}",
        headers=headers(),
        json={
            **case_body(list(reversed(labels))),
            "expected_version": 1,
            "reason": "Explicit option reordering",
        },
    )
    assert changed.status_code == 200 and changed.json()["options"] == list(reversed(labels))
    old = c.get(
        f"/api/cases/{case.id}/commitments/{selection['summary']['id']}", headers=headers()
    ).json()
    assert old["record"] == selection["record"]
    assert old["comparison"]["snapshot"]["case"]["version"] == 1
    assert old["comparison"]["snapshot"]["case"]["options"] == labels


def test_over_limit_is_refused_at_intake_and_edit_without_a_case_write(
    browser_api: TestClient,
) -> None:
    c = browser_api
    labels = [f"Option {i}" for i in range(31)]
    response = c.post("/api/cases", headers=headers(), json=case_body(labels))
    assert response.status_code == 422
    assert "30" in response.text and c.get("/api/cases", headers=headers()).json() == []
    case, _ = prepared(c, "quick")
    response = c.put(
        f"/api/cases/{case.id}",
        headers=headers(),
        json={**case_body(labels), "expected_version": 1, "reason": "Over-limit edit"},
    )
    assert response.status_code == 422
    assert c.get(f"/api/cases/{case.id}", headers=headers()).json()["case"]["version"] == 1


@pytest.mark.parametrize(
    "labels",
    [
        ["Plan A", "plan a"],
        ["Plan A", "  PLAN   A  "],
        ["Plan A", "Ｐｌａｎ　Ａ"],
        ["Straße", "STRASSE"],
        ["Café", "Cafe\u0301"],
        ["Plan A", "Plan\u2003\tA"],
    ],
)
def test_normalized_duplicates_are_rejected_during_intake_and_edit(
    browser_api: TestClient, labels: list[str]
) -> None:
    c = browser_api
    response = c.post("/api/cases", headers=headers(), json=case_body(labels))
    assert response.status_code == 422
    assert "NFKC" in response.text and "positions 1 and 2" in response.text
    assert c.get("/api/cases", headers=headers()).json() == []
    case, _ = prepared(c, "quick")
    response = c.put(
        f"/api/cases/{case.id}",
        headers=headers(),
        json={**case_body(labels), "expected_version": 1, "reason": "Duplicate edit"},
    )
    assert response.status_code == 422 and "NFKC" in response.text
    assert c.get(f"/api/cases/{case.id}", headers=headers()).json()["case"]["options"] == list(
        case.options
    )


def test_legacy_invalid_labels_have_explicit_versioned_correction_without_history_rewrite(
    browser_api: TestClient, environment: tuple[Services, Clock]
) -> None:
    c = browser_api
    case, run = prepared(c, "quick")
    comparison, _ = freeze(c, case, run)
    selection = choose(c, case, comparison)
    services, clock = environment
    actor = services.identity.authenticate("demo-analyst")
    assert actor and services.cases
    service = CaseService(services.cases, services.audit, clock)
    event = service.event(
        actor,
        "case_updated",
        case.id,
        case.id,
        2,
        "Legacy fixture accepted before normalized validation",
        previous_version=1,
    )
    legacy = case.model_copy(
        update={
            "version": 2,
            "options": ("Original", "original"),
            "audit_event_ids": case.audit_event_ids + (event.id,),
        }
    )
    # Historical contract must remain readable; write DTO validation is separate.
    assert DecisionCase.model_validate(legacy.model_dump()).options == legacy.options
    services.cases.save_case(actor, legacy, event)
    workspace = c.get(f"/api/cases/{case.id}", headers=headers()).json()
    assert any(
        "Edit question, options and constraints" in m and "new case version" in m
        for m in workspace["missing_information"]
    )
    response = c.post(
        f"/api/cases/{case.id}/council/teams",
        headers=headers(),
        json={
            "expected_case_version": 2,
            "adaptive": adaptive("quick"),
            "reason": "Invalid legacy case",
        },
    )
    assert response.status_code == 422 and "correct the labels" in response.text
    corrected = c.put(
        f"/api/cases/{case.id}",
        headers=headers(),
        json={
            **case_body(["Original", "Revised alternative"]),
            "expected_version": 2,
            "reason": "Correct legacy labels explicitly",
        },
    )
    assert corrected.status_code == 200 and corrected.json()["version"] == 3
    current = DecisionCase.model_validate(corrected.json())
    plan = propose(c, current.id, adaptive=adaptive("quick"), expected_case_version=current.version)
    new_run = finished(c, current.id, start(c, current.id, plan)["run"]["id"])
    new_comparison, _ = freeze(c, current, new_run)
    assert new_comparison["record"]["snapshot"]["case"]["version"] == 3
    old = c.get(
        f"/api/cases/{case.id}/commitments/{selection['summary']['id']}", headers=headers()
    ).json()
    assert old["record"] == selection["record"] and old["comparison"] == comparison["record"]


def test_thirty_option_support_does_not_raise_commitment_resource_limits(
    browser_api: TestClient,
) -> None:
    c = browser_api
    labels = [f"Option {i}" for i in range(30)]
    case = DecisionCase.model_validate(
        c.post("/api/cases", headers=headers(), json=case_body(labels)).json()
    )
    plan = propose(c, case.id, adaptive=adaptive("quick"))
    run = finished(c, case.id, start(c, case.id, plan)["run"]["id"])
    data = comparison_data(labels)
    for option in data["options"]:
        for field in (
            "feasibility_reason",
            "resources",
            "dependencies",
            "qualitative_risks",
            "quantitative_limitations",
            "mitigation",
            "residual_risks",
            "missing_information",
        ):
            option[field] = "x" * 500
        option["mitigation_cost"]["explanation"] = "x" * 500
    response = c.post(
        f"/api/cases/{case.id}/comparisons",
        headers=headers(),
        json={
            "expected_case_version": 1,
            "council_run_id": run["run"]["id"],
            "data": data,
            "reason": "Explicitly excessive payload",
            "idempotency_key": str(uuid4()),
        },
    )
    assert response.status_code == 422 and "128000" in response.text
    assert c.get(f"/api/cases/{case.id}/commitments", headers=headers()).json() == []
