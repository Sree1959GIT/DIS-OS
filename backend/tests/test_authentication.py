"""Offline negative/fault tests of real authentication boundaries, not UI role labels."""

import asyncio
import sqlite3
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import httpx2
import pytest
from authlib.integrations.httpx_client import AsyncOAuth2Client
from fastapi.testclient import TestClient
from joserfc import jwt
from joserfc.errors import JoseError
from joserfc.jwk import KeySet, RSAKey

from dis_os.api import Services, create_app
from dis_os.auth_config import AuthConfig
from dis_os.auth_contracts import MembershipChange, SecurityEvent, UserChange
from dis_os.auth_guard import current_actor
from dis_os.auth_operations import backup, reconcile
from dis_os.auth_routes import COOKIE
from dis_os.auth_service import IDLE, RECENT, AuthService
from dis_os.auth_storage import AuthStorage
from dis_os.case_contracts import CaseInput
from dis_os.case_service import CaseService, WorkflowError
from dis_os.contracts import Role
from dis_os.local_auth_fixture import prepare
from dis_os.oidc_client import OIDCClient
from dis_os.sqlite_adapters import SQLiteBundle
from dis_os.sqlite_storage import StorageError


def test_real_authlib_public_metadata_requests_and_endpoint_pins(harness: Harness) -> None:
    service = OIDCClient(harness.auth)
    key = RSAKey.generate_key(2048)
    seen: list[str] = []
    corrupt = [False]

    def handle(request: httpx2.Request) -> httpx2.Response:
        assert "Authorization" not in request.headers
        seen.append(request.url.path)
        if request.url.path == "/jwks":
            return httpx2.Response(200, json={"keys": [key.as_dict(private=False)]})
        return httpx2.Response(
            200,
            json={
                "issuer": harness.config.issuer,
                "authorization_endpoint": harness.config.issuer + "/authorize",
                "token_endpoint": "https://attacker.invalid/token"
                if corrupt[0]
                else harness.config.issuer + "/token",
                "jwks_uri": harness.config.issuer + "/jwks",
            },
        )

    def client() -> AsyncOAuth2Client:
        return AsyncOAuth2Client(
            client_id=harness.config.client_id, transport=httpx2.MockTransport(handle)
        )

    with patch.object(service, "client", side_effect=client):
        asyncio.run(service.metadata())
        asyncio.run(service.refresh())
        corrupt[0] = True
        with pytest.raises(WorkflowError, match="incompatible"):
            asyncio.run(service.metadata())
    assert seen == [
        "/.well-known/openid-configuration",
        "/jwks",
        "/.well-known/openid-configuration",
    ]


class Harness:
    def __init__(self, config: AuthConfig) -> None:
        self.config = config
        self.time = [datetime(2026, 12, 1, 12, tzinfo=UTC)]
        self.bundle = SQLiteBundle(config.database, authenticated=True)
        self.auth = AuthService(
            AuthStorage(self.bundle.db, config.environment_file), config, lambda: self.time[0]
        )
        b = self.bundle
        self.app = create_app(
            Services(
                b.identity,
                b.registry,
                b.audit,
                clock=lambda: self.time[0],
                cases=b.cases,
                quantitative=b.quantitative,
                council=b.council,
                decisions=b.decisions,
                reviews=b.reviews,
                evaluations=b.evaluations,
                storage_mode="sqlite",
                auth=self.auth,
            )
        )
        self.client = TestClient(self.app, base_url=config.origin, client=("127.0.0.1", 1234))

    def login(self, subject: str = "fictional-steward") -> str:
        with self.bundle.db.transaction():
            value = self.auth.login(subject)
        self.client.cookies.set(COOKIE, value, domain="127.0.0.1", path="/")
        return value

    def headers(self, cookie: str) -> dict[str, str]:
        return {"Origin": self.config.origin, "X-DIS-OS-CSRF": self.auth.csrf(cookie)}

    def close(self) -> None:
        self.client.close()
        self.bundle.close()


@pytest.fixture
def harness(tmp_path: Path) -> Iterator[Harness]:
    config = AuthConfig.model_validate_json(
        prepare(tmp_path / "fictional auth", 18443, 18444).read_text()
    )
    value = Harness(config)
    try:
        yield value
    finally:
        value.close()


def test_authenticated_realm_no_demo_seed_or_fallback(harness: Harness) -> None:
    h = harness
    assert not h.bundle.registry._records
    assert h.bundle.identity.authenticate("demo-steward") is None
    assert not tuple(h.bundle.audit.events.values())
    assert all(u.id.int not in {100, 101, 102, 103, 200} for u in h.auth.store.users.all())
    assert (
        h.client.get("/api/cases", headers={"Authorization": "Bearer demo-steward"}).status_code
        == 401
    )
    cookie = h.login()
    assert h.client.get("/api/cases").status_code == 200
    assert (
        h.client.get("/api/cases", headers={"Authorization": "Bearer demo-steward"}).status_code
        == 401
    )
    assert (
        cookie
        not in h.bundle.db.connection.execute(
            "SELECT group_concat(payload) FROM identity_records"
        ).fetchone()[0]
    )


@pytest.mark.parametrize("subject", ["unknown", "Fictional-steward", "someone@example.invalid"])
def test_no_first_login_or_email_enrollment(harness: Harness, subject: str) -> None:
    before = h_count(harness)
    with pytest.raises(WorkflowError):
        harness.login(subject)
    assert h_count(harness) == before


def h_count(h: Harness) -> tuple[int, int]:
    return (len(h.auth.store.users.all()), len(h.auth.store.sessions.all()))


@pytest.mark.parametrize("subject", ["fictional-pending", "fictional-manager"])
def test_identity_or_management_does_not_grant_business_access(
    harness: Harness, subject: str
) -> None:
    value = harness.login(subject)
    assert harness.auth.view(value).status == "pending"
    assert harness.client.get("/api/cases").status_code == 403
    assert harness.auth.memberships(harness.auth.session(value)[1].id) == ()


@pytest.mark.parametrize("bad", ["missing_csrf", "wrong_csrf", "foreign_origin", "no_origin"])
def test_mutations_require_synchronizer_and_exact_origin(harness: Harness, bad: str) -> None:
    value = harness.login()
    headers = harness.headers(value)
    if bad == "missing_csrf":
        del headers["X-DIS-OS-CSRF"]
    elif bad == "wrong_csrf":
        headers["X-DIS-OS-CSRF"] = "forged"
    elif bad == "foreign_origin":
        headers["Origin"] = "https://evil.invalid"
    else:
        del headers["Origin"]
    response = harness.client.post(
        "/api/cases",
        json={"title": "Fiction", "question": "Choose?", "options": ["A", "B"]},
        headers=headers,
    )
    assert response.status_code == 403
    assert harness.client.get("/api/cases").json() == []


def test_host_tls_and_content_type_cannot_be_forwarded(harness: Harness) -> None:
    value = harness.login()
    assert (
        harness.client.get("/api/cases", headers={"X-Forwarded-Proto": "https"}).status_code == 403
    )
    assert (
        harness.client.get(
            "http://127.0.0.1:18443/api/cases", headers={"X-Forwarded-Proto": "https"}
        ).status_code
        == 403
    )
    assert harness.client.get("/api/cases", headers={"Host": "127.0.0.1:9999"}).status_code == 403
    assert (
        harness.client.post(
            "/api/auth/logout", content="{}", headers=harness.headers(value)
        ).status_code
        == 403
    )


def test_cookie_attributes_and_no_browser_provider_tokens(harness: Harness) -> None:
    response = harness.client.get("/api/auth/session")
    header = response.headers["set-cookie"]
    for part in ("__Host-dis_os_login=", "HttpOnly", "Secure", "Path=/", "SameSite=lax"):
        assert part in header
    assert "Domain=" not in header
    assert response.json()["status"] == "anonymous"
    assert "access_token" not in response.text
    assert response.headers["cache-control"] == "no-store"


@pytest.mark.parametrize("kind", ["idle", "absolute", "recent"])
def test_session_expiry_equality_and_security_recent_bound(harness: Harness, kind: str) -> None:
    cookie = harness.login()
    if kind == "idle":
        harness.time[0] += IDLE
        with pytest.raises(WorkflowError, match="Session ended"):
            harness.auth.principal(cookie)
    elif kind == "absolute":
        for _ in range(16):
            harness.time[0] += timedelta(minutes=29)
            harness.auth.touch(cookie)
        harness.time[0] = harness.auth.store.sessions.all()[0].absolute_expires
        with pytest.raises(WorkflowError):
            harness.auth.session(cookie)
    else:
        harness.time[0] += RECENT
        with pytest.raises(WorkflowError, match="Recent"):
            harness.auth.logout(cookie, all_sessions=True)
        assert harness.auth.session(cookie)


def test_scope_rotation_logout_all_and_captured_actor(harness: Harness) -> None:
    h = harness
    cookie = h.login()
    actor = h.auth.principal(cookie)
    session, _ = h.auth.session(cookie)
    assert session.membership_id
    new = h.auth.switch(cookie, session.membership_id, session.id)
    assert new != cookie
    with pytest.raises(WorkflowError):
        actor.ensure_current()
    newer = h.login()
    h.auth.logout(new, all_sessions=True)
    for old in (new, newer):
        with pytest.raises(WorkflowError):
            h.auth.session(old)


def test_membership_revocation_and_pending_commit_recheck(harness: Harness) -> None:
    h = harness
    cookie = h.login()
    actor = h.auth.principal(cookie)
    session, user = h.auth.session(cookie)
    member = h.auth.memberships(user.id)[0]
    manager = h.login("fictional-manager")
    changed = h.auth.change_membership(
        manager,
        MembershipChange(
            user_id=user.id,
            tenant_id=member.tenant_id,
            workspace_id=member.workspace_id,
            expected_version=1,
            role=Role.VIEWER,
            enabled=True,
            reason="Fictional downgrade",
        ),
    )
    assert changed.version == 2
    token = current_actor.set(actor)
    try:
        with pytest.raises(WorkflowError):
            CaseService(h.bundle.cases, h.bundle.audit, lambda: h.time[0]).create_case(
                actor, CaseInput(title="Rejected", question="Should be absent?", options=("A", "B"))
            )
    finally:
        current_actor.reset(token)
    assert not h.bundle.cases._cases
    assert h.auth.store.sessions.get(session.id).revoked  # type: ignore[union-attr]
    with pytest.raises(WorkflowError):
        h.auth.change_membership(
            manager,
            MembershipChange(
                user_id=user.id,
                tenant_id=member.tenant_id,
                workspace_id=member.workspace_id,
                expected_version=1,
                role=Role.STEWARD,
                enabled=True,
                reason="Stale change",
            ),
        )


def test_security_audit_failure_rolls_back_login_revocation_and_grant(harness: Harness) -> None:
    h = harness
    cookie = h.login()
    manager = h.login("fictional-manager")
    _, user = h.auth.session(cookie)
    member = h.auth.memberships(user.id)[0]
    before = h.bundle.db.connection.execute("SELECT COUNT(*) FROM identity_records").fetchone()[0]
    with patch.object(
        h.auth.store.events, "save", side_effect=OSError("injected required audit fault")
    ):
        with pytest.raises(OSError):
            h.auth.logout(cookie)
        with pytest.raises(OSError):
            h.login()
        with pytest.raises(OSError):
            h.auth.change_membership(
                manager,
                MembershipChange(
                    user_id=user.id,
                    tenant_id=member.tenant_id,
                    workspace_id=member.workspace_id,
                    expected_version=1,
                    role=Role.VIEWER,
                    enabled=True,
                    reason="Must roll back",
                ),
            )
    assert (
        h.bundle.db.connection.execute("SELECT COUNT(*) FROM identity_records").fetchone()[0]
        == before
    )
    assert h.auth.session(cookie)
    assert h.auth.memberships(user.id)[0] == member


def test_business_audit_attribution_and_role_scope_negatives(harness: Harness) -> None:
    h = harness
    cookie = h.login()
    case = h.client.post(
        "/api/cases",
        headers=h.headers(cookie),
        json={"title": "Fictional scope", "question": "Choose?", "options": ["A", "B"]},
    ).json()
    assert "id" in case
    actor = h.auth.principal(cookie)
    events = h.bundle.audit.read(actor)
    created = next(e for e in events if e.action == "case_created")
    assert created.actor_id == actor.subject_id
    assert created.actor_context == actor.auth
    assert created.actor_id.int not in {100, 101, 102, 103}
    viewer = h.login("fictional-viewer")
    assert h.client.get(f"/api/cases/{case['id']}").status_code == 200
    assert (
        h.client.post(
            "/api/cases", headers=h.headers(viewer), json={"title": "Denied", "question": "Denied?"}
        ).status_code
        == 403
    )
    h.login("fictional-foreign")
    assert h.client.get(f"/api/cases/{case['id']}").status_code == 404
    assert h.client.get("/api/cases").json() == []


def test_backup_quarantine_reconciliation_and_realm_refusal(
    harness: Harness, tmp_path: Path
) -> None:
    h = harness
    cookie = h.login()
    target = tmp_path / "restore auth" / "copy.sqlite3"
    assert backup(h.config.database, target)["integrity"] == "ok"
    with pytest.raises(StorageError):
        SQLiteBundle(target)  # demo cannot open an authenticated store
    copy = SQLiteBundle(target, authenticated=True)
    try:
        with pytest.raises(StorageError, match="quarantined"):
            AuthStorage(copy.db, h.config.environment_file)
    finally:
        copy.close()
    config = h.config.model_copy(
        update={"database": target, "environment_file": tmp_path / "new-key.json"}
    )
    with pytest.raises(StorageError):
        reconcile(config, "wrong", True)
    reconcile(config, "RECONCILE-FICTIONAL-AUTH", True)
    restored = Harness(config)
    try:
        with pytest.raises(WorkflowError):
            restored.auth.session(cookie)
        assert len(restored.auth.store.users.all()) == len(h.auth.store.users.all())
        assert restored.auth.store.events.all()[-1].action == "restore_reconciled"
    finally:
        restored.close()


@pytest.mark.parametrize(
    "mutation",
    ["issuer", "audience", "nonce", "expiry", "future_iat", "azp", "unsigned", "wrong_key"],
)
def test_independent_signed_token_negatives(harness: Harness, mutation: str) -> None:
    service = OIDCClient(harness.auth)
    key = RSAKey.generate_key(2048, parameters={"kid": "fictional-test"})
    service.keys = KeySet.import_key_set({"keys": [key.as_dict(private=False)]})
    import time

    service.key_time = time.monotonic()
    service.last_refresh = time.monotonic()  # a bad key cannot trigger unbounded network refresh
    now = int(harness.time[0].timestamp())
    claims: dict[str, object] = {
        "iss": harness.config.issuer,
        "sub": "fictional-steward",
        "aud": harness.config.client_id,
        "nonce": "nonce",
        "iat": now,
        "exp": now + 60,
        "auth_time": now,
    }
    if mutation == "issuer":
        claims["iss"] = "https://wrong.invalid"
    if mutation == "audience":
        claims["aud"] = "other-client"
    if mutation == "nonce":
        claims["nonce"] = "wrong"
    if mutation == "expiry":
        claims["exp"] = now
    if mutation == "future_iat":
        claims["iat"] = now + 5
    if mutation == "azp":
        claims["azp"] = "other-client"
    encoded = jwt.encode({"alg": "RS256", "kid": key.kid}, claims, key)
    # Confirm independent fixture is accepted before altering the selected boundary.
    if mutation in {"unsigned", "wrong_key"}:
        assert asyncio.run(service.validate(encoded, "nonce"))["sub"] == "fictional-steward"
    if mutation == "unsigned":
        encoded = encoded.rsplit(".", 1)[0] + "."
    if mutation == "wrong_key":
        encoded = jwt.encode({"alg": "RS256", "kid": key.kid}, claims, RSAKey.generate_key(2048))
    with pytest.raises((WorkflowError, JoseError, ValueError)):
        asyncio.run(service.validate(encoded, "nonce"))


def test_restart_preserves_sessions_revocations_and_exact_ids(harness: Harness) -> None:
    h = harness
    cookie = h.login()
    original = h.auth.view(cookie)
    h.client.close()
    h.bundle.close()
    replacement = Harness(h.config)
    h.bundle, h.auth, h.client = replacement.bundle, replacement.auth, replacement.client
    assert h.auth.view(cookie).user_id == original.user_id
    assert h.auth.view(cookie).session_id == original.session_id
    h.auth.logout(cookie)
    h.client.close()
    h.bundle.close()
    replacement = Harness(h.config)
    h.bundle, h.auth, h.client = replacement.bundle, replacement.auth, replacement.client
    with pytest.raises(WorkflowError):
        h.auth.session(cookie)


def test_disabled_account_last_manager_and_self_escalation(harness: Harness) -> None:
    h = harness
    user_cookie = h.login()
    _, user = h.auth.session(user_cookie)
    manager_cookie = h.login("fictional-manager")
    _, manager = h.auth.session(manager_cookie)
    with pytest.raises(WorkflowError):
        h.auth.change_user(
            manager_cookie,
            UserChange(
                user_id=manager.id,
                expected_version=1,
                enabled=False,
                reason="Self disable forbidden",
            ),
        )
    h.auth.change_user(
        manager_cookie,
        UserChange(
            user_id=user.id,
            expected_version=user.version,
            enabled=False,
            reason="Fictional compromise",
        ),
    )
    with pytest.raises(WorkflowError):
        h.auth.session(user_cookie)
    with pytest.raises(WorkflowError):
        h.login()


def test_no_unsafe_authenticated_configuration(tmp_path: Path) -> None:
    config = AuthConfig.model_validate_json(prepare(tmp_path / "setup", 18443, 18444).read_text())
    for patch_values in (
        {"origin": "http://127.0.0.1:18443"},
        {"issuer": "https://external.invalid:443"},
        {"fictional_only": False},
        {"database": "relative.sqlite3"},
    ):
        values = config.model_dump(mode="json") | patch_values
        with pytest.raises(ValueError):
            AuthConfig.model_validate(values)
    # Schema2 never auto-migrates an existing demo file.
    demo = SQLiteBundle(tmp_path / "demo.sqlite3")
    demo.close()
    with pytest.raises(StorageError):
        SQLiteBundle(tmp_path / "demo.sqlite3", authenticated=True)
    with sqlite3.connect(tmp_path / "demo.sqlite3") as db:
        assert db.execute("PRAGMA user_version").fetchone()[0] == 1


def test_authenticated_sqlite_failure_is_redacted_and_required_audit_rolls_back(
    harness: Harness,
) -> None:
    h = harness
    cookie = h.login()
    before = len(h.auth.store.events.all())
    with patch.object(
        h.auth.store.events, "save", side_effect=sqlite3.IntegrityError("private injected detail")
    ):
        response = h.client.post("/api/auth/logout", json={}, headers=h.headers(cookie))
    assert response.status_code == 503
    assert "private injected detail" not in response.text
    assert response.json()["detail"] == "Local storage unavailable; access withheld"
    assert h.auth.session(cookie)
    assert len(h.auth.store.events.all()) == before


def test_membership_write_response_withholds_after_actor_revocation_without_undoing_commit(
    harness: Harness,
) -> None:
    h = harness
    target_cookie = h.login()
    _, user = h.auth.session(target_cookie)
    member = h.auth.memberships(user.id)[0]
    manager = h.login("fictional-manager")
    change = h.auth.change_membership

    def revoke_after_commit(cookie: str, data: MembershipChange) -> object:
        accepted = change(cookie, data)
        h.auth.logout(cookie)
        return accepted

    with patch.object(h.auth, "change_membership", side_effect=revoke_after_commit):
        response = h.client.post(
            "/api/auth/memberships",
            headers=h.headers(manager),
            json={
                "user_id": str(user.id),
                "tenant_id": str(member.tenant_id),
                "workspace_id": str(member.workspace_id),
                "expected_version": 1,
                "role": "viewer",
                "enabled": True,
                "reason": "Fictional current-output probe",
            },
        )
    assert response.status_code == 401
    assert str(user.id) not in response.text and str(member.id) not in response.text
    current = h.auth.store.members.get(member.id)
    assert current and current.version == 2 and current.role == Role.VIEWER
    assert any(
        e.action == "membership_changed" and e.target_id == member.id
        for e in h.auth.store.events.all()
    )
    with pytest.raises(WorkflowError):
        h.auth.session(target_cookie)


def test_openapi_is_lazy_and_matches_actual_authenticated_security(harness: Harness) -> None:
    assert harness.app.openapi_schema is None
    schema = harness.app.openapi()
    assert schema["paths"]["/api/cases"]["get"]["security"] == [{"OpaqueSession": []}]
    assert schema["paths"]["/api/cases"]["post"]["security"] == [
        {"OpaqueSession": [], "SynchronizerCSRF": []}
    ]
    assert schema["paths"]["/api/auth/login"]["post"]["security"] == [
        {"BrowserLoginBinding": [], "SynchronizerCSRF": []}
    ]
    assert "/api/auth/callback" not in schema["paths"]
    assert harness.app.openapi() is schema


def test_rejected_config_never_logs_accidental_credential_values(harness: Harness) -> None:
    marker = "fictional-only-sensitive-input-marker"
    values = harness.config.model_dump(mode="json") | {"client_secret": marker}
    with pytest.raises(ValueError) as error:
        AuthConfig.model_validate(values)
    assert marker not in str(error.value)
    assert "client_secret" in str(error.value)


def test_optional_idle_failure_does_not_misreport_an_accepted_business_write(
    harness: Harness,
) -> None:
    h = harness
    cookie = h.login()
    before = h.auth.session(cookie)[0].last_seen
    with patch.object(
        h.auth, "touch", side_effect=StorageError("Injected optional activity failure")
    ):
        response = h.client.post(
            "/api/cases",
            headers=h.headers(cookie),
            json={"title": "Accepted fictional case", "question": "Which option?"},
        )
    assert response.status_code == 201
    assert response.headers["X-DIS-OS-Session-Activity"] == "not-confirmed"
    assert h.auth.session(cookie)[0].last_seen == before
    assert len(h.bundle.cases._cases) == 1
    assert any(e.action == "case_created" for e in h.bundle.audit.events.values())


def test_postcommit_authorization_storage_outage_withholds_but_reports_acceptance(
    harness: Harness,
) -> None:
    h = harness
    cookie = h.login()
    outage = [False]
    create = CaseService.create_case
    revalidate = h.auth.revalidate

    def verified(value: str) -> None:
        if outage[0]:
            raise sqlite3.OperationalError("Injected release-only storage fault")
        revalidate(value)

    from dis_os.case_contracts import DecisionCase
    from dis_os.contracts import Principal

    def accept_then_outage(service: CaseService, actor: Principal, data: CaseInput) -> DecisionCase:
        result = create(service, actor, data)
        outage[0] = True
        return result

    with (
        patch.object(h.auth, "revalidate", side_effect=verified),
        patch.object(CaseService, "create_case", new=accept_then_outage),
    ):
        response = h.client.post(
            "/api/cases",
            headers=h.headers(cookie),
            json={"title": "Accepted before release outage", "question": "Which option?"},
        )
    assert response.status_code == 503
    assert response.headers["X-DIS-OS-Outcome"] == "accepted_response_withheld"
    assert "Request accepted" in response.json()["detail"]
    assert "Injected release-only" not in response.text
    assert len(h.bundle.cases._cases) == 1
    assert str(next(iter(h.bundle.cases._cases))) not in response.text


@pytest.mark.parametrize("operation", ["membership", "disable"])
def test_administrative_revocation_attributes_initiator_and_affected_session(
    harness: Harness, operation: str
) -> None:
    h = harness
    victim = h.login()
    affected, _ = h.auth.session(victim)
    manager = h.login("fictional-manager")
    initiator, user = h.auth.session(manager)
    if operation == "membership":
        member = h.auth.view(victim).active_membership
        assert member
        h.auth.change_membership(
            manager,
            MembershipChange(
                user_id=member.user_id,
                tenant_id=member.tenant_id,
                workspace_id=member.workspace_id,
                expected_version=member.version,
                role=member.role,
                enabled=False,
                reason="M" * 500,
            ),
        )
    else:
        target = h.auth.store.users.get(affected.user_id)
        assert target
        h.auth.change_user(
            manager,
            UserChange(
                user_id=target.id,
                expected_version=target.version,
                enabled=False,
                reason="M" * 500,
            ),
        )
    event = next(
        e
        for e in h.auth.store.events.all()
        if e.action == "session_revoked" and e.target_id == affected.id
    )
    assert event.actor_id == user.id and event.session_id == initiator.id
    assert event.affected_user_id == affected.user_id
    assert event.affected_session_id == affected.id
    assert event.target_version == affected.version + 1
    assert event.reason == "M" * 500


def test_self_service_and_system_eviction_have_distinct_attribution(harness: Harness) -> None:
    h = harness
    first = h.login()
    target, user = h.auth.session(first)
    for _ in range(5):
        h.login()
    eviction = next(
        e
        for e in h.auth.store.events.all()
        if e.action == "session_revoked" and e.target_id == target.id
    )
    assert eviction.actor_id is None and eviction.session_id is None
    assert eviction.affected_user_id == user.id and eviction.affected_session_id == target.id
    assert "System session-limit eviction" in eviction.reason
    cookie = h.login()
    session, _ = h.auth.session(cookie)
    h.auth.logout(cookie)
    event = next(
        e
        for e in h.auth.store.events.all()
        if e.action == "session_revoked" and e.target_id == session.id
    )
    assert event.actor_id == user.id and event.session_id == session.id
    assert event.affected_session_id == session.id


def test_eviction_required_audit_failure_rolls_back_login(harness: Harness) -> None:
    h = harness
    for _ in range(5):
        h.login()
    before = h.auth.sessions.all(), h.auth.store.events.all()
    original = h.auth.store.events.save

    def fail(event: SecurityEvent) -> None:
        if event.action == "session_revoked":
            raise OSError("required eviction audit fault")
        original(event)

    with patch.object(h.auth.store.events, "save", side_effect=fail):
        with pytest.raises(OSError):
            h.login()
    assert (h.auth.sessions.all(), h.auth.store.events.all()) == before
