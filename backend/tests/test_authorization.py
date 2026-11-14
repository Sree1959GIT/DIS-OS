from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.contracts import Principal, Role
from dis_os.seed import DEMO_TENANT, OTHER_TENANT
from tests.conftest import auth

pytestmark = pytest.mark.authorization


@pytest.mark.parametrize(
    "path", ["workspace", "context-registry", "audit", f"context-registry/{UUID(int=1)}"]
)
@pytest.mark.parametrize(
    "headers", [{}, {"Authorization": "Bearer unknown"}, {"Authorization": "Basic demo-viewer"}]
)
def test_protected_routes_require_identity(
    client: TestClient, path: str, headers: dict[str, str]
) -> None:
    assert client.get(f"/api/{path}", headers=headers).status_code == 401


@pytest.mark.parametrize(
    "role,count", [("viewer", 3), ("analyst", 4), ("steward", 4), ("auditor", 4)]
)
def test_roles_filter_before_return(client: TestClient, role: str, count: int) -> None:
    response = client.get("/api/context-registry", headers=auth(role))
    records = response.json()["records"]
    assert len(records) == count
    assert all(item["tenant_id"] == str(DEMO_TENANT) for item in records)


def test_cross_tenant_and_direct_ids_are_concealed(client: TestClient) -> None:
    response = client.get("/api/context-registry", headers=auth("other-tenant"))
    assert len(response.json()["records"]) == 1
    assert response.json()["records"][0]["tenant_id"] == str(OTHER_TENANT)
    for role, record in [("viewer", 4), ("viewer", 5), ("other-tenant", 1)]:
        denied = client.get(f"/api/context-registry/{UUID(int=record)}", headers=auth(role))
        missing = client.get(f"/api/context-registry/{UUID(int=999)}", headers=auth(role))
        assert denied.status_code == missing.status_code == 404
        assert denied.json() == missing.json()


def test_caller_cannot_override_role_tenant_or_workspace(client: TestClient) -> None:
    headers = auth() | {
        "X-Tenant-ID": str(OTHER_TENANT),
        "X-Role": "steward",
        "X-Workspace-ID": str(UUID(int=20)),
    }
    response = client.get("/api/context-registry?tenant_id=2&role=steward", headers=headers)
    assert len(response.json()["records"]) == 3
    assert all(item["tenant_id"] == str(DEMO_TENANT) for item in response.json()["records"])
    assert client.get("/api/audit", headers=headers).status_code == 403


@pytest.mark.parametrize("role", ["analyst", "steward", "auditor"])
def test_privileged_roles_cannot_read_foreign_tenant_record(client: TestClient, role: str) -> None:
    assert client.get(f"/api/context-registry/{UUID(int=5)}", headers=auth(role)).status_code == 404


@pytest.mark.parametrize("role", list(Role))
def test_wrong_workspace_has_no_role_bypass(services: Services, role: Role) -> None:
    principal = Principal(
        subject_id=UUID(int=999), tenant_id=DEMO_TENANT, workspace_id=UUID(int=999), role=role
    )
    assert services.registry.visible(principal) == ()
    assert services.registry.get_visible(principal, UUID(int=1)) is None
    if role in (Role.STEWARD, Role.AUDITOR):
        assert services.audit.read(principal) == ()
    else:
        with pytest.raises(PermissionError):
            services.audit.read(principal)


@pytest.mark.parametrize("role", ["viewer", "analyst", "other-tenant"])
def test_audit_role_denial_is_logged(client: TestClient, role: str) -> None:
    assert client.get("/api/audit", headers=auth(role)).status_code == 403
    events = client.get("/api/audit", headers=auth("auditor")).json()
    assert all(event["tenant_id"] == str(DEMO_TENANT) for event in events)
    if role != "other-tenant":
        assert events[-2]["action"] == "access_denied"


def test_adapter_also_enforces_workspace_and_audit_access(services: Services) -> None:
    principal = Principal(
        subject_id=UUID(int=300),
        tenant_id=DEMO_TENANT,
        workspace_id=UUID(int=999),
        role=Role.VIEWER,
    )
    assert services.registry.visible(principal) == ()
    assert services.registry.get_visible(principal, UUID(int=1)) is None
    with pytest.raises(PermissionError):
        services.audit.read(principal)


def test_auditor_cannot_read_another_workspace(services: Services) -> None:
    principal = Principal(
        subject_id=UUID(int=301),
        tenant_id=DEMO_TENANT,
        workspace_id=UUID(int=999),
        role=Role.AUDITOR,
    )
    assert services.audit.read(principal) == ()


def test_remote_client_and_untrusted_origin_are_denied(
    services: Services, client: TestClient
) -> None:
    with TestClient(
        create_app(services), base_url="http://localhost", client=("192.0.2.1", 1234)
    ) as remote:
        assert remote.get("/api/health").status_code == 403
        assert remote.get("/api/workspace", headers=auth()).status_code == 403
    assert (
        client.get(
            "/api/workspace", headers=auth() | {"Origin": "https://evil.example"}
        ).status_code
        == 403
    )
    assert client.get("/api/health", headers={"Host": "evil.example"}).status_code == 400


def test_production_mode_fails_closed(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DIS_OS_MODE", "production")
    with pytest.raises(RuntimeError, match="local_demo"):
        create_app()
