"""Intent is explicit user context, versioned with its case; never evidence."""

from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from dis_os.sqlite_adapters import SQLiteBundle
from tests.test_case_workflows import Clock, headers
from tests.test_case_workflows import browser_api as browser_api
from tests.test_case_workflows import environment as environment
from tests.test_sqlite_storage import client as sqlite_client


def payload() -> dict[str, Any]:
    return {
        "title": "Fictional overseas office",
        "question": "Should the fictional studio open an office or serve remotely?",
        "options": ["Office", "Remote", "Defer"],
        "constraints": ["Protect existing capacity"],
        "intent": {
            "schema_version": "intent-1.0",
            "decision_domain": "business",
            "desired_outcome": "Learn demand without overstretching",
            "timing": "Review a fictional pilot in three months",
            "uncertainties": ["Demand is unknown"],
            "assumptions": ["A colleague could lead a pilot"],
        },
    }


def test_intent_correctable_with_exact_approved_snapshot_and_no_automatic_work(
    browser_api: TestClient,
) -> None:
    c = browser_api
    data = payload()
    created = c.post("/api/cases", headers=headers(), json=data)
    assert created.status_code == 201
    case = created.json()
    base = f"/api/cases/{case['id']}"
    assert case["intent"] == data["intent"]
    assert c.get(base + "/council/runs", headers=headers()).json() == []
    team = c.post(
        base + "/council/teams",
        headers=headers(),
        json={"expected_case_version": 1, "reason": "Explicit fictional proposal"},
    )
    assert team.status_code == 201, team.text
    assert team.json()["snapshot"]["case"]["intent"] == data["intent"]
    assert c.get(base + "/council/runs", headers=headers()).json() == []
    change = {**data, "expected_version": 1, "reason": "Correct my understood goal"}
    change["intent"] = {**data["intent"], "desired_outcome": "A different explicit goal"}
    updated = c.put(base, headers=headers(), json=change)
    assert updated.status_code == 200
    assert updated.json()["version"] == 2
    assert updated.json()["intent"]["desired_outcome"] == "A different explicit goal"
    retained = c.get(base + "/council/teams", headers=headers()).json()
    assert retained[0]["snapshot"]["case"]["intent"] == data["intent"]
    assert retained[0]["snapshot"]["case"]["version"] == 1
    # Legacy clients that do not know this field cannot silently discard it.
    change.pop("intent")
    change["expected_version"] = 2
    assert c.put(base, headers=headers(), json=change).json()["intent"] == updated.json()["intent"]
    assert c.put(base, headers=headers(), json=change).status_code == 409


@pytest.mark.parametrize("role", ["viewer", "auditor"])
def test_intent_uses_existing_write_authorization(browser_api: TestClient, role: str) -> None:
    assert (
        browser_api.post("/api/cases", headers=headers(f"demo-{role}"), json=payload()).status_code
        == 403
    )


def test_intake_scope_and_restricted_history(browser_api: TestClient) -> None:
    c = browser_api
    data = payload() | {"access_class": "restricted"}
    case = c.post("/api/cases", headers=headers(), json=data).json()
    for token in ("foreign-analyst", "elsewhere-analyst", "demo-viewer"):
        response = c.get(f"/api/cases/{case['id']}", headers=headers(token))
        assert response.status_code == 404
        assert "Learn demand" not in response.text


@pytest.mark.parametrize(
    "change",
    [
        {"decision_domain": "legal"},
        {"desired_outcome": " "},
        {"assumptions": ["x"] * 11},
        {"uncertainties": ["x" * 501]},
        {"authority": "authoritative"},
    ],
)
def test_intent_rejects_unapproved_domain_or_invalid_context(
    browser_api: TestClient, change: dict[str, Any]
) -> None:
    data = payload()
    data["intent"].update(change)
    assert browser_api.post("/api/cases", headers=headers(), json=data).status_code == 422
    assert browser_api.get("/api/cases", headers=headers()).json() == []


def test_intent_survives_sqlite_reopen_without_reattributing_or_rewriting(tmp_path: Path) -> None:
    path = tmp_path / "fictional-intent.sqlite"
    bundle = SQLiteBundle(path)
    data = payload()
    with sqlite_client(bundle, Clock()) as c:
        original = c.post("/api/cases", headers=headers(), json=data).json()
    bundle.close()
    bundle = SQLiteBundle(path)
    try:
        with sqlite_client(bundle, Clock()) as c:
            saved = c.get(f"/api/cases/{original['id']}", headers=headers()).json()["case"]
            assert saved == original
            assert saved["intent"] == data["intent"]
            audit = c.get(
                f"/api/cases/{original['id']}/audit", headers=headers("demo-steward")
            ).json()
            created = [event for event in audit if event["action"] == "case_created"]
            assert len(created) == 1
            assert created[0]["resource_version"] == 1
            assert created[0]["actor_id"] == original["owner_id"]
    finally:
        bundle.close()
