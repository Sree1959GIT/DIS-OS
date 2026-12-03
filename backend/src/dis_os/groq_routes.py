"""Case-scoped live BA preview, consent, cancellation and history."""

from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import Depends, FastAPI

from dis_os.contracts import Principal
from dis_os.groq_contracts import BAApproval, BACancel, BAHistory, BAPreviewRequest, BARecord
from dis_os.groq_service import BusinessAnalyst


def register_groq_routes(
    app: FastAPI,
    service: BusinessAnalyst,
    authenticate: Callable[..., Principal | Awaitable[Principal]],
) -> None:
    @app.get("/api/cases/{case_id}/business-analyst", response_model=BAHistory)
    def history(case_id: UUID, actor: Annotated[Principal, Depends(authenticate)]) -> BAHistory:
        return service.history(actor, case_id)

    @app.post("/api/cases/{case_id}/business-analyst", response_model=BARecord, status_code=201)
    def preview(
        case_id: UUID, data: BAPreviewRequest, actor: Annotated[Principal, Depends(authenticate)]
    ) -> BARecord:
        return service.preview(actor, case_id, data)

    @app.post("/api/cases/{case_id}/business-analyst/{identity}/approve", response_model=BARecord)
    async def approve(
        case_id: UUID,
        identity: UUID,
        data: BAApproval,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> BARecord:
        return await service.approve(actor, case_id, identity, data)

    @app.post("/api/cases/{case_id}/business-analyst/{identity}/cancel", response_model=BARecord)
    def cancel(
        case_id: UUID,
        identity: UUID,
        data: BACancel,
        actor: Annotated[Principal, Depends(authenticate)],
    ) -> BARecord:
        return service.cancel(actor, case_id, identity, data)
