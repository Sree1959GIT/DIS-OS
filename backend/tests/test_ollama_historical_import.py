"""Portable exact historical identity, using no provider transport."""

import hashlib
import sqlite3
from contextlib import closing
from pathlib import Path

import pytest

from dis_os.ollama_allocation import (
    HISTORICAL_LF_SHA256,
    HISTORICAL_SHA256,
    AllocationFailure,
    AllocationStore,
    create_allocation,
)

JOURNAL = Path(__file__).parents[2] / "docs/testing/evidence/ollama-pilot/benchmark/attempts.jsonl"
DIGEST = "500a1f067a9f782620b40bee6f7b0c89e17ae61f686b92c24933e4ca4b2b8b41"
ORIGIN = "a" * 64


@pytest.mark.parametrize("ending", [b"\n", b"\r\n"])
def test_exact_history_import_is_exhausted_and_exclusive(tmp_path: Path, ending: bytes) -> None:
    normalized = JOURNAL.read_bytes().replace(b"\r\n", b"\n")
    raw = normalized.replace(b"\n", ending)
    assert hashlib.sha256(raw).hexdigest() == (
        HISTORICAL_LF_SHA256 if ending == b"\n" else HISTORICAL_SHA256
    )
    source = tmp_path / "history.jsonl"
    source.write_bytes(raw)
    target = tmp_path / "ledger.sqlite"
    create_allocation(target, "offline historical import", ORIGIN, DIGEST, 12, source)
    store = AllocationStore(target, ORIGIN, DIGEST)
    assert store.remaining() == 0
    with closing(sqlite3.connect(target)) as db:
        assert db.execute("SELECT capacity,historical_count FROM allocation").fetchall() == [
            (12, 12)
        ]
        assert db.execute("SELECT count(*) FROM reservations").fetchone() == (0,)
    before = target.read_bytes()
    with pytest.raises(AllocationFailure, match="exhausted"):
        store.reserve()
    with pytest.raises(FileExistsError):
        create_allocation(target, "repeat", ORIGIN, DIGEST, 12, source)
    assert target.read_bytes() == before and source.read_bytes() == raw


@pytest.mark.parametrize(
    "alteration",
    ["identity", "entry", "truncate", "count", "reorder", "whitespace", "bare_cr", "no_final_lf"],
)
def test_edited_history_is_rejected_before_creation(tmp_path: Path, alteration: str) -> None:
    raw = JOURNAL.read_bytes().replace(b"\r\n", b"\n")
    lines = raw.splitlines(keepends=True)
    changes = {
        "identity": raw.replace(DIGEST.encode(), b"b" * 64),
        "entry": raw.replace(b"PilotFailure", b"OtherFailure"),
        "truncate": raw[:-20],
        "count": b"".join(lines[1:]),
        "reorder": b"".join(reversed(lines)),
        "whitespace": raw.replace(b"{", b"{ ", 1),
        "bare_cr": raw.replace(b"\n", b"\r"),
        "no_final_lf": raw[:-1],
    }
    edited = changes[alteration]
    assert edited != raw
    source = tmp_path / "edited.jsonl"
    source.write_bytes(edited)
    target = tmp_path / "ledger.sqlite"
    with pytest.raises(AllocationFailure, match="identity differs"):
        create_allocation(target, "offline rejected history", ORIGIN, DIGEST, 12, source)
    assert not target.exists() and source.read_bytes() == edited


def test_wrong_capacity_and_model_fail_closed(tmp_path: Path) -> None:
    for capacity, digest in [(11, DIGEST), (12, "b" * 64)]:
        target = tmp_path / f"rejected-{capacity}.sqlite"
        with pytest.raises(AllocationFailure):
            create_allocation(target, "offline rejected binding", ORIGIN, digest, capacity, JOURNAL)
        assert not target.exists()


def test_import_write_failure_rolls_back_and_retains_failed_file(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    original_connect = sqlite3.connect

    class FailedImport(sqlite3.Connection):
        def execute(self, sql: str, parameters: object = ()) -> sqlite3.Cursor:
            if sql.startswith("INSERT INTO allocation"):
                raise sqlite3.OperationalError("offline injected import write failure")
            return super().execute(sql, parameters)  # type: ignore[arg-type]

    def failed_connect(path: Path, timeout: int) -> sqlite3.Connection:
        return original_connect(path, timeout=timeout, factory=FailedImport)

    target = tmp_path / "failed.sqlite"
    with monkeypatch.context() as context:
        context.setattr(sqlite3, "connect", failed_connect)
        with pytest.raises(sqlite3.OperationalError, match="injected"):
            create_allocation(target, "offline fault", ORIGIN, DIGEST, 12, JOURNAL)
    assert target.is_file()
    with closing(original_connect(target)) as db:
        assert db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall() == []
    with pytest.raises(AllocationFailure):
        AllocationStore(target, ORIGIN, DIGEST).remaining()
    with pytest.raises(FileExistsError):
        create_allocation(target, "retry", ORIGIN, DIGEST, 12, JOURNAL)
