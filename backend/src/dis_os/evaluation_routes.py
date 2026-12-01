"""Case-scoped evaluation, blinded assessment and explicit demo activation routes."""

from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI

from dis_os.contracts import Principal
from dis_os.evaluation_contracts import (
    ActivationCreate,
    ConfigurationCreate,
    DatasetCreate,
    EvaluationView,
    EvaluationWorkspace,
    PairCreate,
    RatingCreate,
    ReportCreate,
    RubricCreate,
    SplitCreate,
    UnblindCreate,
)
from dis_os.evaluation_service import EvaluationService


def register_evaluation_routes(
    app: FastAPI,
    service: EvaluationService,
    authenticate: Callable[..., Principal | Awaitable[Principal]],
) -> None:
    router = APIRouter(prefix="/api/cases/{case_id}/evaluations")

    @router.get("", response_model=EvaluationWorkspace)
    def workspace(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationWorkspace:
        return service.workspace(actor, case_id)

    @router.get("/records/{record_id}", response_model=EvaluationView)
    def read(
        case_id: UUID, record_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.view(actor, case_id, record_id)

    @router.post("/datasets", response_model=EvaluationView, status_code=201)
    def dataset(
        case_id: UUID, data: DatasetCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.dataset(actor, case_id, data)

    @router.post("/rubrics", response_model=EvaluationView, status_code=201)
    def rubric(
        case_id: UUID, data: RubricCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.rubric(actor, case_id, data)

    @router.post("/splits", response_model=EvaluationView, status_code=201)
    def split(
        case_id: UUID, data: SplitCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.split(actor, case_id, data)

    @router.post("/configurations", response_model=EvaluationView, status_code=201)
    def configuration(
        case_id: UUID, data: ConfigurationCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.configuration(actor, case_id, data)

    @router.post("/reports", response_model=EvaluationView, status_code=201)
    def report(
        case_id: UUID, data: ReportCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.report(actor, case_id, data)

    @router.post("/pairs", response_model=EvaluationView, status_code=201)
    def pair(
        case_id: UUID, data: PairCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.pair(actor, case_id, data)

    @router.post("/ratings", response_model=EvaluationView, status_code=201)
    def rating(
        case_id: UUID, data: RatingCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.rate(actor, case_id, data)

    @router.post("/unblindings", response_model=EvaluationView, status_code=201)
    def unblind(
        case_id: UUID, data: UnblindCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.unblind(actor, case_id, data)

    @router.post("/activations", response_model=EvaluationView, status_code=201)
    def activate(
        case_id: UUID, data: ActivationCreate, actor: Annotated[Principal, Depends(authenticate)]
    ) -> EvaluationView:
        return service.activate(actor, case_id, data)

    app.include_router(router)
