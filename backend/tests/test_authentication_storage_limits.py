"""Disposable schema faults and bounded transport, independent of provider labels."""

import asyncio
import sqlite3
from collections.abc import AsyncIterator, Iterator
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import patch

import httpx2
import pytest

from dis_os.oidc_client import BoundedTransport
from dis_os.sqlite_storage import Database, StorageError
from tests.test_authentication import Harness
from tests.test_authentication import harness as harness


def test_schema2_initial_migration_is_atomic_and_never_reseeds_after_interruption(
    tmp_path: Path,
) -> None:
    path = tmp_path / "interrupted-auth.sqlite3"
    transaction = Database.transaction

    @contextmanager
    def fault(db: Database) -> Iterator[None]:
        with transaction(db):
            yield
            raise OSError("injected initial-schema commit fault")

    with patch.object(Database, "transaction", fault):
        with pytest.raises(StorageError):
            Database(path, authenticated=True)
    with sqlite3.connect(path) as reader:
        assert reader.execute("PRAGMA user_version").fetchone()[0] == 0
        assert (
            reader.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='table'").fetchone()[0]
            == 0
        )
    # Never silently replace the incomplete file with a new seeded store.
    with pytest.raises(StorageError):
        Database(path, authenticated=True)


def test_corrupt_and_future_schema_copies_are_refused_without_replacement(
    harness: Harness, tmp_path: Path
) -> None:
    from dis_os.auth_operations import backup

    for kind in ("future", "corrupt"):
        target = tmp_path / f"{kind}.sqlite3"
        backup(harness.config.database, target)
        if kind == "future":
            with sqlite3.connect(target) as db:
                db.execute("PRAGMA user_version=3")
        else:
            target.write_bytes(b"Fictional corrupt copy, never founder data")
        before = target.read_bytes()
        with pytest.raises(StorageError):
            Database(target, authenticated=True)
        assert target.read_bytes() == before


def test_transport_enforces_body_cap_and_total_deadline(harness: Harness) -> None:
    class TooLarge(httpx2.AsyncByteStream):
        async def __aiter__(self) -> AsyncIterator[bytes]:
            yield b"x" * 40000
            yield b"x" * 40000
            raise AssertionError("Must stop before a third chunk")

    async def run() -> None:
        transport = BoundedTransport(str(harness.config.issuer_ca), asyncio.Semaphore(4))
        request = httpx2.Request("GET", harness.config.issuer + "/jwks")

        async def oversized(request: httpx2.Request) -> httpx2.Response:
            return httpx2.Response(200, stream=TooLarge(), request=request)

        async def slow(request: httpx2.Request) -> httpx2.Response:
            await asyncio.Event().wait()
            raise AssertionError("Unbounded network operation escaped its deadline")

        from dis_os.case_service import WorkflowError

        try:
            with patch.object(transport.inner, "handle_async_request", side_effect=oversized):
                with pytest.raises(WorkflowError, match="safety limit"):
                    await transport.handle_async_request(request)
            with patch.object(transport.inner, "handle_async_request", side_effect=slow):
                with pytest.raises(TimeoutError):
                    await asyncio.wait_for(transport.handle_async_request(request), 5)
        finally:
            await transport.aclose()

    asyncio.run(run())
