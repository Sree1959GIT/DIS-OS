import json
from datetime import timedelta
from pathlib import Path
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.adapters import InMemoryAudit
from dis_os.api import Services, create_app
from dis_os.case_service import CaseService
from dis_os.case_store import InMemoryCases
from dis_os.contracts import AuditEvent, Role
from dis_os.quant_contracts import CalculationResult, QuantitativeInput
from dis_os.quant_service import QuantitativeService
from dis_os.quant_store import InMemoryQuantitative
from dis_os.seed import seed_adapters
from tests.conftest import NOW
from tests.test_case_workflows import Clock, canonical, headers, new_case, new_excerpt, new_source
from tests.test_case_workflows import browser_api as browser_api
from tests.test_case_workflows import environment as environment
from tests.test_engines import bayes_data, simulation_data, tree_data, weighted_data


def input_payload(spec: dict[str, Any] | None = None) -> dict[str, Any]:
    return {
        "title": "Fictional scenario",
        "assumption_statement": "All supplied values are explicit fictional assumptions.",
        "assumptions_acknowledged": True,
        "specification": spec or weighted_data(),
        "evidence": [],
        "access_class": "internal",
    }


def create_input(
    client: TestClient, case_id: str, payload: dict[str, Any] | None = None
) -> QuantitativeInput:
    response = client.post(
        f"/api/cases/{case_id}/quantitative-inputs",
        headers=headers(),
        json=payload or input_payload(),
    )
    assert response.status_code == 201, response.text
    return QuantitativeInput.model_validate(response.json())


def calculate_input(
    client: TestClient, case_id: str, record: QuantitativeInput
) -> CalculationResult:
    response = client.post(
        f"/api/cases/{case_id}/calculations",
        headers=headers(),
        json={
            "input": {"record_id": str(record.id), "version": record.version},
            "reason": "Explicit illustrative run",
        },
    )
    assert response.status_code == 201, response.text
    return CalculationResult.model_validate(response.json())


@pytest.mark.parametrize("factory", [weighted_data, tree_data, simulation_data, bayes_data])
def test_all_engines_full_api_lineage_and_rerun(browser_api: TestClient, factory: Any) -> None:
    c = browser_api
    case = new_case(c)
    base = f"/api/cases/{case.id}"
    record = create_input(c, str(case.id), input_payload(factory()))
    result = calculate_input(c, str(case.id), record)
    rerun = calculate_input(c, str(case.id), record)
    assert result.id != rerun.id and result.output == rerun.output
    assert result.reproducibility == rerun.reproducibility
    assert result.input_snapshot == record
    assert (
        result.case_reference.version == case.version and result.case_reference.record_id == case.id
    )
    assert (
        result.input_reference.version == 1
        and result.illustrative
        and not result.factual_support_eligible
    )
    assert record.authority.value == "unverified" and record.consent.basis == "synthetic_demo"
    assert result.input_snapshot.data.assumption_statement
    listing = c.get(f"{base}/calculations", headers=headers("demo-viewer")).json()
    assert len(listing) == 2
    assert c.get(f"{base}/calculations/{result.id}", headers=headers("demo-viewer")).json()[
        "id"
    ] == str(result.id)
    events = c.get(f"{base}/audit", headers=headers("demo-steward")).json()
    event = next(e for e in events if e["id"] == str(result.audit_event_id))
    assert event["resource_id"] == str(result.id) and event["resource_version"] == 1
    assert event["actor_id"] == str(result.actor_id) and event["case_id"] == str(case.id)
    assert (
        event["reason"] == "Explicit illustrative run" and event["policy_version"] == "business-1.2"
    )
    assert c.put(f"{base}/calculations/{result.id}", headers=headers(), json={}).status_code == 405
    assert c.delete(f"{base}/calculations/{result.id}", headers=headers()).status_code == 405


def test_historical_inputs_results_and_captured_evidence_never_rebind(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    base = f"/api/cases/{case.id}"
    source = canonical(c, case, new_source(c, case))
    excerpt = new_excerpt(c, case, source)
    evidence = [{"record_id": str(excerpt.record.id), "version": 1}]
    record = create_input(c, str(case.id), input_payload() | {"evidence": evidence})
    first = calculate_input(c, str(case.id), record)
    changed = weighted_data()
    changed["options"][0]["scores"][0] = "100"
    response = c.put(
        f"{base}/quantitative-inputs/{record.id}",
        headers=headers(),
        json=input_payload(changed)
        | {"expected_version": 1, "reason": "Different explicit rating", "evidence": evidence},
    )
    assert response.status_code == 200, response.text
    revised = QuantitativeInput.model_validate(response.json())
    assert revised.version == 2
    second = calculate_input(c, str(case.id), revised)
    assert first.output.metrics != second.output.metrics
    assert first.input_snapshot.data.specification == record.data.specification
    assert (
        c.get(f"{base}/quantitative-inputs/{record.id}?version=1", headers=headers()).json()[
            "version"
        ]
        == 1
    )
    canonical(c, case, excerpt)
    reread = CalculationResult.model_validate(
        c.get(f"{base}/calculations/{first.id}", headers=headers()).json()
    )
    assert reread == first
    history = c.get(
        f"{base}/calculations/{first.id}/evidence/{excerpt.record.id}?version=1",
        headers=headers("demo-viewer"),
    )
    assert history.status_code == 200
    assert (
        history.json()["excerpt"]["record"]["version"] == 1
        and history.json()["current_excerpt_version"] == 4
    )
    assert history.json()["captured_source"]["record"]["version"] == 4
    assert (
        c.get(
            f"{base}/calculations/{first.id}/evidence/{excerpt.record.id}?version=4",
            headers=headers(),
        ).status_code
        == 404
    )
    assert (
        c.put(
            f"{base}/quantitative-inputs/{record.id}",
            headers=headers(),
            json=input_payload() | {"expected_version": 1, "reason": "Stale"},
        ).status_code
        == 409
    )
    old_rerun = calculate_input(c, str(case.id), record)
    assert old_rerun.output == first.output and old_rerun.id != first.id


@pytest.mark.parametrize("role", list(Role))
@pytest.mark.parametrize("scope", ["foreign", "elsewhere"])
def test_quantitative_tenant_workspace_direct_id_and_case_scope(
    browser_api: TestClient, role: Role, scope: str
) -> None:
    c = browser_api
    case = new_case(c)
    record = create_input(c, str(case.id))
    result = calculate_input(c, str(case.id), record)
    base = f"/api/cases/{case.id}"
    paths = [
        f"{base}/quantitative-inputs",
        f"{base}/quantitative-inputs/{record.id}?version=1",
        f"{base}/calculations",
        f"{base}/calculations/{result.id}",
    ]
    for path in paths:
        denied = c.get(path, headers=headers(f"{scope}-{role}"))
        assert denied.status_code == 404 and "Fictional scenario" not in denied.text
    assert (
        c.post(
            f"{base}/calculations",
            headers=headers(f"{scope}-{role}"),
            json={"input": {"record_id": str(record.id), "version": 1}, "reason": "Wrong scope"},
        ).status_code
        == 404
    )
    other = new_case(c)
    assert (
        c.get(f"/api/cases/{other.id}/calculations/{result.id}", headers=headers()).status_code
        == 404
    )
    assert (
        c.post(
            f"/api/cases/{other.id}/calculations",
            headers=headers(),
            json={"input": {"record_id": str(record.id), "version": 1}, "reason": "Cross case"},
        ).status_code
        == 404
    )


@pytest.mark.parametrize("role", ["viewer", "auditor"])
def test_read_only_roles_cannot_prepare_revise_or_run(browser_api: TestClient, role: str) -> None:
    c = browser_api
    case = new_case(c)
    record = create_input(c, str(case.id))
    base = f"/api/cases/{case.id}"
    h = headers(f"demo-{role}")
    assert c.get(f"{base}/quantitative-inputs", headers=h).status_code == 200
    assert c.post(f"{base}/quantitative-inputs", headers=h, json=input_payload()).status_code == 403
    assert (
        c.put(
            f"{base}/quantitative-inputs/{record.id}",
            headers=h,
            json=input_payload() | {"expected_version": 1, "reason": "No write"},
        ).status_code
        == 403
    )
    assert (
        c.post(
            f"{base}/calculations",
            headers=h,
            json={"input": {"record_id": str(record.id), "version": 1}, "reason": "No run"},
        ).status_code
        == 403
    )


def test_restricted_input_and_evidence_visibility_and_identity_spoofing(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    base = f"/api/cases/{case.id}"
    record = create_input(c, str(case.id), input_payload() | {"access_class": "restricted"})
    result = calculate_input(c, str(case.id), record)
    assert c.get(f"{base}/quantitative-inputs", headers=headers("demo-viewer")).json() == []
    assert c.get(f"{base}/calculations", headers=headers("demo-viewer")).json() == []
    assert (
        c.get(f"{base}/calculations/{result.id}", headers=headers("demo-viewer")).status_code == 404
    )
    assert (
        c.get(
            f"{base}/quantitative-inputs/{record.id}?version=1", headers=headers("demo-viewer")
        ).status_code
        == 404
    )
    for extra in (
        {"tenant_id": str(case.tenant_id)},
        {"role": "steward"},
        {"authority": "authoritative"},
    ):
        assert (
            c.post(
                f"{base}/quantitative-inputs", headers=headers(), json=input_payload() | extra
            ).status_code
            == 422
        )
    restricted_source = new_source(c, case, restricted=True)
    excerpt = new_excerpt(c, case, restricted_source)
    payload = input_payload() | {"evidence": [{"record_id": str(excerpt.record.id), "version": 1}]}
    assert c.post(f"{base}/quantitative-inputs", headers=headers(), json=payload).status_code == 422
    assert (
        c.post(
            f"{base}/quantitative-inputs",
            headers=headers("demo-viewer"),
            json=payload | {"access_class": "restricted"},
        ).status_code
        == 403
    )
    foreign = new_case(c)
    source = new_source(c, foreign)
    ex = new_excerpt(c, foreign, source)
    assert (
        c.post(
            f"{base}/quantitative-inputs",
            headers=headers(),
            json=payload | {"evidence": [{"record_id": str(ex.record.id), "version": 1}]},
        ).status_code
        == 404
    )
    assert (
        c.post(
            f"{base}/calculations",
            json={"input": {"record_id": str(record.id), "version": 1}, "reason": "Anonymous"},
        ).status_code
        == 401
    )


def test_input_validation_declines_missing_acknowledgement_and_inconsistent_units(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    base = f"/api/cases/{case.id}"
    payload = input_payload()
    del payload["assumptions_acknowledged"]
    assert c.post(f"{base}/quantitative-inputs", headers=headers(), json=payload).status_code == 422
    invalid = tree_data()
    invalid["root"]["branches"][1]["node"]["payoff"]["context"]["currency"] = "EUR"
    assert (
        c.post(
            f"{base}/quantitative-inputs", headers=headers(), json=input_payload(invalid)
        ).status_code
        == 422
    )
    assert c.get(f"{base}/quantitative-inputs", headers=headers()).json() == []
    events = c.get(f"{base}/audit", headers=headers("demo-steward")).json()
    assert any(
        e["action"] == "access_denied" and e["reason"] == "Input validation rejected"
        for e in events
    )


def test_calculation_audit_failure_is_atomic_and_duplicate_result_rejected() -> None:
    class FailingAudit(InMemoryAudit):
        fail = True

        def append(self, event: AuditEvent) -> None:
            if event.action == "calculation_run" and self.fail:
                raise RuntimeError("Injected calculation audit failure")
            super().append(event)

    identity, registry, _ = seed_adapters(NOW)
    audit = FailingAudit()
    cases = InMemoryCases(audit)
    quant = InMemoryQuantitative(cases, audit)
    services = Services(identity, registry, audit, lambda: NOW, cases, quant)
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 51020)
    ) as c:
        case = new_case(c)
        record = create_input(c, str(case.id))
        with pytest.raises(RuntimeError, match="Injected"):
            calculate_input(c, str(case.id), record)
        actor = identity.authenticate("demo-steward")
        assert actor is not None
        assert quant.results(actor, case.id) == ()
        audit.fail = False
        result = calculate_input(c, str(case.id), record)
        event = next(e for e in audit.read(actor) if e.id == result.audit_event_id)
        writer = identity.authenticate("demo-analyst")
        assert writer is not None
        before = audit.read(actor)
        with pytest.raises(ValueError, match="append-only"):
            quant.save_result(writer, result, event)
        assert audit.read(actor) == before


def test_review_boundary_and_case_revision_warn_without_rewriting_history(
    browser_api: TestClient, environment: tuple[Services, Clock]
) -> None:
    client = browser_api
    _, clock = environment
    case = new_case(client)
    record = create_input(client, str(case.id))
    original = calculate_input(client, str(case.id), record)
    clock.value = record.freshness.review_at - timedelta(microseconds=1)
    before = calculate_input(client, str(case.id), record)
    assert not any("no longer current" in warning for warning in before.output.warnings)
    clock.value = record.freshness.review_at
    at_boundary = calculate_input(client, str(case.id), record)
    assert any("no longer current" in warning for warning in at_boundary.output.warnings)
    response = client.put(
        f"/api/cases/{case.id}",
        headers=headers(),
        json={
            "title": case.title,
            "question": "A later fictional question",
            "options": list(case.options),
            "constraints": list(case.constraints),
            "expected_version": 1,
            "reason": "Clarify the later case context",
        },
    )
    assert response.status_code == 200
    clock.value = record.freshness.expires_at
    expired = calculate_input(client, str(case.id), record)
    assert expired.output.metrics == original.output.metrics
    assert expired.case_reference.version == 1 and expired.input_snapshot.case_snapshot == case
    assert any("current case is v2" in warning for warning in expired.output.warnings)
    assert not expired.factual_support_eligible and expired.illustrative
    reread = client.get(f"/api/cases/{case.id}/calculations/{original.id}", headers=headers())
    assert CalculationResult.model_validate(reread.json()) == original


def test_legacy_1_0_result_retains_outputs_and_identity_after_corrected_rerun() -> None:
    old = json.loads((Path(__file__).parent / "fixtures/monte-carlo-1.0.json").read_text())[
        "cases"
    ][0]
    identity, registry, audit = seed_adapters(NOW)
    cases = InMemoryCases(audit)
    quant = InMemoryQuantitative(cases, audit)
    case_service = CaseService(cases, audit, lambda: NOW)
    service = QuantitativeService(case_service, quant)
    services = Services(identity, registry, audit, lambda: NOW, cases, quant)
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 51021)
    ) as client:
        case = new_case(client)
        record = create_input(client, str(case.id), input_payload(old["specification"]))
        actor = identity.authenticate("demo-analyst")
        assert actor is not None
        result_id = uuid4()
        event = case_service.event(
            actor,
            "calculation_run",
            case.id,
            result_id,
            1,
            "Retained pre-correction result",
            policy_version="business-1.2",
        )
        legacy = CalculationResult.model_validate(
            {
                "id": result_id,
                "tenant_id": actor.tenant_id,
                "workspace_id": actor.workspace_id,
                "case_id": case.id,
                "created_at": event.occurred_at,
                "actor_id": actor.subject_id,
                "input_reference": {"record_id": record.id, "version": 1},
                "case_reference": {"record_id": case.id, "version": 1},
                "input_snapshot": record,
                "evidence_snapshots": [],
                "reproducibility": old["reproducibility"],
                "output": old["output"],
                "audit_event_id": event.id,
            }
        )
        quant.save_result(actor, legacy, event)
        current = calculate_input(client, str(case.id), record)
        reread = CalculationResult.model_validate(
            client.get(
                f"/api/cases/{case.id}/calculations/{legacy.id}", headers=headers("demo-viewer")
            ).json()
        )
        assert reread == legacy and reread.reproducibility.engine_version == "1.0"
        assert reread.reproducibility.formula_version == "monte_carlo-1.0"
        assert [m.value for m in reread.output.metrics[4:]] == ["-100.000000", "0.000000"]
        assert [m.value for m in current.output.metrics[4:]] == ["0.000000", "0.000000"]
        assert current.id != legacy.id and current.reproducibility.engine_version == "1.1"
        assert current.reproducibility.formula_version == "monte_carlo-1.1"
        assert current.output.metrics[:4] == legacy.output.metrics[:4]
        assert current.output.details == legacy.output.details
        assert (
            current.reproducibility.configuration_sha256
            == legacy.reproducibility.configuration_sha256
        )
        assert service.result(actor, case.id, legacy.id) == legacy
