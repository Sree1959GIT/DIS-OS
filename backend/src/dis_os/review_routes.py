"""Stage4B case-scoped HTTP boundary; no execution, release or backtest routes."""

from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI

from dis_os.case_contracts import CaseError
from dis_os.contracts import Principal
from dis_os.review_contracts import (
    CheckinCreate,
    ObservationCreate,
    ReviewDetail,
    ReviewWorkspace,
    RoadmapActionCreate,
    RoadmapCreate,
)
from dis_os.review_service import ReviewService


def register_review_routes(
    app: FastAPI,
    service: ReviewService,
    authenticate: Callable[..., Principal | Awaitable[Principal]],
) -> None:
    router = APIRouter(
        prefix="/api/cases/{case_id}",
        responses={code: {"model": CaseError} for code in (401, 403, 404, 409, 422)},
    )

    @router.get("/review", response_model=ReviewWorkspace)
    def workspace(
        case_id: UUID,
        actor: Annotated[Principal, Depends(authenticate)],
        record_id: UUID | None = None,
        anchor_id: UUID | None = None,
    ) -> ReviewWorkspace:
        return service.workspace(actor, case_id, record_id, anchor_id)

    @router.get("/review/records/{record_id}", response_model=ReviewDetail)
    def history(
        case_id: UUID, record_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> ReviewDetail:
        return service.detail(actor, case_id, record_id)

    @router.post("/roadmaps", response_model=ReviewDetail, status_code=201)
    def draft(
        case_id: UUID, data: RoadmapCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> ReviewDetail:
        return service.draft(actor, case_id, data)

    @router.post("/roadmaps/{plan_id}/actions", response_model=ReviewDetail, status_code=201)
    def action(
        case_id: UUID,
        plan_id: UUID,
        data: RoadmapActionCreate,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> ReviewDetail:
        return service.action(actor, case_id, plan_id, data)

    @router.post("/roadmaps/{plan_id}/check-ins", response_model=ReviewDetail, status_code=201)
    def checkin(
        case_id: UUID,
        plan_id: UUID,
        data: CheckinCreate,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> ReviewDetail:
        return service.checkin(actor, case_id, plan_id, data)

    @router.post("/observations", response_model=ReviewDetail, status_code=201)
    def observe(
        case_id: UUID, data: ObservationCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> ReviewDetail:
        return service.observe(actor, case_id, data)

    app.include_router(router)
