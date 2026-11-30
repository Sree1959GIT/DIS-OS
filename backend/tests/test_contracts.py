import json
from dataclasses import replace
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from dis_os.api import Services, create_app
from dis_os.contracts import (
    AuditEvent,
    ContextRecord,
    HealthResponse,
    RegistryResponse,
    VersionResponse,
    WorkspaceResponse,
)
from tests.conftest import auth


@pytest.mark.contract
def test_health_version_and_workspace(client: TestClient) -> None:
    assert HealthResponse.model_validate(client.get("/api/health").json()).status == "ok"
    version = VersionResponse.model_validate(client.get("/api/version").json())
    assert version.application == "0.1.0"
    assert version.memory_schema == "1.0"
    response = client.get("/api/workspace", headers=auth())
    assert response.status_code == 200
    assert WorkspaceResponse.model_validate(response.json()).demo
    assert response.headers["cache-control"] == "no-store"


@pytest.mark.contract
def test_registry_and_audit_response_contracts(client: TestClient) -> None:
    response = client.get("/api/context-registry", headers=auth())
    assert response.status_code == 200
    registry = RegistryResponse.model_validate(response.json())
    assert len(registry.records) == 3
    for record in registry.records:
        assert (
            ContextRecord.model_validate(
                client.get(f"/api/context-registry/{record.id}", headers=auth()).json()
            )
            == record
        )
    response = client.get("/api/audit", headers=auth("auditor"))
    assert response.status_code == 200
    events = [AuditEvent.model_validate(item) for item in response.json()]
    assert events[-1].action == "audit_read"
    assert any(event.action == "record_read" and event.resource_version == 1 for event in events)


@pytest.mark.contract
def test_openapi_matches_reviewed_snapshot(services: Services) -> None:
    expected = json.loads((Path(__file__).parent / "openapi.json").read_text(encoding="utf-8"))
    assert create_app(services).openapi() == expected


@pytest.mark.contract
def test_no_write_workflows_and_invalid_id(client: TestClient) -> None:
    assert client.post("/api/context-registry", headers=auth("steward"), json={}).status_code == 405
    assert client.get("/api/context-registry/not-a-uuid", headers=auth()).status_code == 422
    assert client.get(f"/api/context-registry/{UUID(int=999)}", headers=auth()).status_code == 404


@pytest.mark.contract
def test_api_schema_is_local_without_cdn_backed_documentation(client: TestClient) -> None:
    assert client.get("/openapi.json").status_code == 200
    assert client.get("/docs").status_code == 404
    assert client.get("/redoc").status_code == 404


def test_records_are_immutable_and_extra_fields_are_rejected(services: Services) -> None:
    principal = services.identity.authenticate("demo-viewer")
    assert principal is not None
    record = services.registry.visible(principal)[0]
    field_name = "title"
    with pytest.raises(ValidationError):
        setattr(record, field_name, "Changed")
    payload = record.model_dump()
    payload["hidden_reasoning"] = "not allowed"
    with pytest.raises(ValidationError):
        ContextRecord.model_validate(payload)


@pytest.mark.parametrize("mode,schema", [("memory", "none"), ("sqlite", "1")])
def test_storage_headers_follow_data_response(mode: str, schema: str) -> None:
    from typing import Literal, cast

    from dis_os.contracts import utc_now
    from dis_os.seed import seed_adapters

    identity, registry, audit = seed_adapters(utc_now())
    services = replace(
        Services(identity, registry, audit), storage_mode=cast(Literal["memory", "sqlite"], mode)
    )
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as api:
        for path in ("/api/workspace", "/api/cases", "/api/context-registry"):
            response = api.get(path, headers=auth())
            assert response.status_code == 200
            assert response.headers["X-DIS-OS-Storage-Mode"] == mode
            assert response.headers["X-DIS-OS-Storage-Schema"] == schema
