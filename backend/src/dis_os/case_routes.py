"""HTTP adapters for the governed case service; no client identity fields."""

from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI, Query, Request
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from dis_os.case_contracts import (
    CaseError,
    CaseInput,
    CaseUpdate,
    CaseWorkspace,
    ClaimInput,
    ClaimUpdate,
    ClaimView,
    DecisionCase,
    ExcerptInput,
    LinkedEvidenceView,
    MemoryUpdate,
    MemoryView,
    SourceInput,
    TransitionInput,
)
from dis_os.case_service import CaseService, WorkflowError
from dis_os.contracts import AuditEvent, Principal


def register_case_routes(
    app: FastAPI,
    service: CaseService,
    authenticate: Callable[..., Principal | Awaitable[Principal]],
) -> None:
    router = APIRouter(
        responses={
            401: {"model": CaseError},
            403: {"model": CaseError},
            404: {"model": CaseError},
            409: {"model": CaseError},
            422: {"model": CaseError},
        }
    )

    @app.exception_handler(RequestValidationError)
    async def input_denied(request: Request, error: RequestValidationError) -> JSONResponse:
        actor = getattr(request.state, "principal", None)
        if request.url.path.startswith(("/api/cases", "/api/advisor")) and isinstance(
            actor, Principal
        ):
            raw_case = request.path_params.get("case_id")
            try:
                case_id = UUID(str(raw_case)) if raw_case else None
            except ValueError:
                case_id = None
            if case_id and service.store.case(actor, case_id) is None:
                case_id = None
            service.audit.append(
                service.event(actor, "access_denied", case_id, reason="Input validation rejected")
            )
        if getattr(app.state, "authenticated", False):
            # Never echo arbitrary submitted fields/credentials in an error body.
            return JSONResponse(
                status_code=422,
                content={
                    "detail": [
                        {"loc": list(e["loc"]), "msg": e["msg"], "type": e["type"]}
                        for e in error.errors()
                    ]
                },
            )
        return await request_validation_exception_handler(request, error)

    @app.exception_handler(WorkflowError)
    async def workflow_error(request: Request, error: WorkflowError) -> JSONResponse:
        return JSONResponse(status_code=error.status, content={"detail": error.detail})

    @router.get("/api/cases", response_model=tuple[DecisionCase, ...])
    def cases(actor: Annotated[Principal, Depends(authenticate)]) -> tuple[DecisionCase, ...]:
        return service.list_cases(actor)

    @router.post("/api/cases", response_model=DecisionCase, status_code=201)
    def create_case(
        data: CaseInput, actor: Annotated[Principal, Depends(authenticate)]
    ) -> DecisionCase:
        return service.create_case(actor, data)

    @router.get("/api/cases/{case_id}", response_model=CaseWorkspace)
    def case_workspace(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> CaseWorkspace:
        return service.workspace(actor, case_id)

    @router.put("/api/cases/{case_id}", response_model=DecisionCase)
    def update_case(
        case_id: UUID, data: CaseUpdate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> DecisionCase:
        return service.update_case(actor, case_id, data)

    @router.post("/api/cases/{case_id}/sources", response_model=MemoryView, status_code=201)
    def source(
        case_id: UUID, data: SourceInput, actor: Annotated[Principal, Depends(authenticate)]
    ) -> MemoryView:
        return service.add_source(actor, case_id, data)

    @router.post("/api/cases/{case_id}/excerpts", response_model=MemoryView, status_code=201)
    def excerpt(
        case_id: UUID, data: ExcerptInput, actor: Annotated[Principal, Depends(authenticate)]
    ) -> MemoryView:
        return service.add_excerpt(actor, case_id, data)

    @router.get("/api/cases/{case_id}/memory/{record_id}", response_model=MemoryView)
    def memory(
        case_id: UUID,
        record_id: UUID,
        actor: Annotated[Principal, Depends(authenticate)],
        version: Annotated[int | None, Query(ge=1)] = None,
    ) -> MemoryView:
        return service.record_view(actor, case_id, record_id, version)

    @router.put("/api/cases/{case_id}/memory/{record_id}", response_model=MemoryView)
    def update_memory(
        case_id: UUID,
        record_id: UUID,
        data: MemoryUpdate,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> MemoryView:
        return service.update_memory(actor, case_id, record_id, data)

    @router.post("/api/cases/{case_id}/memory/{record_id}/transitions", response_model=MemoryView)
    def transition(
        case_id: UUID,
        record_id: UUID,
        data: TransitionInput,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> MemoryView:
        return service.transition(actor, case_id, record_id, data)

    @router.post("/api/cases/{case_id}/claims", response_model=ClaimView, status_code=201)
    def claim(
        case_id: UUID, data: ClaimInput, actor: Annotated[Principal, Depends(authenticate)]
    ) -> ClaimView:
        return service.add_claim(actor, case_id, data)

    @router.get("/api/cases/{case_id}/claims/{claim_id}", response_model=ClaimView)
    def get_claim(
        case_id: UUID, claim_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> ClaimView:
        return service.get_claim(actor, case_id, claim_id)

    @router.put("/api/cases/{case_id}/claims/{claim_id}", response_model=ClaimView)
    def update_claim(
        case_id: UUID,
        claim_id: UUID,
        data: ClaimUpdate,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> ClaimView:
        return service.update_claim(actor, case_id, claim_id, data)

    @router.get(
        "/api/cases/{case_id}/claims/{claim_id}/evidence/{record_id}",
        response_model=LinkedEvidenceView,
    )
    def inspect_evidence(
        case_id: UUID,
        claim_id: UUID,
        record_id: UUID,
        actor: Annotated[Principal, Depends(authenticate)],
        version: Annotated[int, Query(ge=1)],
    ) -> LinkedEvidenceView:
        return service.inspect_linked_evidence(actor, case_id, claim_id, record_id, version)

    @router.get("/api/cases/{case_id}/audit", response_model=tuple[AuditEvent, ...])
    def case_audit(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> tuple[AuditEvent, ...]:
        return service.case_audit(actor, case_id)

    app.include_router(router)
