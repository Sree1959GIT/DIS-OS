"""Authenticated planning endpoints; deliberately no execution endpoint."""

from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI, Query

from dis_os.advisor_contracts import (
    AdvisorInput,
    AdvisorPlan,
    AdvisorPlanSummary,
    AdvisorProposal,
    ApproveAdvisorPlan,
    SaveAdvisorPlan,
)
from dis_os.advisor_service import AdvisorService
from dis_os.case_service import WorkflowError
from dis_os.contracts import Principal


def register_advisor_routes(
    app: FastAPI,
    service: AdvisorService,
    authenticate: Callable[..., Awaitable[Principal]],
) -> None:
    router = APIRouter(prefix="/api/advisor", tags=["Advisor planning only"])

    def audited[T](actor: Principal, work: Callable[[], T]) -> T:
        try:
            return work()
        except WorkflowError as error:
            if error.status in (409, 422):
                service.cases.audit.append(
                    service.cases.event(
                        actor,
                        "access_denied",
                        None,
                        reason=error.detail,
                    )
                )
            raise

    @router.post("/preview", response_model=AdvisorProposal)
    def preview(
        data: AdvisorInput, actor: Annotated[Principal, Depends(authenticate)]
    ) -> AdvisorProposal:
        return audited(actor, lambda: service.preview(actor, data))

    @router.get("/plans", response_model=tuple[AdvisorPlanSummary, ...])
    def listing(
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> tuple[AdvisorPlanSummary, ...]:
        return service.listing(actor)

    @router.get("/plans/{plan_id}", response_model=AdvisorPlan)
    def get(
        plan_id: UUID,
        actor: Annotated[Principal, Depends(authenticate)],
        version: Annotated[int | None, Query(ge=1)] = None,
    ) -> AdvisorPlan:
        with service.cases.store.transaction():
            result = service.get(actor, plan_id, version)
            service.cases.audit.append(
                service.cases.event(actor, "advisor_plan_read", None, plan_id, result.version)
            )
            return result

    @router.post("/plans", response_model=AdvisorPlan, status_code=201)
    def create(
        data: SaveAdvisorPlan, actor: Annotated[Principal, Depends(authenticate)]
    ) -> AdvisorPlan:
        return audited(actor, lambda: service.save(actor, data))

    @router.put("/plans/{plan_id}", response_model=AdvisorPlan)
    def revise(
        plan_id: UUID, data: SaveAdvisorPlan, actor: Annotated[Principal, Depends(authenticate)]
    ) -> AdvisorPlan:
        return audited(actor, lambda: service.save(actor, data, plan_id))

    @router.post("/plans/{plan_id}/approval", response_model=AdvisorPlan)
    def approve(
        plan_id: UUID, data: ApproveAdvisorPlan, actor: Annotated[Principal, Depends(authenticate)]
    ) -> AdvisorPlan:
        return audited(actor, lambda: service.approve(actor, plan_id, data))

    app.include_router(router)
