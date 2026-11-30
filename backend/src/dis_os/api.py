"""Local governed workspace and case-workflow composition root."""

import os
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import datetime
from ipaddress import ip_address
from pathlib import Path
from typing import Annotated, Literal
from urllib.parse import urlparse
from uuid import UUID, uuid4

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from starlette.middleware.trustedhost import TrustedHostMiddleware

from dis_os import __version__
from dis_os.case_routes import register_case_routes
from dis_os.case_service import CaseService
from dis_os.case_store import CaseRepository, InMemoryCases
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
from dis_os.council_provider import SimulatedSpecialists, SpecialistProvider
from dis_os.council_routes import register_council_routes
from dis_os.council_runtime import CouncilRuntime
from dis_os.council_service import CouncilService
from dis_os.council_store import CouncilStore, InMemoryCouncil
from dis_os.decision_routes import register_decision_routes
from dis_os.decision_service import DecisionService
from dis_os.decision_store import DecisionStore, InMemoryDecisions
from dis_os.evaluation_routes import register_evaluation_routes
from dis_os.evaluation_service import EvaluationService
from dis_os.evaluation_store import EvaluationStore, InMemoryEvaluations
from dis_os.policy import can_audit
from dis_os.ports import AuditStore, ContextRegistry, IdentityProvider
from dis_os.quant_routes import register_quant_routes
from dis_os.quant_service import QuantitativeService
from dis_os.quant_store import InMemoryQuantitative, QuantitativeStore
from dis_os.review_routes import register_review_routes
from dis_os.review_service import ReviewService
from dis_os.review_store import InMemoryReviews, ReviewStore
from dis_os.seed import seed_adapters
from dis_os.sqlite_adapters import SQLiteBundle
from dis_os.sqlite_storage import StorageError


@dataclass(frozen=True)
class Services:
    identity: IdentityProvider
    registry: ContextRegistry
    audit: AuditStore
    clock: Callable[[], datetime] = utc_now
    cases: CaseRepository | None = None
    quantitative: QuantitativeStore | None = None
    council: CouncilStore | None = None
    specialist_provider: SpecialistProvider | None = None
    decisions: DecisionStore | None = None
    reviews: ReviewStore | None = None
    evaluations: EvaluationStore | None = None
    storage_mode: Literal["memory", "sqlite"] = "memory"


def create_app(services: Services | None = None) -> FastAPI:
    if os.environ.get("DIS_OS_MODE", "local_demo") != "local_demo":
        raise RuntimeError("DIS-OS supports local_demo mode only")
    allowed_origins = {"http://localhost:5173", "http://127.0.0.1:5173"}
    extra_origin = os.environ.get("DIS_OS_WEB_ORIGIN")
    if extra_origin:
        parsed = urlparse(extra_origin)
        if (
            parsed.scheme != "http"
            or parsed.hostname not in {"localhost", "127.0.0.1", "::1"}
            or parsed.path
            or parsed.query
            or parsed.fragment
            or parsed.username
            or parsed.password
            or parsed.port is None
        ):
            raise RuntimeError(
                "DIS_OS_WEB_ORIGIN must be an exact HTTP loopback origin with a port"
            )
        allowed_origins.add(extra_origin)

    storage: SQLiteBundle | None = None
    if services is None and os.environ.get("DIS_OS_STORAGE", "memory") == "sqlite":
        path = Path(
            os.environ.get(
                "DIS_OS_DATA_PATH",
                str(Path(__file__).resolve().parents[3] / "data" / "dis-os.sqlite3"),
            )
        )
        storage = SQLiteBundle(path)
        services = Services(
            storage.identity,
            storage.registry,
            storage.audit,
            cases=storage.cases,
            quantitative=storage.quantitative,
            council=storage.council,
            decisions=storage.decisions,
            reviews=storage.reviews,
            evaluations=storage.evaluations,
            storage_mode="sqlite",
        )
    elif services is None and os.environ.get("DIS_OS_STORAGE", "memory") != "memory":
        raise RuntimeError("DIS_OS_STORAGE must be memory or sqlite")
    if services is None:
        identity_adapter, registry_adapter, audit_adapter = seed_adapters(utc_now())
        services = Services(identity_adapter, registry_adapter, audit_adapter)
    dependencies = services

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
            await runtime.close()
            if storage:
                storage.close()

    app = FastAPI(
        lifespan=lifespan,
        title="DIS-OS local demo",
        version=__version__,
        docs_url=None,
        redoc_url=None,
    )
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "[::1]"])

    @app.exception_handler(StorageError)
    async def storage_failure(request: Request, error: StorageError) -> JSONResponse:
        return JSONResponse(status_code=503, content={"detail": str(error)})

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
        if not is_local or (origin is not None and origin not in allowed_origins):
            return JSONResponse(status_code=403, content={"detail": "Local demo access only"})
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-DIS-OS-Storage-Mode"] = dependencies.storage_mode
        response.headers["X-DIS-OS-Storage-Schema"] = (
            "1" if dependencies.storage_mode == "sqlite" else "none"
        )
        return response

    bearer = HTTPBearer(auto_error=False)

    def principal(
        request: Request,
        credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    ) -> Principal:
        identity = (
            dependencies.identity.authenticate(credentials.credentials) if credentials else None
        )
        if identity is None:
            raise HTTPException(
                401, "Demo sign-in required", headers={"WWW-Authenticate": "Bearer"}
            )
        request.state.principal = identity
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
        return HealthResponse(
            storage_mode=dependencies.storage_mode,
            storage_schema=1 if dependencies.storage_mode == "sqlite" else None,
        )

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
            storage_mode=dependencies.storage_mode,
            storage_schema=1 if dependencies.storage_mode == "sqlite" else None,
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
        return tuple(event for event in dependencies.audit.read(actor) if event.case_id is None)

    cases = dependencies.cases or InMemoryCases(dependencies.audit)
    case_service = CaseService(cases, dependencies.audit, dependencies.clock)
    register_case_routes(app, case_service, principal)
    quant_store = dependencies.quantitative or InMemoryQuantitative(cases, dependencies.audit)
    quantitative = QuantitativeService(case_service, quant_store)
    register_quant_routes(app, quantitative, principal)
    council_store = dependencies.council or InMemoryCouncil(cases, quant_store, dependencies.audit)
    runtime = CouncilRuntime(
        CouncilService(case_service, quantitative, council_store),
        dependencies.specialist_provider or SimulatedSpecialists(),
    )
    register_council_routes(app, runtime, principal)
    decisions = dependencies.decisions or InMemoryDecisions(council_store, dependencies.audit)
    decision_service = DecisionService(runtime.service, decisions)
    register_decision_routes(app, decision_service, principal)
    reviews = dependencies.reviews or InMemoryReviews(decisions, dependencies.audit)
    review_service = ReviewService(decision_service, reviews)
    register_review_routes(app, review_service, principal)
    evaluation_store = dependencies.evaluations or InMemoryEvaluations(reviews, dependencies.audit)
    evaluations = EvaluationService(review_service, evaluation_store)
    register_evaluation_routes(app, evaluations, principal)
    runtime.service.configuration = evaluations.current_configuration
    runtime.service.configuration_transaction = evaluation_store.transaction
    runtime.service.validate_configuration = evaluations.validate_configuration

    return app
