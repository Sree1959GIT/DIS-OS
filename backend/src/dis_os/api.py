"""Read-only Sprint 0 HTTP boundary and composition root."""

import os
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import datetime
from ipaddress import ip_address
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from starlette.middleware.trustedhost import TrustedHostMiddleware

from dis_os import __version__
from dis_os.contracts import (
    AuditAction,
    AuditEvent,
    ContextRecord,
    HealthResponse,
    Principal,
    RegistryResponse,
    VersionResponse,
    WorkspaceResponse,
    utc_now,
)
from dis_os.policy import can_audit
from dis_os.ports import AuditStore, ContextRegistry, IdentityProvider
from dis_os.seed import seed_adapters


@dataclass(frozen=True)
class Services:
    identity: IdentityProvider
    registry: ContextRegistry
    audit: AuditStore
    clock: Callable[[], datetime] = utc_now


def create_app(services: Services | None = None) -> FastAPI:
    if os.environ.get("DIS_OS_MODE", "local_demo") != "local_demo":
        raise RuntimeError("Sprint 0 supports local_demo mode only")
    if services is None:
        identity_adapter, registry_adapter, audit_adapter = seed_adapters(utc_now())
        services = Services(identity_adapter, registry_adapter, audit_adapter)
    dependencies = services
    app = FastAPI(title="DIS-OS local demo", version=__version__, docs_url=None, redoc_url=None)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "[::1]"])

    @app.middleware("http")
    async def local_only(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        # Do not trust forwarded IP headers. Never deploy this demo behind a proxy.
        try:
            is_local = request.client is not None and ip_address(request.client.host).is_loopback
        except ValueError:
            is_local = False
        origin = request.headers.get("origin")
        allowed_origins = {"http://localhost:5173", "http://127.0.0.1:5173"}
        if not is_local or (origin is not None and origin not in allowed_origins):
            return JSONResponse(status_code=403, content={"detail": "Local demo access only"})
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        return response

    bearer = HTTPBearer(auto_error=False)

    def principal(
        credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    ) -> Principal:
        identity = (
            dependencies.identity.authenticate(credentials.credentials) if credentials else None
        )
        if identity is None:
            raise HTTPException(
                401, "Demo sign-in required", headers={"WWW-Authenticate": "Bearer"}
            )
        return identity

    def record_event(
        actor: Principal,
        action: AuditAction,
        resource_id: UUID | None = None,
        version: int | None = None,
    ) -> None:
        dependencies.audit.append(
            AuditEvent(
                id=uuid4(),
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                actor_id=actor.subject_id,
                occurred_at=dependencies.clock(),
                action=action,
                resource_id=resource_id,
                resource_version=version,
                outcome="denied" if action == "access_denied" else "allowed",
            )
        )

    @app.get("/api/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        return HealthResponse()

    @app.get("/api/version", response_model=VersionResponse)
    def version() -> VersionResponse:
        return VersionResponse(application=__version__)

    @app.get("/api/workspace", response_model=WorkspaceResponse)
    def workspace(actor: Annotated[Principal, Depends(principal)]) -> WorkspaceResponse:
        return WorkspaceResponse(
            tenant_id=actor.tenant_id,
            workspace_id=actor.workspace_id,
            name="Synthetic business workspace",
            role=actor.role,
        )

    @app.get("/api/context-registry", response_model=RegistryResponse)
    def registry(actor: Annotated[Principal, Depends(principal)]) -> RegistryResponse:
        records = dependencies.registry.visible(actor)
        record_event(actor, "registry_read")
        return RegistryResponse(records=records)

    @app.get("/api/context-registry/{record_id}", response_model=ContextRecord)
    def context_record(
        record_id: UUID, actor: Annotated[Principal, Depends(principal)]
    ) -> ContextRecord:
        record = dependencies.registry.get_visible(actor, record_id)
        if record is None:
            record_event(actor, "access_denied", record_id)
            raise HTTPException(404, "Record not found")
        record_event(actor, "record_read", record_id, record.version)
        return record

    @app.get("/api/audit", response_model=tuple[AuditEvent, ...])
    def audit(actor: Annotated[Principal, Depends(principal)]) -> tuple[AuditEvent, ...]:
        if not can_audit(actor):
            record_event(actor, "access_denied")
            raise HTTPException(403, "Audit access requires an auditor or steward")
        record_event(actor, "audit_read")
        return dependencies.audit.read(actor)

    return app
