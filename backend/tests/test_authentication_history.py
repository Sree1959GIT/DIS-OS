"""Retained business authority/history and replay remain separate from signing in."""

from datetime import timedelta
from uuid import uuid4

import pytest

from dis_os.auth_guard import current_actor
from dis_os.auth_routes import COOKIE
from dis_os.case_service import WorkflowError
from dis_os.contracts import Role
from dis_os.sqlite_storage import StorageError
from tests.test_authentication import Harness
from tests.test_authentication import harness as harness


def test_historical_links_synthetic_prohibition_and_acl_after_restart(harness: Harness) -> None:
    h = harness
    cookie = h.login()
    headers = h.headers(cookie)
    case_response = h.client.post(
        "/api/cases",
        headers=headers,
        json={
            "title": "Synthetic historical",
            "question": "Which fictional option?",
            "options": ["A", "B"],
        },
    )
    assert case_response.status_code == 201
    case_id = case_response.json()["id"]
    path = f"/api/cases/{case_id}"
    source_response = h.client.post(
        path + "/sources",
        headers=headers,
        json={
            "title": "Restricted synthetic source",
            "reference": "synthetic:offline-only",
            "kind": "synthetic",
            "consent_reference": "Fictional test only",
            "review_at": (h.time[0] + timedelta(days=1)).isoformat(),
            "expires_at": (h.time[0] + timedelta(days=2)).isoformat(),
            "access_class": "restricted",
        },
    )
    assert source_response.status_code == 201
    source = source_response.json()["record"]
    excerpt_response = h.client.post(
        path + "/excerpts",
        headers=headers,
        json={
            "title": "Exact synthetic excerpt",
            "source_record": {"record_id": source["id"], "version": 1},
            "excerpt": "Fictional sample only",
            "locator": "Fixture paragraph1",
            "access_class": "restricted",
        },
    )
    assert excerpt_response.status_code == 201
    excerpt = excerpt_response.json()["record"]
    link = [{"record_id": excerpt["id"], "version": 1}]
    assumption = h.client.post(
        path + "/claims",
        headers=headers,
        json={"text": "Explicit fictional assumption", "kind": "assumption", "evidence": link},
    )
    assert assumption.status_code == 201
    claim_id = assumption.json()["claim"]["id"]
    factual = h.client.post(
        path + "/claims",
        headers=headers,
        json={"text": "Must never become a fact", "kind": "factual", "evidence": link},
    )
    assert factual.status_code == 422
    assert not excerpt_response.json()["factual_support_eligible"]
    revised = h.client.put(
        path + f"/memory/{source['id']}",
        headers=headers,
        json={
            "expected_version": 1,
            "title": "New wording after capture",
            "reason": "Fictional historical revision",
        },
    )
    assert revised.status_code == 200
    before = h.client.get(path + f"/claims/{claim_id}/evidence/{excerpt['id']}?version=1")
    assert before.status_code == 200, before.text
    assert before.json()["captured_source"]["record"]["version"] == 1
    assert before.json()["current_source_version"] == 2
    h.client.close()
    h.bundle.close()
    replacement = Harness(h.config)
    h.bundle, h.auth, h.client = replacement.bundle, replacement.auth, replacement.client
    h.client.cookies.set(COOKIE, cookie, domain="127.0.0.1", path="/")
    after = h.client.get(path + f"/claims/{claim_id}/evidence/{excerpt['id']}?version=1")
    assert after.json() == before.json()
    h.login("fictional-viewer")
    denied = h.client.get(path + f"/claims/{claim_id}/evidence/{excerpt['id']}?version=1")
    assert denied.status_code == 404
    assert "Fictional sample only" not in denied.text
    assert "Restricted synthetic" not in denied.text
    h.login("fictional-foreign")
    assert h.client.get(path).status_code == 404


def test_postcommit_failure_is_truthful_and_revocation_survives_reopen(harness: Harness) -> None:
    h = harness
    cookie = h.login()

    def fail() -> None:
        raise OSError("injected volatile response failure")

    with pytest.raises(StorageError, match="Write committed"):
        with h.bundle.db.transaction():
            h.auth.logout(cookie)
            h.bundle.db.after_commit(fail)
    assert h.auth.store.sessions.all()[0].revoked
    assert h.auth.store.events.all()[-1].action == "session_revoked"
    h.client.close()
    h.bundle.close()
    replacement = Harness(h.config)
    h.bundle, h.auth, h.client = replacement.bundle, replacement.auth, replacement.client
    with pytest.raises(WorkflowError):
        h.auth.session(cookie)
    # A repeated logout cannot revive the accepted revocation or publish another event.
    count = len(h.auth.store.events.all())
    with pytest.raises(WorkflowError):
        h.auth.logout(cookie)
    assert len(h.auth.store.events.all()) == count


def test_audit_failure_at_business_commit_does_not_accept_an_authenticated_write(
    harness: Harness,
) -> None:
    from unittest.mock import patch

    from dis_os.case_contracts import CaseInput
    from dis_os.case_service import CaseService

    h = harness
    actor = h.auth.principal(h.login())
    owner = current_actor.set(actor)
    try:
        with patch.object(
            h.bundle.audit, "append", side_effect=OSError("required audit unavailable")
        ):
            with pytest.raises(OSError):
                CaseService(h.bundle.cases, h.bundle.audit, lambda: h.time[0]).create_case(
                    actor, CaseInput(title="Must roll back", question="Denied?")
                )
    finally:
        current_actor.reset(owner)
    assert not h.bundle.cases._cases
    assert not tuple(h.bundle.audit.events.values())


def test_multiple_workspace_selection_is_server_resolved(harness: Harness) -> None:
    h = harness
    cookie = h.login()
    session, user = h.auth.session(cookie)
    assert session.membership_id
    member = h.auth.memberships(user.id)[0]
    with pytest.raises(WorkflowError):
        h.auth.switch(cookie, uuid4(), session.id)
    with pytest.raises(WorkflowError):
        h.auth.switch(cookie, member.id, uuid4())
    viewer = h.login("fictional-viewer")
    foreign_member = next(
        m for m in h.auth.store.members.all() if m.user_id != user.id and m.role == Role.STEWARD
    )
    with pytest.raises(WorkflowError):
        h.auth.switch(viewer, foreign_member.id, h.auth.session(viewer)[0].id)
    assert h.auth.view(viewer).active_membership != foreign_member


def test_interrupted_run_reservations_and_idempotent_replay_after_restart(harness: Harness) -> None:
    from dis_os.case_contracts import CaseInput
    from dis_os.case_service import CaseService
    from dis_os.council_contracts import ProposalInput, StartCouncil
    from dis_os.council_service import CouncilService
    from dis_os.quant_service import QuantitativeService

    h = harness
    cookie = h.login()
    actor = h.auth.principal(cookie)
    cases = CaseService(h.bundle.cases, h.bundle.audit, lambda: h.time[0])
    case = cases.create_case(
        actor,
        CaseInput(title="Interrupted fictional work", question="Which option?", options=("A", "B")),
    )
    service = CouncilService(
        cases, QuantitativeService(cases, h.bundle.quantitative), h.bundle.council
    )
    plan = service.propose(
        actor, case.id, ProposalInput(expected_case_version=1, reason="Fictional exact snapshot")
    )
    request = StartCouncil(
        expected_team_version=1,
        approved=True,
        reason="Explicit test approval",
        idempotency_key=uuid4(),
    )
    state, created = service.approve(actor, case.id, plan.id, request)
    assert created
    run_id = state.record.id
    h.client.close()
    h.bundle.close()
    replacement = Harness(h.config)
    h.bundle, h.auth, h.client = replacement.bundle, replacement.auth, replacement.client
    actor = h.auth.principal(cookie)
    cases = CaseService(h.bundle.cases, h.bundle.audit, lambda: h.time[0])
    service = CouncilService(
        cases, QuantitativeService(cases, h.bundle.quantitative), h.bundle.council
    )
    replay, created = service.approve(actor, case.id, plan.id, request)
    assert not created and replay.record.id == run_id
    assert replay.record.status == "failed"
    assert replay.record.verification_status == "interrupted"
    assert replay.record.team == plan
    assert not replay.record.outputs and replay.record.advisor is None
    assert len(h.bundle.council._runs) == 1
    h.auth.logout(cookie)
    with pytest.raises(WorkflowError):
        service.approve(actor, case.id, plan.id, request)
