"""Protocol replay and real asynchronous authorization ownership regressions."""

import asyncio
import base64
import hashlib
import re
from datetime import timedelta
from urllib.parse import parse_qs, urlsplit
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.auth_guard import current_actor
from dis_os.case_contracts import CaseInput
from dis_os.case_service import CaseService, WorkflowError
from dis_os.council_contracts import ProposalInput, ProviderReply, SpecialistInput, StartCouncil
from dis_os.council_provider import SimulatedSpecialists
from dis_os.council_runtime import CouncilRuntime
from dis_os.council_service import CouncilService
from dis_os.local_auth_fixture import issuer_app
from dis_os.oidc_client import OIDCClient
from dis_os.quant_service import QuantitativeService
from tests.test_authentication import Harness
from tests.test_authentication import harness as harness


def test_issuer_real_code_pkce_replay_and_no_profile_shortcut(harness: Harness) -> None:
    config = harness.config
    issuer = TestClient(
        issuer_app(config),
        base_url=config.issuer,
        client=("127.0.0.1", 9000),
        follow_redirects=False,
    )
    verifier = "v" * 64
    challenge = (
        base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    )

    def code() -> str:
        response = issuer.get(
            "/authorize",
            params={
                "client_id": config.client_id,
                "redirect_uri": config.callback,
                "scope": "openid",
                "response_type": "code",
                "state": "state",
                "nonce": "nonce",
                "code_challenge": challenge,
                "code_challenge_method": "S256",
            },
        )
        assert response.status_code == 200
        assert response.headers["referrer-policy"] == "origin"
        match = re.search('name="ticket" value="([^"]+)"', response.text)
        assert match
        chosen = issuer.post(
            "/authorize",
            data={"ticket": match.group(1), "subject": "fictional-steward"},
            headers={"Origin": config.issuer},
        )
        assert chosen.status_code == 303
        return parse_qs(urlsplit(chosen.headers["location"]).query)["code"][0]

    first = code()
    values = {
        "grant_type": "authorization_code",
        "client_id": config.client_id,
        "redirect_uri": config.callback,
        "code": first,
        "code_verifier": "wrong",
    }
    assert issuer.post("/token", data=values).status_code == 400
    values["code_verifier"] = verifier
    assert issuer.post("/token", data=values).status_code == 400
    values["code"] = code()
    token = issuer.post("/token", data=values)
    assert token.status_code == 200
    assert len(token.json()["id_token"].split(".")) == 3
    assert issuer.post("/token", data=values).status_code == 400
    issuer.close()


def test_browser_bound_state_and_pkce_are_retained_one_use(harness: Harness) -> None:
    service = OIDCClient(harness.auth)
    browser, _ = harness.auth.prelogin("")
    other, _ = harness.auth.prelogin("")

    async def metadata() -> None:
        return None

    from unittest.mock import patch

    with patch.object(service, "metadata", side_effect=metadata):
        url = asyncio.run(service.begin(browser))
    params = parse_qs(urlsplit(url).query)
    transaction = harness.auth.store.logins.all()[0]
    verifier = harness.auth.store.cipher.decrypt(transaction.encrypted_verifier.encode()).decode()
    expected = (
        base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    )
    assert params["code_challenge"] == [expected]
    assert params["code_challenge_method"] == ["S256"]
    assert params["nonce"] == [transaction.nonce]
    for cookie, state in ((other, params["state"][0]), (browser, "forged")):
        with pytest.raises(WorkflowError):
            asyncio.run(service.callback(cookie, state, "unused-code"))
    assert not harness.auth.store.logins.all()[0].consumed
    harness.time[0] += timedelta(minutes=5)
    with pytest.raises(WorkflowError):
        asyncio.run(service.callback(browser, params["state"][0], "unused-code"))


def test_revocation_during_provider_await_interrupts_without_releasing_output(
    harness: Harness,
) -> None:
    h = harness
    cookie = h.login()
    actor = h.auth.principal(cookie)
    cases = CaseService(h.bundle.cases, h.bundle.audit, lambda: h.time[0])
    case = cases.create_case(
        actor, CaseInput(title="Async fictional", question="Which option?", options=("A", "B"))
    )
    quantitative = QuantitativeService(cases, h.bundle.quantitative)
    service = CouncilService(cases, quantitative, h.bundle.council)
    plan = service.propose(
        actor, case.id, ProposalInput(expected_case_version=1, reason="Fictional revocation probe")
    )

    async def run() -> UUID:
        entered, release = asyncio.Event(), asyncio.Event()

        class Waiting(SimulatedSpecialists):
            async def execute(
                self, request: SpecialistInput, cancellation: asyncio.Event
            ) -> ProviderReply:
                entered.set()
                await release.wait()
                return await super().execute(request, cancellation)

        runtime = CouncilRuntime(service, Waiting())
        owner = current_actor.set(actor)
        try:
            started = runtime.start(
                actor,
                case.id,
                plan.id,
                StartCouncil(
                    expected_team_version=1,
                    approved=True,
                    idempotency_key=uuid4(),
                    reason="Approve exact fictional team",
                ),
            )
            await asyncio.wait_for(entered.wait(), 2)
            h.auth.logout(cookie)
            release.set()
            await asyncio.wait_for(asyncio.gather(*tuple(runtime.tasks)), 3)
            return started.run.id
        finally:
            current_actor.reset(owner)
            await runtime.close()

    run_id = asyncio.run(run())
    record = h.bundle.council._runs[run_id].record
    assert record.status == "blocked"
    assert record.verification_status == "interrupted"
    assert record.outputs == () and record.advisor is None
    assert record.finished_at == h.time[0]
    assert h.bundle.council.retained[run_id] == record
    audit = next(
        e for e in h.bundle.audit.events.values() if e.id == record.events[-1].audit_event_id
    )
    assert audit.actor_id == UUID(int=9000)
    assert "accepted writes remain" in (audit.reason or "")


def test_revocation_serializes_before_captured_actor_commit(harness: Harness) -> None:
    from concurrent.futures import ThreadPoolExecutor
    from threading import Event

    h = harness
    cookie = h.login()
    actor = h.auth.principal(cookie)
    captured, revoked = Event(), Event()

    def stale_writer() -> int:
        captured.set()
        assert revoked.wait(2)
        owner = current_actor.set(actor)
        try:
            with pytest.raises(WorkflowError) as error:
                CaseService(h.bundle.cases, h.bundle.audit, lambda: h.time[0]).create_case(
                    actor, CaseInput(title="Must not commit", question="Denied?")
                )
            return error.value.status
        finally:
            current_actor.reset(owner)

    with ThreadPoolExecutor(max_workers=1) as pool:
        future = pool.submit(stale_writer)
        assert captured.wait(2)
        h.auth.logout(cookie)
        revoked.set()
        assert future.result(timeout=3) == 401
    assert not h.bundle.cases._cases
