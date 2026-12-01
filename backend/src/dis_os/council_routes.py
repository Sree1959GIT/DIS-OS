"""Scoped council HTTP contract. No caller identity or executable tool arguments."""

from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI, Query

from dis_os.case_contracts import CaseError
from dis_os.contracts import Principal
from dis_os.council_contracts import (
    CancelCouncil,
    CouncilEvent,
    CouncilRegistry,
    CouncilRunView,
    ProposalInput,
    StartCouncil,
    TeamPlan,
    TeamUpdate,
)
from dis_os.council_runtime import CouncilRuntime


def register_council_routes(
    app: FastAPI,
    runtime: CouncilRuntime,
    authenticate: Callable[..., Principal | Awaitable[Principal]],
) -> None:
    service = runtime.service
    router = APIRouter(
        prefix="/api/cases/{case_id}/council",
        responses={code: {"model": CaseError} for code in (401, 403, 404, 409, 422)},
    )

    @router.get("/registry", response_model=CouncilRegistry)
    def registry(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)], adaptive: bool = False
    ) -> CouncilRegistry:
        return service.registry(actor, case_id, adaptive)

    @router.get("/teams", response_model=tuple[TeamPlan, ...])
    def teams(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> tuple[TeamPlan, ...]:
        return service.plans(actor, case_id)

    @router.post("/teams", response_model=TeamPlan, status_code=201)
    def propose(
        case_id: UUID, data: ProposalInput, actor: Annotated[Principal, Depends(authenticate)]
    ) -> TeamPlan:
        return service.propose(actor, case_id, data)

    @router.get("/teams/{team_id}", response_model=TeamPlan)
    def team(
        case_id: UUID,
        team_id: UUID,
        actor: Annotated[Principal, Depends(authenticate)],
        version: Annotated[int | None, Query(ge=1)] = None,
    ) -> TeamPlan:
        return service.plan(actor, case_id, team_id, version)

    @router.put("/teams/{team_id}", response_model=TeamPlan)
    def revise(
        case_id: UUID,
        team_id: UUID,
        data: TeamUpdate,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> TeamPlan:
        return service.revise(actor, case_id, team_id, data)

    @router.post("/teams/{team_id}/runs", response_model=CouncilRunView, status_code=202)
    async def start(
        case_id: UUID,
        team_id: UUID,
        data: StartCouncil,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> CouncilRunView:
        return runtime.start(actor, case_id, team_id, data)

    @router.get("/runs", response_model=tuple[CouncilRunView, ...])
    def runs(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> tuple[CouncilRunView, ...]:
        return service.runs(actor, case_id)

    @router.get("/runs/{run_id}", response_model=CouncilRunView)
    def run(
        case_id: UUID, run_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> CouncilRunView:
        return service.view(actor, case_id, run_id)

    @router.get("/runs/{run_id}/events", response_model=tuple[CouncilEvent, ...])
    def events(
        case_id: UUID,
        run_id: UUID,
        actor: Annotated[Principal, Depends(authenticate)],
        after: Annotated[int, Query(ge=0)] = 0,
    ) -> tuple[CouncilEvent, ...]:
        return tuple(
            e for e in service.view(actor, case_id, run_id).run.events if e.sequence > after
        )

    @router.post("/runs/{run_id}/cancel", response_model=CouncilRunView)
    async def cancel(
        case_id: UUID,
        run_id: UUID,
        data: CancelCouncil,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> CouncilRunView:
        return service.cancel(actor, case_id, run_id, data)

    app.include_router(router)
