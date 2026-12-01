"""Typed manual calculation HTTP boundary; the server resolves all identity."""

from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI, Query

from dis_os.case_contracts import CaseError, LinkedEvidenceView
from dis_os.contracts import EvidenceReference, Principal
from dis_os.quant_contracts import (
    CalculationResult,
    CalculationRun,
    CalculationSummary,
    QuantInputData,
    QuantInputUpdate,
    QuantitativeInput,
)
from dis_os.quant_service import QuantitativeService


def register_quant_routes(
    app: FastAPI,
    service: QuantitativeService,
    authenticate: Callable[..., Principal | Awaitable[Principal]],
) -> None:
    router = APIRouter(
        prefix="/api/cases/{case_id}",
        responses={code: {"model": CaseError} for code in (401, 403, 404, 409, 422)},
    )

    @router.get("/quantitative-inputs", response_model=tuple[QuantitativeInput, ...])
    def inputs(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> tuple[QuantitativeInput, ...]:
        return service.inputs(actor, case_id)

    @router.post("/quantitative-inputs", response_model=QuantitativeInput, status_code=201)
    def create_input(
        case_id: UUID, data: QuantInputData, actor: Annotated[Principal, Depends(authenticate)]
    ) -> QuantitativeInput:
        return service.save_input(actor, case_id, data)

    @router.get("/quantitative-inputs/{record_id}", response_model=QuantitativeInput)
    def input_version(
        case_id: UUID,
        record_id: UUID,
        actor: Annotated[Principal, Depends(authenticate)],
        version: Annotated[int | None, Query(ge=1)] = None,
    ) -> QuantitativeInput:
        return service.input(actor, case_id, record_id, version)

    @router.put("/quantitative-inputs/{record_id}", response_model=QuantitativeInput)
    def revise_input(
        case_id: UUID,
        record_id: UUID,
        data: QuantInputUpdate,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> QuantitativeInput:
        return service.revise(actor, case_id, record_id, data)

    @router.get("/calculations", response_model=tuple[CalculationSummary, ...])
    def calculations(
        case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> tuple[CalculationSummary, ...]:
        return service.results(actor, case_id)

    @router.post("/calculations", response_model=CalculationResult, status_code=201)
    def run(
        case_id: UUID, data: CalculationRun, actor: Annotated[Principal, Depends(authenticate)]
    ) -> CalculationResult:
        return service.run(actor, case_id, data)

    @router.get("/calculations/{result_id}", response_model=CalculationResult)
    def result(
        case_id: UUID, result_id: UUID, actor: Annotated[Principal, Depends(authenticate)]
    ) -> CalculationResult:
        return service.result(actor, case_id, result_id)

    @router.get("/calculations/{result_id}/evidence/{record_id}", response_model=LinkedEvidenceView)
    def evidence(
        case_id: UUID,
        result_id: UUID,
        record_id: UUID,
        version: Annotated[int, Query(ge=1)],
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> LinkedEvidenceView:
        return service.inspect(
            actor, case_id, result_id, EvidenceReference(record_id=record_id, version=version)
        )

    app.include_router(router)
