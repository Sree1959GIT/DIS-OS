"""Local governed workspace and case-workflow composition root."""

import os
import sqlite3
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import datetime
from ipaddress import ip_address
from pathlib import Path
from typing import TYPE_CHECKING, Annotated, Literal
from urllib.parse import urlparse
from uuid import UUID, uuid4

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from starlette.middleware.trustedhost import TrustedHostMiddleware

from dis_os import __version__
from dis_os.auth_config import AuthConfig
from dis_os.auth_guard import current_actor
from dis_os.auth_openapi import IdentityAPI
from dis_os.auth_routes import COOKIE, register_auth_routes
from dis_os.groq_provider import GroqBA, configured_provider
from dis_os.groq_routes import register_groq_routes
from dis_os.groq_service import BusinessAnalyst

if TYPE_CHECKING:
    from dis_os.auth_service import AuthService
from dis_os.case_routes import register_case_routes
from dis_os.case_service import CaseService, WorkflowError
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
    auth: AuthService | None = None
    business_analyst: GroqBA | None = None


def create_app(services: Services | None = None) -> FastAPI:
    mode = os.environ.get("DIS_OS_MODE", "local_demo")
    if mode not in {"local_demo", "local_authenticated"}:
        raise RuntimeError("DIS-OS mode must be local_demo or local_authenticated")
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
    if services is None and mode == "local_authenticated":
        from dis_os.auth_service import AuthService
        from dis_os.auth_storage import AuthStorage

        if os.environ.get("DIS_OS_STORAGE") not in {None, "sqlite"} or os.environ.get(
            "DIS_OS_DATA_PATH"
        ):
            raise RuntimeError(
                "Authenticated storage must come only from its explicit isolated config"
            )
        config_file = os.environ.get("DIS_OS_AUTH_CONFIG")
        if not config_file:
            raise RuntimeError("Explicit fictional authenticated configuration required")
        config = AuthConfig.model_validate_json(Path(config_file).read_text(encoding="utf-8"))
        storage = SQLiteBundle(config.database, authenticated=True)
        try:
            configured_auth = AuthService(AuthStorage(storage.db, config.environment_file), config)
        except BaseException:
            storage.close()
            raise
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
            auth=configured_auth,
        )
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
    auth = dependencies.auth
    schema = 2 if auth else 1
    if auth:
        allowed_origins = {auth.config.origin}

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
            await runtime.close()
            await business_analyst.close()
            if storage:
                storage.close()

    app = IdentityAPI(
        lifespan=lifespan,
        title="DIS-OS local demo",
        version=__version__,
        docs_url=None,
        redoc_url=None,
    )
    app.state.authenticated = auth is not None
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "[::1]"])

    @app.exception_handler(StorageError)
    async def storage_failure(request: Request, error: StorageError) -> JSONResponse:
        return JSONResponse(status_code=503, content={"detail": str(error)})

    async def database_unavailable(request: Request, error: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=503, content={"detail": "Local storage unavailable; access withheld"}
        )

    if auth:
        app.add_exception_handler(sqlite3.Error, database_unavailable)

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
        if auth:
            if any(
                name in request.headers
                for name in (
                    "forwarded",
                    "x-forwarded-proto",
                    "x-forwarded-host",
                    "x-forwarded-for",
                )
            ):
                return JSONResponse(
                    status_code=403,
                    content={"detail": "Proxy headers are not supported in this local fixture"},
                )
            if (
                request.url.scheme != "https"
                or str(request.base_url).rstrip("/") != auth.config.origin
            ):
                return JSONResponse(
                    status_code=403, content={"detail": "Configured local TLS origin required"}
                )
            if request.method not in {"GET", "HEAD", "OPTIONS"} and (
                origin != auth.config.origin
                or request.headers.get("content-type", "").split(";")[0] != "application/json"
            ):
                return JSONResponse(
                    status_code=403, content={"detail": "Same-origin JSON request required"}
                )
        response = await call_next(request)

        def unavailable_release(original: Response) -> JSONResponse:
            accepted = request.method not in {"GET", "HEAD"} and original.status_code < 400
            return JSONResponse(
                status_code=503,
                content={
                    "detail": (
                        "Request accepted; response withheld because current access "
                        "could not be verified. "
                        "Inspect history after recovery before submitting again."
                        if accepted
                        else "Current access unavailable; response withheld. Reload account status."
                    )
                },
                headers={
                    "X-DIS-OS-Outcome": "accepted_response_withheld" if accepted else "withheld"
                },
            )

        verified_cookie = getattr(request.state, "verified_auth_cookie", None)
        if auth and isinstance(verified_cookie, str):
            try:
                auth.revalidate(verified_cookie)
            except WorkflowError as error:
                response = JSONResponse(status_code=error.status, content={"detail": error.detail})
            except StorageError, sqlite3.Error:
                response = unavailable_release(response)
        actor = getattr(request.state, "principal", None)
        if auth and isinstance(actor, Principal):
            try:
                with auth.store.db.lock:
                    actor.ensure_current()
                    if response.status_code < 400:
                        try:
                            auth.touch(request.cookies.get(COOKIE, ""))
                        except StorageError, sqlite3.Error:
                            # Optional idle activity cannot turn an accepted write
                            # into a fictitious failure. No authority/lifetime is
                            # assumed renewed; required audit is never optional.
                            response.headers["X-DIS-OS-Session-Activity"] = "not-confirmed"
            except WorkflowError as error:
                response = JSONResponse(status_code=error.status, content={"detail": error.detail})
            except StorageError, sqlite3.Error:
                response = unavailable_release(response)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; "
            "base-uri 'none'; form-action 'self'"
        )
        response.headers["X-DIS-OS-Identity-Mode"] = "local_authenticated" if auth else "local_demo"
        if auth:
            response.headers["Strict-Transport-Security"] = "max-age=86400"
            response.headers["X-DIS-OS-Session"] = (
                str(actor.auth.session_id)
                if isinstance(actor, Principal) and actor.auth
                else "none"
            )
        response.headers["X-DIS-OS-Storage-Mode"] = dependencies.storage_mode
        response.headers["X-DIS-OS-Storage-Schema"] = (
            str(schema) if dependencies.storage_mode == "sqlite" else "none"
        )
        return response

    bearer = HTTPBearer(auto_error=False)

    async def principal(
        request: Request,
        credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    ) -> Principal:
        if auth:
            if credentials is not None:
                raise HTTPException(
                    401, "Bearer credentials are not accepted in authenticated mode"
                )
            value = request.cookies.get(COOKIE, "")
            identity = auth.principal(value)
            if request.method not in {"GET", "HEAD"}:
                auth.check_csrf(value, request.headers.get("x-dis-os-csrf"))
            request.state.principal = identity
            current_actor.set(identity)
            return identity
        demo_identity = (
            dependencies.identity.authenticate(credentials.credentials) if credentials else None
        )
        if demo_identity is None:
            raise HTTPException(
                401, "Demo sign-in required", headers={"WWW-Authenticate": "Bearer"}
            )
        request.state.principal = demo_identity
        return demo_identity

    def record_event(
        actor: Principal,
        action: AuditAction,
        resource_id: UUID | None = None,
        version: int | None = None,
    ) -> None:
        dependencies.audit.append(
            AuditEvent(
                schema_version="1.1" if actor.auth else "1.0",
                id=uuid4(),
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                actor_id=actor.subject_id,
                actor_context=actor.auth,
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
            mode="local_authenticated" if auth else "local_demo",
            storage_mode=dependencies.storage_mode,
            storage_schema=schema if dependencies.storage_mode == "sqlite" else None,
        )

    @app.get("/api/version", response_model=VersionResponse)
    def version() -> VersionResponse:
        return VersionResponse(application=__version__)

    @app.get("/api/workspace", response_model=WorkspaceResponse)
    def workspace(actor: Annotated[Principal, Depends(principal)]) -> WorkspaceResponse:
        return WorkspaceResponse(
            demo=auth is None,
            tenant_id=actor.tenant_id,
            workspace_id=actor.workspace_id,
            name="Synthetic business workspace",
            role=actor.role,
            storage_mode=dependencies.storage_mode,
            storage_schema=schema if dependencies.storage_mode == "sqlite" else None,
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
    business_analyst = BusinessAnalyst(
        case_service,
        dependencies.business_analyst or configured_provider(),
        storage.db if storage else None,
    )
    app.state.business_analyst = business_analyst
    register_groq_routes(app, business_analyst, principal)
    quant_store = dependencies.quantitative or InMemoryQuantitative(cases, dependencies.audit)
    quantitative = QuantitativeService(case_service, quant_store)
    register_quant_routes(app, quantitative, principal)
    council_store = dependencies.council or InMemoryCouncil(cases, quant_store, dependencies.audit)
    runtime = CouncilRuntime(
        CouncilService(case_service, quantitative, council_store),
        dependencies.specialist_provider or SimulatedSpecialists(),
    )
    register_council_routes(app, runtime, principal)
    business_analyst.slots = runtime.slots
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

    register_auth_routes(app, auth)

    if auth:
        from fastapi.responses import HTMLResponse
        from fastapi.staticfiles import StaticFiles

        assets = Path(__file__).resolve().parents[3] / "frontend" / "dist"
        if assets.is_dir():
            app.mount("/assets", StaticFiles(directory=assets / "assets"), name="assets")

            @app.get("/", include_in_schema=False)
            def auth_page() -> HTMLResponse:
                index = (assets / "index.html").read_text(encoding="utf-8")
                return HTMLResponse(
                    index.replace(
                        "<head>",
                        '<head><meta name="dis-os-identity" content="local_authenticated">',
                    )
                )

    return app
