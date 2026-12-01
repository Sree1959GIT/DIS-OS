"""Case-scoped Stage 4A HTTP boundaries. No update/delete or later-stage endpoints."""

from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI

from dis_os.case_contracts import CaseError
from dis_os.contracts import Principal
from dis_os.decision_contracts import (
    CommitmentSummary,
    CommitmentView,
    ComparisonCreate,
    ForecastCreate,
    SelectionCreate,
)
from dis_os.decision_service import DecisionService


def register_decision_routes(
    app: FastAPI,
    service: DecisionService,
    authenticate: Callable[..., Principal | Awaitable[Principal]],
) -> None:
    router = APIRouter(
        prefix="/api/cases/{case_id}",
        responses={code: {"model": CaseError} for code in (401, 403, 404, 409, 422)},
    )

    @router.get("/commitments", response_model=tuple[CommitmentSummary, ...])
    def history(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> tuple[CommitmentSummary, ...]:
        return service.history(actor, case_id)

    @router.get("/commitments/{record_id}", response_model=CommitmentView)
    def inspect(
        case_id: UUID, record_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> CommitmentView:
        return service.view(actor, case_id, record_id)

    @router.post("/comparisons", response_model=CommitmentView, status_code=201)
    def comparison(
        case_id: UUID, data: ComparisonCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> CommitmentView:
        return service.save_comparison(actor, case_id, data)

    @router.post(
        "/comparisons/{comparison_id}/selections", response_model=CommitmentView, status_code=201
    )
    def select(
        case_id: UUID,
        comparison_id: UUID,
        data: SelectionCreate,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> CommitmentView:
        return service.select(actor, case_id, comparison_id, data)

    @router.post(
        "/selections/{selection_id}/forecasts", response_model=CommitmentView, status_code=201
    )
    def forecast(
        case_id: UUID,
        selection_id: UUID,
        data: ForecastCreate,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> CommitmentView:
        return service.forecast(actor, case_id, selection_id, data)

    app.include_router(router)
