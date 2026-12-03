"""Isolated E2E factory only. Production/run scripts never register clock controls.

Per-case fictional clock advances let a browser resolve a month-long target while
other parallel test cases keep real time. This is not real longitudinal evidence.
"""

import re
import tempfile
from collections.abc import Awaitable, Callable
from contextvars import ContextVar
from datetime import datetime, timedelta
from pathlib import Path
from threading import RLock
from uuid import UUID

from fastapi import FastAPI, HTTPException, Request, Response
from pydantic import AwareDatetime

from dis_os.api import Services, create_app
from dis_os.case_store import InMemoryCases
from dis_os.contracts import Contract, Role, utc_now
from dis_os.seed import seed_adapters
from tests.groq_fixture import offline_provider


class FictionalClock(Contract):
    instant: AwareDatetime


def make_app() -> FastAPI:
    active: ContextVar[datetime | None] = ContextVar("fictional_case_clock", default=None)
    overrides: dict[UUID, datetime] = {}
    lock = RLock()

    def clock() -> datetime:
        return active.get() or utc_now()

    identity, registry, audit = seed_adapters(utc_now())
    cases = InMemoryCases(audit)
    fixture_directory = tempfile.TemporaryDirectory(prefix="dis-os-groq-offline-")
    provider = offline_provider(Path(fixture_directory.name) / "allocation.sqlite")
    app = create_app(Services(identity, registry, audit, clock, cases, business_analyst=provider))
    # Keep the disposable fixture alive until this isolated test process exits.
    app.state.groq_fixture_directory = fixture_directory

    @app.middleware("http")
    async def fixture_clock(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        match = re.match(r"^/api/cases/([0-9a-f-]{36})(?:/|$)", request.url.path)
        try:
            case_id = UUID(match[1]) if match else None
        except ValueError:
            case_id = None
        with lock:
            instant = overrides.get(case_id) if case_id else None
        token = active.set(instant)
        try:
            return await call_next(request)
        finally:
            active.reset(token)

    @app.post("/api/__test__/clock/{case_id}", include_in_schema=False)
    def advance(case_id: UUID, data: FictionalClock, request: Request) -> dict[str, str]:
        actor = identity.authenticate(
            request.headers.get("authorization", "").removeprefix("Bearer ")
        )
        if actor is None or actor.role not in (Role.ANALYST, Role.STEWARD):
            raise HTTPException(403, "Fictional test clock requires a permitted demo session")
        case = cases.case(actor, case_id)
        if case is None:
            raise HTTPException(404, "Case not found")
        if not case.created_at <= data.instant <= utc_now() + timedelta(days=3650):
            raise HTTPException(422, "Fixture clock must remain within the synthetic case lifetime")
        with lock:
            overrides[case_id] = data.instant
        return {"fictional_case_id": str(case_id), "checked_at": data.instant.isoformat()}

    return app
