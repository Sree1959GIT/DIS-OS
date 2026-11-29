"""Isolated process-restart fixture. Never used by production/local launch scripts."""

import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path

from fastapi import FastAPI

from dis_os.api import create_app
from dis_os.sqlite_adapters import SQLiteBundle
from tests.test_case_workflows import Clock
from tests.test_sqlite_storage import services


class FileClock(Clock):
    def __call__(self) -> datetime:
        return datetime.fromisoformat(Path(os.environ["DIS_OS_TEST_CLOCK"]).read_text())


def make_app() -> FastAPI:
    bundle = SQLiteBundle(Path(os.environ["DIS_OS_TEST_DB"]))
    app = create_app(services(bundle, FileClock()))
    original = app.router.lifespan_context

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        try:
            async with original(application):
                yield
        finally:
            bundle.close()

    app.router.lifespan_context = lifespan
    return app
