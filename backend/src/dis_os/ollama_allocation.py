"""Operator-created, process-shared pilot allocation; reservations are never refunded."""

import argparse
import hashlib
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from uuid import uuid4


class AllocationFailure(Exception):
    """Safe allocation diagnostic; never exposes local paths or source content."""


# Raw Windows capture identity is retained for historical provenance only.
HISTORICAL_SHA256 = "54eab32eedeedaebadf3521701c1c5febb4d2ec2082b1fb7a851952f41c94483"
HISTORICAL_LF_SHA256 = "b3faa0aa859cb1954ca68f6f67c976f42d94a5ee948066e8e14a25dd8e51647d"


def create_allocation(
    path: Path,
    authorization: str,
    endpoint_hash: str,
    model_digest: str,
    capacity: int,
    historical_journal: Path | None = None,
) -> None:
    """Explicit operator operation; never called by benchmark/configuration loading."""
    if (
        not authorization.strip()
        or len(authorization) > 200
        or type(capacity) is not int
        or not 1 <= capacity <= 12
        or len(endpoint_hash) != 64
        or len(model_digest) != 64
    ):
        raise AllocationFailure("Invalid explicit allocation parameters")
    consumed = 0
    if historical_journal is not None:
        raw = historical_journal.read_bytes()
        # Only CRLF -> LF is permitted. No stripping, JSON reserialization,
        # record sorting, missing-final-newline repair or bare-CR conversion.
        normalized = raw.replace(b"\r\n", b"\n")
        if b"\r" in normalized or hashlib.sha256(normalized).hexdigest() != HISTORICAL_LF_SHA256:
            raise AllocationFailure("Historical journal identity differs")
        rows = [json.loads(line) for line in normalized.splitlines()]
        reservations = [row for row in rows if row.get("event") == "attempt_reserved"]
        if len(reservations) != 12 or capacity != 12:
            raise AllocationFailure("Historical reservation count differs")
        if any(row.get("digest") != model_digest for row in reservations):
            raise AllocationFailure("Historical model identity differs")
        consumed = 12
    # Exclusive creation: never replace an existing allocation or lost state.
    with path.open("xb"):
        pass
    try:
        with closing(sqlite3.connect(path, timeout=2)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute(
                "CREATE TABLE allocation ("
                "id INTEGER PRIMARY KEY CHECK(id=1), authorization TEXT NOT NULL, "
                "endpoint_hash TEXT NOT NULL, model_digest TEXT NOT NULL, "
                "capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 12), "
                "historical_count INTEGER NOT NULL CHECK(historical_count BETWEEN 0 AND 12))"
            )
            db.execute(
                "CREATE TABLE reservations (id TEXT PRIMARY KEY, "
                "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
            )
            db.execute(
                "INSERT INTO allocation VALUES (1,?,?,?,?,?)",
                (authorization, endpoint_hash, model_digest, capacity, consumed),
            )
            if db.execute("PRAGMA integrity_check").fetchone() != ("ok",):
                raise AllocationFailure("Allocation store integrity failed")
    except Exception:
        # An incomplete allocation is intentionally retained and fails closed.
        raise


class AllocationStore:
    def __init__(self, path: Path, endpoint_hash: str, model_digest: str) -> None:
        self.path, self.endpoint_hash, self.model_digest = path, endpoint_hash, model_digest

    def _open(self) -> sqlite3.Connection:
        if not self.path.is_file():
            raise AllocationFailure("Approved allocation unavailable")
        try:
            return sqlite3.connect(self.path.resolve().as_uri() + "?mode=rw", uri=True, timeout=2)
        except sqlite3.Error:
            raise AllocationFailure("Approved allocation unavailable") from None

    def _count(self, db: sqlite3.Connection) -> tuple[int, int]:
        if db.execute("PRAGMA quick_check").fetchone() != ("ok",):
            raise AllocationFailure("Allocation store integrity failed")
        row = db.execute(
            "SELECT authorization, endpoint_hash, model_digest, capacity, "
            "historical_count FROM allocation WHERE id=1"
        ).fetchone()
        if row is None or not row[0] or row[1:3] != (self.endpoint_hash, self.model_digest):
            raise AllocationFailure("Approved allocation identity differs")
        if db.execute("SELECT count(*) FROM allocation").fetchone() != (1,):
            raise AllocationFailure("Allocation store inconsistent")
        used = row[4] + db.execute("SELECT count(*) FROM reservations").fetchone()[0]
        if not 0 <= used <= row[3] <= 12:
            raise AllocationFailure("Allocation store inconsistent")
        return used, row[3]

    def remaining(self) -> int:
        try:
            with closing(self._open()) as db:
                used, capacity = self._count(db)
                return capacity - used
        except sqlite3.Error:
            raise AllocationFailure("Approved allocation unavailable") from None

    def reserve(self) -> int:
        try:
            with closing(self._open()) as db, db:
                db.execute("BEGIN IMMEDIATE")
                used, capacity = self._count(db)
                if used >= capacity:
                    raise AllocationFailure("Pilot inference allowance exhausted")
                db.execute("INSERT INTO reservations(id) VALUES (?)", (str(uuid4()),))
                return used + 1
        except sqlite3.Error:
            raise AllocationFailure("Approved allocation unavailable") from None


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Explicit operator allocation record; not a benchmark"
    )
    parser.add_argument("--create", action="store_true", required=True)
    parser.add_argument("--ledger", type=Path, required=True)
    parser.add_argument("--authorization-id", required=True)
    parser.add_argument("--endpoint-sha256", required=True)
    parser.add_argument("--model-digest", required=True)
    parser.add_argument("--capacity", type=int, required=True)
    parser.add_argument("--historical-journal", type=Path)
    args = parser.parse_args()
    create_allocation(
        args.ledger,
        args.authorization_id,
        args.endpoint_sha256,
        args.model_digest,
        args.capacity,
        args.historical_journal,
    )
    print(
        "Allocation recorded; remaining:",
        AllocationStore(args.ledger, args.endpoint_sha256, args.model_digest).remaining(),
    )


if __name__ == "__main__":
    main()
