"""Explicit offline inspection/migration/reset/restore and online SQLite snapshot backup."""

import argparse
import sqlite3
import time
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path

from dis_os.sqlite_storage import APPLICATION_ID, SCHEMA_VERSION, Database, OwnerLock, StorageError


def backup(source: Path, destination: Path) -> None:
    """Read-only source; SQLite's backup API includes committed WAL content."""
    source = source.resolve(strict=True)
    with closing(sqlite3.connect(source.as_uri() + "?mode=ro", uri=True, timeout=2)) as connection:
        if (
            connection.execute("PRAGMA application_id").fetchone()[0] != APPLICATION_ID
            or connection.execute("PRAGMA user_version").fetchone()[0] != SCHEMA_VERSION
            or connection.execute("PRAGMA integrity_check").fetchone()[0] != "ok"
        ):
            raise StorageError("Backup source is not a supported healthy DIS-OS database")
        destination = destination.resolve()
        destination.parent.mkdir(parents=True, exist_ok=True)
        with destination.open("xb"):
            pass
        with closing(sqlite3.connect(destination)) as target:
            deadline = time.monotonic() + 10

            def progress(_status: int, _remaining: int, _total: int) -> None:
                if time.monotonic() > deadline:
                    raise StorageError("Backup exceeded its ten-second local work limit")

            connection.backup(target, pages=128, sleep=0.05, progress=progress)
            if target.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                raise StorageError("Backup failed verification; do not restore this file")


def reset(path: Path, confirmation: str) -> Path:
    if confirmation != "ARCHIVE-FICTIONAL-DEMO":
        raise StorageError("Reset requires --confirm ARCHIVE-FICTIONAL-DEMO")
    # Checkpoint WAL and validate while holding exclusive application ownership.
    db = Database(path.resolve(strict=True))
    try:
        db.connection.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        archive = path.with_name(
            path.name + ".archived-" + datetime.now(UTC).strftime("%Y%m%dT%H%M%S%fZ")
        )
        # The owner lock remains held through the rename; no deletion or automatic reseed.
        db.connection.close()
        path.rename(archive)
        return archive
    finally:
        db.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=("inspect", "migrate", "backup", "restore", "reset"))
    parser.add_argument("database", type=Path)
    parser.add_argument("--destination", type=Path)
    parser.add_argument("--confirm", default="")
    args = parser.parse_args()
    if args.operation in {"backup", "restore"}:
        if args.destination is None:
            parser.error("--destination is required; existing destinations are never overwritten")
        if args.operation == "restore":
            if args.confirm != "RESTORE-FICTIONAL-DEMO":
                parser.error("Restore requires --confirm RESTORE-FICTIONAL-DEMO")
            args.destination.parent.mkdir(parents=True, exist_ok=True)
            with_owner = OwnerLock(args.destination.resolve())
            try:
                backup(args.database, args.destination)
            finally:
                with_owner.close()
        else:
            backup(args.database, args.destination)
        print("Verified snapshot created; no source records were changed")
    elif args.operation == "reset":
        print("Archived fictional demo to", reset(args.database, args.confirm))
    else:
        # No prior persistent schema exists. Existing unsupported versions fail closed.
        args.database.resolve(strict=True)
        db = Database(args.database)
        try:
            print(f"DIS-OS SQLite schema {SCHEMA_VERSION}; integrity ok; no migration required")
        finally:
            db.close()


if __name__ == "__main__":
    main()
