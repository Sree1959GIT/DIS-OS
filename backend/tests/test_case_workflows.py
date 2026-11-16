from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime, timedelta
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from dis_os.adapters import DemoIdentity, InMemoryAudit
from dis_os.api import Services, create_app
from dis_os.case_contracts import (
    CaseApproval,
    CaseError,
    CaseInput,
    CaseMemory,
    CaseWorkspace,
    ClaimInput,
    ClaimUpdate,
    ClaimView,
    DecisionCase,
    EvidenceReference,
    ExcerptInput,
    MemoryView,
    SourceInput,
)
from dis_os.case_service import CaseService
from dis_os.case_store import InMemoryCases
from dis_os.contracts import AuditEvent, Authority, Lifecycle, Principal, Role
from dis_os.seed import seed_adapters
from tests.conftest import NOW


@dataclass
class Clock:
    value: datetime = NOW

    def __call__(self) -> datetime:
        return self.value


@pytest.fixture
def environment() -> tuple[Services, Clock]:
    identity, registry, audit = seed_adapters(NOW)
    sessions: dict[str, Principal] = {}
    for role in Role:
        principal = identity.authenticate(f"demo-{role}")
        assert principal is not None
        sessions[f"demo-{role}"] = principal
    for name, tenant, workspace in [("foreign", 2, 20), ("elsewhere", 1, 99)]:
        for role in Role:
            sessions[f"{name}-{role}"] = Principal(
                subject_id=uuid4(),
                tenant_id=UUID(int=tenant),
                workspace_id=UUID(int=workspace),
                role=role,
            )
    clock = Clock()
    return Services(DemoIdentity(sessions), registry, audit, clock, InMemoryCases(audit)), clock


@pytest.fixture
def browser_api(environment: tuple[Services, Clock]) -> Iterator[TestClient]:
    with TestClient(
        create_app(environment[0]), base_url="http://localhost", client=("127.0.0.1", 51000)
    ) as client:
        yield client


def headers(token: str = "demo-analyst") -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_claim_wording_preserves_exact_links_and_explicit_replacement_is_audited(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case = new_case(c)
    source = canonical(c, case, new_source(c, case))
    excerpt = new_excerpt(c, case, source)
    original = [{"record_id": str(excerpt.record.id), "version": 1}]
    claim = c.post(
        f"/api/cases/{case.id}/claims",
        headers=headers(),
        json={"text": "An explicit assumption", "kind": "assumption", "evidence": original},
    ).json()["claim"]
    canonical(c, case, excerpt)
    path = f"/api/cases/{case.id}/claims/{claim['id']}"
    wording = {
        "text": "Reworded assumption",
        "kind": "assumption",
        "expected_version": 1,
        "reason": "Wording only",
    }
    revised = c.put(path, headers=headers(), json=wording)
    assert revised.status_code == 200
    assert revised.json()["claim"]["evidence"] == original
    assert c.put(path, headers=headers(), json=wording).status_code == 409
    assert c.get(path, headers=headers()).json()["claim"]["evidence"] == original
    assert (
        c.get(f"/api/cases/{case.id}", headers=headers()).json()["claims"][0]["claim"]["evidence"]
        == original
    )
    replacement = [{"record_id": str(excerpt.record.id), "version": 4}]
    change = {"previous": original, "replacement": replacement}
    explicit = c.put(
        path,
        headers=headers(),
        json=wording
        | {
            "expected_version": 2,
            "reason": "Explicitly select excerpt v4",
            "evidence_change": change,
        },
    )
    assert explicit.status_code == 200
    assert explicit.json()["claim"]["evidence"] == replacement
    events = c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward")).json()
    revisions = [e for e in events if e["action"] == "claim_updated"]
    assert revisions[0]["evidence_change"] is None
    assert revisions[1]["evidence_change"] == change
    assert revisions[1]["previous_version"] == 2 and revisions[1]["resource_version"] == 3
    assert revisions[1]["reason"] == "Explicitly select excerpt v4"
    # Legacy replacement arrays cannot accidentally clear or upgrade links.
    assert (
        c.put(
            path,
            headers=headers(),
            json=wording
            | {
                "expected_version": 3,
                "evidence": [],
            },
        ).status_code
        == 422
    )
    assert (
        c.put(
            path,
            headers=headers(),
            json=wording
            | {
                "expected_version": 3,
                "evidence_change": {"previous": original, "replacement": []},
            },
        ).status_code
        == 409
    )
    assert c.get(path, headers=headers()).json()["claim"]["evidence"] == replacement
    cleared = c.put(
        path,
        headers=headers(),
        json=wording
        | {
            "expected_version": 3,
            "evidence_change": {"previous": replacement, "replacement": []},
        },
    )
    assert cleared.status_code == 200 and cleared.json()["claim"]["evidence"] == []


def test_linked_history_returns_exact_excerpt_and_captured_source(browser_api: TestClient) -> None:
    c = browser_api
    case = new_case(c)
    source = canonical(c, case, new_source(c, case))
    excerpt = new_excerpt(c, case, source)
    claim = c.post(
        f"/api/cases/{case.id}/claims",
        headers=headers(),
        json={
            "text": "Historical assumption",
            "kind": "assumption",
            "evidence": [{"record_id": str(excerpt.record.id), "version": 1}],
        },
    ).json()["claim"]
    canonical(c, case, excerpt)
    transition(c, case, source, "retired")
    path = f"/api/cases/{case.id}/claims/{claim['id']}/evidence/{excerpt.record.id}?version=1"
    response = c.get(path, headers=headers("demo-viewer"))
    assert response.status_code == 200
    data = response.json()
    assert data["excerpt"]["record"]["version"] == 1
    assert data["excerpt"]["record"]["excerpt"] == excerpt.record.excerpt
    assert data["excerpt"]["record"]["source_record"]["version"] == 4
    assert data["captured_source"]["record"]["version"] == 4
    assert (
        data["captured_source"]["record"]["source"]["reference"] == source.record.source.reference
    )
    assert data["current_excerpt_version"] == 4 and data["current_source_version"] == 5
    assert data["excerpt"]["available_transitions"] == []
    assert data["captured_source"]["available_transitions"] == []
    # A claim cannot be used as a handle for inspecting an unlinked version or record.
    assert c.get(path.replace("version=1", "version=4"), headers=headers()).status_code == 404
    assert (
        c.get(
            path.replace(str(excerpt.record.id), str(source.record.id)), headers=headers()
        ).status_code
        == 404
    )
    assert c.get(path).status_code == 401
    for scope in ("foreign", "elsewhere"):
        for role in Role:
            denied = c.get(path, headers=headers(f"{scope}-{role}"))
            assert denied.status_code == 404
            assert excerpt.record.excerpt is not None
            assert excerpt.record.excerpt not in denied.text
            assert source.record.source.reference not in denied.text
    other_case = new_case(c)
    assert (
        c.get(path.replace(str(case.id), str(other_case.id)), headers=headers()).status_code == 404
    )


def test_canonical_retirement_guidance_is_separate_from_expiry(
    browser_api: TestClient,
    environment: tuple[Services, Clock],
) -> None:
    c = browser_api
    case = new_case(c)
    source = canonical(c, case, new_source(c, case))
    assert source.model_dump()["expiry_status"] == "not_due"
    assert source.available_transitions == (Lifecycle.RETIRED,)
    assert "retire" in source.next_action.lower()
    assert "Expiry date has not been reached" not in source.next_action
    viewer = c.get(
        f"/api/cases/{case.id}/memory/{source.record.id}", headers=headers("demo-viewer")
    ).json()
    assert "must review" not in viewer["next_action"]
    environment[1].value = NOW + timedelta(days=10)
    due = c.get(
        f"/api/cases/{case.id}/memory/{source.record.id}", headers=headers("demo-steward")
    ).json()
    assert due["expiry_status"] == "due"
    assert set(due["available_transitions"]) == {"expired", "retired"}


@pytest.mark.parametrize("record_type", ["source", "excerpt"])
def test_invalid_memory_shape_is_rejected_without_mutation(
    browser_api: TestClient, record_type: str
) -> None:
    case = new_case(browser_api)
    source = new_source(browser_api, case)
    record = source if record_type == "source" else new_excerpt(browser_api, case, source)
    path = f"/api/cases/{case.id}/memory/{record.record.id}"
    response = browser_api.put(
        path,
        headers=headers(),
        json={
            "expected_version": 1,
            "reason": "Invalid record shape",
            "title": "Edited title",
            "excerpt": "Cannot turn a source into an excerpt" if record_type == "source" else None,
            "locator": None,
        },
    )
    assert response.status_code == 422
    current = MemoryView.model_validate(browser_api.get(path, headers=headers()).json())
    assert current.record == record.record
    events = browser_api.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward")).json()
    assert any(e["action"] == "access_denied" for e in events)
    assert not any(e["action"] == "memory_updated" for e in events)


def new_case(
    client: TestClient, token: str = "demo-analyst", restricted: bool = False
) -> DecisionCase:
    response = client.post(
        "/api/cases",
        headers=headers(token),
        json={
            "title": "Office expansion",
            "question": "Should we expand the workshop?",
            "options": ["Stay", "Expand"],
            "constraints": ["Stay within the approved budget"],
            "access_class": "restricted" if restricted else "internal",
        },
    )
    assert response.status_code == 201, response.text
    return DecisionCase.model_validate(response.json())


def source_payload(restricted: bool = False) -> dict[str, str]:
    return {
        "title": "Manual capacity note",
        "reference": "https://example.invalid/never-fetched",
        "kind": "human",
        "consent_reference": "Owner permission for demo entry",
        "review_at": (NOW + timedelta(days=7)).isoformat(),
        "expires_at": (NOW + timedelta(days=10)).isoformat(),
        "access_class": "restricted" if restricted else "internal",
    }


def new_source(
    client: TestClient, case: DecisionCase, restricted: bool = False, token: str = "demo-analyst"
) -> MemoryView:
    response = client.post(
        f"/api/cases/{case.id}/sources", headers=headers(token), json=source_payload(restricted)
    )
    assert response.status_code == 201, response.text
    return MemoryView.model_validate(response.json())


def new_excerpt(
    client: TestClient, case: DecisionCase, source: MemoryView, token: str = "demo-analyst"
) -> MemoryView:
    response = client.post(
        f"/api/cases/{case.id}/excerpts",
        headers=headers(token),
        json={
            "title": "Capacity excerpt",
            "source_record": {"record_id": str(source.record.id), "version": source.record.version},
            "excerpt": "Workshop capacity is constrained during the demo period.",
            "locator": "Section 2, paragraph 1",
            "access_class": source.record.access_class,
        },
    )
    assert response.status_code == 201, response.text
    return MemoryView.model_validate(response.json())


def transition(
    client: TestClient,
    case: DecisionCase,
    record: MemoryView,
    target: str,
    token: str = "demo-steward",
) -> MemoryView:
    response = client.post(
        f"/api/cases/{case.id}/memory/{record.record.id}/transitions",
        headers=headers(token),
        json={
            "expected_version": record.record.version,
            "target": target,
            "reason": f"Human reviewed {target} prerequisites",
        },
    )
    assert response.status_code == 200, response.text
    return MemoryView.model_validate(response.json())


def canonical(client: TestClient, case: DecisionCase, record: MemoryView) -> MemoryView:
    for target in ("extracted", "validated", "canonical"):
        record = transition(client, case, record, target)
    return record


def test_complete_case_evidence_claim_review_and_audit(browser_api: TestClient) -> None:
    c = browser_api
    case = new_case(c)
    source = canonical(c, case, new_source(c, case))
    excerpt = canonical(c, case, new_excerpt(c, case, source))
    assert excerpt.record.lifecycle == Lifecycle.CANONICAL
    assert excerpt.record.authority != Authority.AUTHORITATIVE
    assert excerpt.record.approval is not None
    assert excerpt.record.approval.record_version == 4
    assert not excerpt.factual_support_eligible
    evidence = [{"record_id": str(excerpt.record.id), "version": 4}]
    denied = c.post(
        f"/api/cases/{case.id}/claims",
        headers=headers(),
        json={"text": "Expansion is necessary", "kind": "factual", "evidence": evidence},
    )
    assert denied.status_code == 422
    assert "assumption" in denied.json()["detail"]
    response = c.post(
        f"/api/cases/{case.id}/claims",
        headers=headers(),
        json={
            "text": "Expansion may address the constraint",
            "kind": "assumption",
            "evidence": evidence,
        },
    )
    assert response.status_code == 201
    claim = ClaimView.model_validate(response.json())
    assert "Assumption" in claim.display_label and not claim.factual_support_eligible
    revised = c.put(
        f"/api/cases/{case.id}/claims/{claim.claim.id}",
        headers=headers(),
        json={
            "text": "Expansion might help; verify demand first",
            "kind": "assumption",
            "expected_version": 1,
            "reason": "Record uncertainty explicitly",
        },
    )
    assert revised.status_code == 200 and revised.json()["claim"]["version"] == 2
    workspace = CaseWorkspace.model_validate(
        c.get(f"/api/cases/{case.id}", headers=headers()).json()
    )
    assert len(workspace.memory) == 2 and len(workspace.claims) == 1
    assert workspace.missing_information == ()
    audit = c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward"))
    assert audit.status_code == 200
    events = [AuditEvent.model_validate(e) for e in audit.json()]
    reviews = [e for e in events if e.action == "lifecycle_changed"]
    assert len(reviews) == 6
    assert all(
        e.reason and e.actor_id and e.previous_version and e.resource_version for e in reviews
    )
    assert reviews[2].from_lifecycle == Lifecycle.VALIDATED
    assert reviews[2].to_lifecycle == Lifecycle.CANONICAL
    assert all(e.case_id == case.id and e.tenant_id == case.tenant_id for e in events)
    assert any(e.action == "access_denied" for e in events)
    original = MemoryView.model_validate(
        c.get(f"/api/cases/{case.id}/memory/{source.record.id}?version=1", headers=headers()).json()
    )
    assert original.record.lifecycle == Lifecycle.DRAFT and original.record.version == 1
    assert original.available_transitions == ()
    assert len(original.record.audit_event_ids) == 1
    assert all(
        e["case_id"] is None for e in c.get("/api/audit", headers=headers("demo-auditor")).json()
    )


@pytest.mark.parametrize("role", list(Role))
@pytest.mark.parametrize("scope", ["foreign", "elsewhere"])
def test_tenant_workspace_and_direct_id_denials(
    browser_api: TestClient, role: Role, scope: str
) -> None:
    c = browser_api
    victim = new_case(c, f"{scope}-analyst")
    source = new_source(c, victim, token=f"{scope}-analyst")
    attacker = headers(f"demo-{role}") | {"X-Tenant-ID": str(victim.tenant_id), "X-Role": "steward"}
    for path in [
        f"/api/cases/{victim.id}",
        f"/api/cases/{victim.id}/audit",
        f"/api/cases/{victim.id}/memory/{source.record.id}",
    ]:
        assert c.get(path, headers=attacker).status_code == 404
    assert (
        c.post(
            f"/api/cases/{victim.id}/sources", headers=attacker, json=source_payload()
        ).status_code
        == 404
    )
    assert (
        c.post(
            f"/api/cases/{victim.id}/memory/{source.record.id}/transitions",
            headers=attacker,
            json={"expected_version": 1, "target": "extracted", "reason": "Attempt"},
        ).status_code
        == 404
    )
    assert all(
        item["id"] != str(victim.id) for item in c.get("/api/cases", headers=attacker).json()
    )


def test_cross_case_links_versions_and_hidden_resources(browser_api: TestClient) -> None:
    c = browser_api
    first, second = new_case(c), new_case(c)
    source = new_source(c, first)
    excerpt = new_excerpt(c, first, source)
    denied = c.get(f"/api/cases/{second.id}/memory/{source.record.id}", headers=headers())
    missing = c.get(f"/api/cases/{second.id}/memory/{uuid4()}", headers=headers())
    assert denied.status_code == missing.status_code == 404 and denied.json() == missing.json()
    assert (
        c.post(
            f"/api/cases/{second.id}/excerpts",
            headers=headers(),
            json={
                "title": "Bad cross-case excerpt",
                "source_record": {"record_id": str(source.record.id), "version": 1},
                "excerpt": "text",
                "locator": "p1",
            },
        ).status_code
        == 404
    )
    assert (
        c.post(
            f"/api/cases/{second.id}/claims",
            headers=headers(),
            json={
                "text": "Bad cross-case claim",
                "kind": "assumption",
                "evidence": [{"record_id": str(excerpt.record.id), "version": 1}],
            },
        ).status_code
        == 404
    )
    assert (
        c.put(
            f"/api/cases/{second.id}/memory/{source.record.id}",
            headers=headers(),
            json={"title": "Hijack", "expected_version": 1, "reason": "Wrong case"},
        ).status_code
        == 404
    )
    assert (
        c.post(
            f"/api/cases/{first.id}/claims",
            headers=headers(),
            json={
                "text": "Unknown revision",
                "kind": "assumption",
                "evidence": [{"record_id": str(excerpt.record.id), "version": 999}],
            },
        ).status_code
        == 404
    )
    assert (
        c.post(
            f"/api/cases/{first.id}/claims",
            headers=headers(),
            json={
                "text": "Raw source",
                "kind": "assumption",
                "evidence": [{"record_id": str(source.record.id), "version": 1}],
            },
        ).status_code
        == 422
    )


@pytest.mark.parametrize("role", [Role.VIEWER, Role.AUDITOR])
def test_read_only_roles_cannot_write_or_review(browser_api: TestClient, role: Role) -> None:
    c = browser_api
    case = new_case(c)
    record = new_source(c, case)
    h = headers(f"demo-{role}")
    assert c.get(f"/api/cases/{case.id}", headers=h).status_code == 200
    assert (
        c.post("/api/cases", headers=h, json={"title": "Blocked", "question": "Why?"}).status_code
        == 403
    )
    assert (
        c.post(f"/api/cases/{case.id}/sources", headers=h, json=source_payload()).status_code == 403
    )
    assert (
        c.put(
            f"/api/cases/{case.id}/memory/{record.record.id}",
            headers=h,
            json={"title": "Blocked", "expected_version": 1, "reason": "Blocked"},
        ).status_code
        == 403
    )
    assert (
        c.post(
            f"/api/cases/{case.id}/memory/{record.record.id}/transitions",
            headers=h,
            json={"expected_version": 1, "target": "extracted", "reason": "Blocked"},
        ).status_code
        == 403
    )
    assert (
        c.post(
            f"/api/cases/{case.id}/claims",
            headers=h,
            json={"text": "Blocked", "kind": "assumption"},
        ).status_code
        == 403
    )


def test_restricted_case_record_and_claim_access(browser_api: TestClient) -> None:
    c = browser_api
    restricted = new_case(c, restricted=True)
    assert c.get(f"/api/cases/{restricted.id}", headers=headers("demo-viewer")).status_code == 404
    case = new_case(c)
    source = new_source(c, case, restricted=True)
    excerpt = new_excerpt(c, case, source)
    response = c.post(
        f"/api/cases/{case.id}/claims",
        headers=headers(),
        json={
            "text": "Restricted assumption",
            "kind": "assumption",
            "evidence": [{"record_id": str(excerpt.record.id), "version": 1}],
        },
    )
    claim_id = response.json()["claim"]["id"]
    viewer = headers("demo-viewer")
    workspace = c.get(f"/api/cases/{case.id}", headers=viewer).json()
    assert workspace["memory"] == [] and workspace["claims"] == []
    assert c.get(f"/api/cases/{case.id}/claims/{claim_id}", headers=viewer).status_code == 404
    assert (
        c.get(f"/api/cases/{case.id}/memory/{source.record.id}", headers=viewer).status_code == 404
    )
    assert c.get(f"/api/cases/{case.id}/audit", headers=viewer).status_code == 403
    public = new_source(c, case)
    assert (
        c.put(
            f"/api/cases/{case.id}/memory/{public.record.id}",
            headers=headers(),
            json={
                "title": "Unsafe relationship",
                "expected_version": 1,
                "reason": "Would disclose hidden ID",
                "relationships": [
                    {"relation": "supports", "record_id": str(source.record.id), "version": 1}
                ],
            },
        ).status_code
        == 422
    )


def test_transition_matrix_reasons_and_stale_versions(browser_api: TestClient) -> None:
    c = browser_api
    case = new_case(c)
    record = new_source(c, case)
    path = f"/api/cases/{case.id}/memory/{record.record.id}/transitions"
    assert (
        c.post(
            path,
            headers=headers(),
            json={"expected_version": 1, "target": "canonical", "reason": "Skip"},
        ).status_code
        == 422
    )
    assert (
        c.post(
            path,
            headers=headers(),
            json={"expected_version": 1, "target": "extracted", "reason": "  "},
        ).status_code
        == 422
    )
    extracted = transition(c, case, record, "extracted", "demo-analyst")
    assert (
        c.post(
            path,
            headers=headers(),
            json={"expected_version": 2, "target": "validated", "reason": "Not a steward"},
        ).status_code
        == 403
    )
    assert (
        c.post(
            path,
            headers=headers("demo-steward"),
            json={"expected_version": 1, "target": "validated", "reason": "Stale"},
        ).status_code
        == 409
    )
    validated = transition(c, case, extracted, "validated")
    assert (
        c.put(
            f"/api/cases/{case.id}/memory/{record.record.id}",
            headers=headers(),
            json={"title": "Cannot rewrite review", "expected_version": 3, "reason": "Attempt"},
        ).status_code
        == 422
    )
    canonical_record = transition(c, case, validated, "canonical")
    assert canonical_record.record.approval is not None
    assert (
        c.post(
            path,
            headers=headers("demo-steward"),
            json={"expected_version": 4, "target": "expired", "reason": "Too early"},
        ).status_code
        == 422
    )
    retired = transition(c, case, canonical_record, "retired")
    assert retired.record.approval is None and not retired.factual_support_eligible
    assert (
        c.post(
            path,
            headers=headers("demo-steward"),
            json={"expected_version": 5, "target": "canonical", "reason": "Reactivate"},
        ).status_code
        == 422
    )


def test_freshness_expiry_and_parent_version_rules(
    browser_api: TestClient, environment: tuple[Services, Clock]
) -> None:
    c = browser_api
    case = new_case(c)
    source = new_source(c, case)
    excerpt = new_excerpt(c, case, source)
    source = canonical(c, case, source)
    extracted = transition(c, case, excerpt, "extracted")
    assert (
        c.post(
            f"/api/cases/{case.id}/memory/{excerpt.record.id}/transitions",
            headers=headers("demo-steward"),
            json={"expected_version": 2, "target": "validated", "reason": "Parent changed"},
        ).status_code
        == 422
    )
    assert (
        extracted.record.source_record is not None and extracted.record.source_record.version == 1
    )
    current_excerpt = c.get(
        f"/api/cases/{case.id}/memory/{excerpt.record.id}", headers=headers("demo-steward")
    ).json()
    assert "source version changed" in current_excerpt["next_action"]
    clock = environment[1]
    clock.value = NOW + timedelta(days=7)
    view = c.get(f"/api/cases/{case.id}/memory/{source.record.id}", headers=headers()).json()
    assert view["freshness"] == "review_due" and not view["factual_support_eligible"]
    assert (
        c.post(
            f"/api/cases/{case.id}/excerpts",
            headers=headers(),
            json={
                "title": "Stale source",
                "source_record": {"record_id": str(source.record.id), "version": 4},
                "excerpt": "Cannot capture",
                "locator": "p1",
            },
        ).status_code
        == 422
    )
    clock.value = NOW + timedelta(days=10)
    expired = transition(c, case, source, "expired")
    assert expired.freshness == "expired" and not expired.factual_support_eligible
    retired = transition(c, case, expired, "retired")
    assert retired.record.lifecycle == Lifecycle.RETIRED


def test_case_and_record_compare_and_swap(browser_api: TestClient) -> None:
    c = browser_api
    case = new_case(c)
    payload = {
        "title": case.title,
        "question": "Updated question",
        "options": list(case.options),
        "constraints": list(case.constraints),
        "expected_version": 1,
        "reason": "Clarify",
    }
    assert c.put(f"/api/cases/{case.id}", headers=headers(), json=payload).status_code == 200
    assert c.put(f"/api/cases/{case.id}", headers=headers(), json=payload).status_code == 409
    record = new_source(c, case)

    def update(title: str) -> int:
        return c.put(
            f"/api/cases/{case.id}/memory/{record.record.id}",
            headers=headers(),
            json={"title": title, "expected_version": 1, "reason": "Concurrent correction"},
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = list(pool.map(update, ["First revision", "Second revision"]))
    assert sorted(statuses) == [200, 409]
    audit = c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward")).json()
    assert len([e for e in audit if e["action"] == "memory_updated"]) == 1


@pytest.mark.parametrize(
    "field", ["tenant_id", "workspace_id", "allowed_roles", "owner_id", "role"]
)
def test_client_cannot_supply_authorization_fields(browser_api: TestClient, field: str) -> None:
    response = browser_api.post(
        "/api/cases",
        headers=headers(),
        json={"title": "Spoof", "question": "Who grants access?", field: str(uuid4())},
    )
    assert response.status_code == 422


def test_relationships_consent_and_approval_version_binding(browser_api: TestClient) -> None:
    c = browser_api
    case = new_case(c)
    source = new_source(c, case)
    excerpt = new_excerpt(c, case, source)
    response = c.put(
        f"/api/cases/{case.id}/memory/{excerpt.record.id}",
        headers=headers(),
        json={
            "title": "Related excerpt",
            "excerpt": excerpt.record.excerpt,
            "locator": excerpt.record.locator,
            "expected_version": 1,
            "reason": "Record derivation",
            "relationships": [
                {"relation": "derived_from", "record_id": str(source.record.id), "version": 1}
            ],
        },
    )
    assert response.status_code == 200
    revised = MemoryView.model_validate(response.json())
    assert revised.record.relationships[0].version == 1
    assert revised.record.consent.basis == "synthetic_demo"
    assert revised.record.consent.actor_id == source.record.consent.actor_id
    assert not revised.record.consent.external_processing_allowed
    source = canonical(c, case, source)
    payload = source.record.model_dump()
    assert payload["approval"] is not None
    payload["approval"]["record_version"] = 99
    with pytest.raises(ValidationError, match="exact case"):
        CaseMemory.model_validate(payload)


def test_audit_failure_does_not_commit_resource() -> None:
    class FailingAudit(InMemoryAudit):
        def append(self, event: AuditEvent) -> None:
            if event.action == "source_added":
                raise RuntimeError("Injected audit failure")
            super().append(event)

    identity, _, _ = seed_adapters(NOW)
    actor = identity.authenticate("demo-steward")
    assert actor is not None
    audit = FailingAudit()
    store = InMemoryCases(audit)
    service = CaseService(store, audit, lambda: NOW)
    case = service.create_case(actor, CaseInput(title="Atomic", question="Does audit commit?"))
    before = audit.read(actor)
    with pytest.raises(RuntimeError, match="Injected"):
        service.add_source(actor, case.id, SourceInput.model_validate(source_payload()))
    assert store.memories(actor, case.id) == ()
    assert audit.read(actor) == before


@pytest.mark.parametrize(
    "path", ["", "/{case}", "/{case}/audit", "/{case}/memory/{record}", "/{case}/claims/{record}"]
)
def test_case_reads_require_authentication(browser_api: TestClient, path: str) -> None:
    path = path.format(case=uuid4(), record=uuid4())
    assert browser_api.get("/api/cases" + path).status_code == 401


def test_isolated_genuine_evidence_support_and_retirement(
    environment: tuple[Services, Clock],
) -> None:
    services, clock = environment
    assert services.cases is not None
    actor = services.identity.authenticate("demo-steward")
    assert actor is not None
    service = CaseService(services.cases, services.audit, clock)
    case = service.create_case(
        actor, CaseInput(title="Unit-only evidence", question="Is the record current?")
    )
    source = service.add_source(actor, case.id, SourceInput.model_validate(source_payload())).record
    excerpt = service.add_excerpt(
        actor,
        case.id,
        ExcerptInput(
            title="Unit-only excerpt",
            source_record=EvidenceReference(record_id=source.id, version=1),
            excerpt="Owner supplied evidence for isolated policy testing",
            locator="p1",
        ),
    ).record
    # These fixtures are never installed by any HTTP input or shipped seed.
    for record in (source, excerpt):
        payload = record.model_dump()
        payload.update(
            version=2,
            lifecycle="canonical",
            authority="authoritative",
            evidence_strength="documented",
            source={
                "kind": "human",
                "title": "Unit source",
                "reference": "local:verified-unit-source",
            },
            consent={
                "basis": "user_supplied",
                "purpose": "Unit policy verification",
                "reference": "unit-permission",
                "recorded_at": NOW,
                "actor_id": actor.subject_id,
            },
            approval=CaseApproval(
                case_id=case.id,
                record_id=record.id,
                record_version=2,
                approved_by=actor.subject_id,
                approved_at=NOW,
                policy_version="business-1.1",
            ),
        )
        if record.record_type == "excerpt":
            payload["source_record"] = {"record_id": source.id, "version": 2}
        revised = CaseMemory.model_validate(payload)
        event = service.event(actor, "lifecycle_changed", case.id, record.id, 2, "Isolated fixture")
        services.cases.save_memory(actor, revised, event)
    claim = service.add_claim(
        actor,
        case.id,
        ClaimInput(
            text="Unit-supported statement",
            kind="factual",
            evidence=(EvidenceReference(record_id=excerpt.id, version=2),),
        ),
    )
    assert claim.factual_support_eligible
    revised_claim = service.update_claim(
        actor,
        case.id,
        claim.claim.id,
        ClaimUpdate(
            text="Reworded unit-supported statement",
            kind="factual",
            expected_version=1,
            reason="Wording only; retain genuine evidence",
        ),
    )
    assert revised_claim.factual_support_eligible
    assert revised_claim.claim.evidence == claim.claim.evidence
    clock.value = NOW + timedelta(days=7)
    stale = service.get_claim(actor, case.id, claim.claim.id)
    assert not stale.factual_support_eligible and "Assumption" in stale.display_label


@pytest.mark.parametrize("restrict", ["case", "excerpt", "excerpt_historical", "source_current"])
def test_linked_history_denies_restricted_snapshots_without_partial_content(
    browser_api: TestClient,
    environment: tuple[Services, Clock],
    restrict: str,
) -> None:
    c = browser_api
    case = new_case(c, restricted=restrict == "case")
    source = new_source(c, case, restricted=restrict in ("excerpt", "excerpt_historical"))
    excerpt = new_excerpt(c, case, source)
    claim = c.post(
        f"/api/cases/{case.id}/claims",
        headers=headers(),
        json={
            "text": "Protected history",
            "kind": "assumption",
            "evidence": [{"record_id": str(excerpt.record.id), "version": 1}],
        },
    ).json()["claim"]
    if restrict in ("source_current", "excerpt_historical"):
        services, clock = environment
        actor = services.identity.authenticate("demo-steward")
        assert actor is not None and services.cases is not None
        service = CaseService(services.cases, services.audit, clock)
        # Trusted fixtures vary current versus historical ACLs independently.
        # No ACL-change route is introduced by this sprint.
        fixture_record = source.record if restrict == "source_current" else excerpt.record
        changed = CaseMemory.model_validate(
            fixture_record.model_dump()
            | {
                "version": 2,
                "access_class": "restricted" if restrict == "source_current" else "internal",
                "allowed_roles": (Role.STEWARD,) if restrict == "source_current" else tuple(Role),
            }
        )
        services.cases.save_memory(
            actor,
            changed,
            service.event(
                actor,
                "memory_updated",
                case.id,
                fixture_record.id,
                2,
                "Fixture ACL change",
            ),
        )
    path = f"/api/cases/{case.id}/claims/{claim['id']}/evidence/{excerpt.record.id}?version=1"
    response = c.get(path, headers=headers("demo-viewer"))
    assert response.status_code == 404
    assert source.record.source.reference not in response.text
    assert excerpt.record.excerpt is not None and excerpt.record.excerpt not in response.text


def test_claim_replacement_rejects_cross_case_unknown_and_raw_references(
    browser_api: TestClient,
) -> None:
    c = browser_api
    case, foreign_case = new_case(c), new_case(c)
    source = new_source(c, case)
    excerpt = new_excerpt(c, case, source)
    foreign_excerpt = new_excerpt(c, foreign_case, new_source(c, foreign_case))
    original = [{"record_id": str(excerpt.record.id), "version": 1}]
    claim = c.post(
        f"/api/cases/{case.id}/claims",
        headers=headers(),
        json={
            "text": "Keep scoped links",
            "kind": "assumption",
            "evidence": original,
        },
    ).json()["claim"]
    path = f"/api/cases/{case.id}/claims/{claim['id']}"
    for ref, status in [
        ({"record_id": str(foreign_excerpt.record.id), "version": 1}, 404),
        ({"record_id": str(excerpt.record.id), "version": 999}, 404),
        ({"record_id": str(source.record.id), "version": 1}, 422),
    ]:
        payload = {
            "text": "No unsafe replacement",
            "kind": "assumption",
            "reason": "Attempt",
            "expected_version": 1,
            "evidence_change": {"previous": original, "replacement": [ref]},
        }
        assert c.put(path, headers=headers(), json=payload).status_code == status
        for role in ("viewer", "auditor"):
            assert c.put(path, headers=headers(f"demo-{role}"), json=payload).status_code == 403
    assert c.get(path, headers=headers()).json()["claim"]["evidence"] == original


def test_claim_store_rejects_incorrect_evidence_delta(environment: tuple[Services, Clock]) -> None:
    services, clock = environment
    actor = services.identity.authenticate("demo-steward")
    assert actor is not None and services.cases is not None
    service = CaseService(services.cases, services.audit, clock)
    case = service.create_case(
        actor, CaseInput(title="Delta audit", question="Is the audit bound?")
    )
    claim = service.add_claim(
        actor, case.id, ClaimInput(text="Unlinked assumption", kind="assumption")
    ).claim
    # Even a no-op link edit must not claim a fictitious audit delta.
    revised = type(claim).model_validate(claim.model_dump() | {"version": 2, "text": "New wording"})
    from dis_os.contracts import ClaimEvidenceChange

    bad = service.event(
        actor,
        "claim_updated",
        case.id,
        claim.id,
        2,
        "Mismatched delta",
        evidence_change=ClaimEvidenceChange(previous=(), replacement=()),
    )
    before = services.audit.read(actor)
    with pytest.raises(ValueError, match="evidence change"):
        services.cases.save_claim(actor, revised, bad)
    assert services.cases.claim(actor, case.id, claim.id) == claim
    assert services.audit.read(actor) == before


def test_source_creation_time_and_denial_audit_scope(
    browser_api: TestClient, environment: tuple[Services, Clock]
) -> None:
    c = browser_api
    case, other_case = new_case(c), new_case(c)
    source = new_source(c, case)
    environment[1].value = NOW + timedelta(hours=1)
    excerpt = new_excerpt(c, case, source)
    assert excerpt.record.freshness.created_at == environment[1].value
    assert excerpt.record.consent.recorded_at == NOW
    c.post(
        f"/api/cases/{case.id}/memory/{source.record.id}/transitions",
        headers=headers(),
        json={"target": "validated", "expected_version": 1, "reason": "Skip extraction"},
    )
    first_events = c.get(f"/api/cases/{case.id}/audit", headers=headers("demo-steward")).json()
    second_events = c.get(
        f"/api/cases/{other_case.id}/audit", headers=headers("demo-steward")
    ).json()
    assert any(e["action"] == "access_denied" for e in first_events)
    assert all(e["case_id"] == str(other_case.id) for e in second_events)
    assert not any(e["resource_id"] == str(source.record.id) for e in second_events)


@pytest.mark.parametrize(
    "origin", ["https://evil.example", "http://192.0.2.1:15173", "http://localhost:15173/path"]
)
def test_alternate_web_origin_cannot_expand_demo_perimeter(
    monkeypatch: pytest.MonkeyPatch, origin: str
) -> None:
    monkeypatch.setenv("DIS_OS_WEB_ORIGIN", origin)
    with pytest.raises(RuntimeError, match="loopback"):
        create_app()


def test_explicit_loopback_test_origin_and_foreign_origin_denial(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DIS_OS_WEB_ORIGIN", "http://127.0.0.1:15173")
    with TestClient(create_app(), base_url="http://localhost", client=("127.0.0.1", 51001)) as c:
        assert (
            c.get(
                "/api/cases", headers=headers() | {"Origin": "http://127.0.0.1:15173"}
            ).status_code
            == 200
        )
        assert (
            c.get("/api/cases", headers=headers() | {"Origin": "https://evil.example"}).status_code
            == 403
        )


def test_audit_binding_is_required_for_store_commit(environment: tuple[Services, Clock]) -> None:
    services, clock = environment
    assert services.cases is not None
    actor = services.identity.authenticate("demo-steward")
    assert actor is not None
    service = CaseService(services.cases, services.audit, clock)
    case = service.create_case(
        actor, CaseInput(title="Bound event", question="Is the audit event correct?")
    )
    before = services.audit.read(actor)
    revised = DecisionCase.model_validate(case.model_dump() | {"version": 2, "title": "New title"})
    wrong = service.event(actor, "case_updated", uuid4(), case.id, 2, "Wrong case binding")
    with pytest.raises(ValueError, match="does not match"):
        services.cases.save_case(actor, revised, wrong)
    assert services.cases.case(actor, case.id) == case
    assert services.audit.read(actor) == before


def test_published_error_contract_matches_validation_and_policy_failures(
    browser_api: TestClient,
) -> None:
    c = browser_api
    schema = c.get("/openapi.json").json()
    response_schema = schema["paths"]["/api/cases"]["post"]["responses"]["422"]["content"][
        "application/json"
    ]["schema"]
    assert response_schema == {"$ref": "#/components/schemas/CaseError"}
    invalid = c.post("/api/cases", headers=headers(), json={"title": "Missing question"})
    assert invalid.status_code == 422
    assert isinstance(CaseError.model_validate(invalid.json()).detail, tuple)
    forbidden = c.post(
        "/api/cases",
        headers=headers("demo-viewer"),
        json={"title": "Forbidden", "question": "Can I edit?"},
    )
    assert forbidden.status_code == 403
    assert isinstance(CaseError.model_validate(forbidden.json()).detail, str)
    case = new_case(c)
    invalid_claim = c.post(
        f"/api/cases/{case.id}/claims",
        headers=headers(),
        json={"text": "Unsupported", "kind": "factual"},
    )
    assert invalid_claim.status_code == 422
    assert isinstance(CaseError.model_validate(invalid_claim.json()).detail, str)
