"""Versioned SQLite unit of work and typed per-record storage, for local demos only."""

import os
import sqlite3
import sys
from collections.abc import Callable, Iterator, MutableMapping
from contextlib import contextmanager
from pathlib import Path
from threading import RLock
from typing import Any
from uuid import UUID

from pydantic import BaseModel, TypeAdapter

APPLICATION_ID = 0x4449534F
SCHEMA_VERSION = 1
FAMILIES = (
    "registry",
    "cases",
    "memory",
    "claims",
    "quant_inputs",
    "calculations",
    "council_plans",
    "council_runs",
    "decisions",
    "reviews",
    "evaluations",
    "audit",
)


class StorageError(RuntimeError):
    """Safe actionable local storage failure; never includes stored content."""


class OwnerLock:
    """OS-released ownership, including after process termination. Never delete lockfiles."""

    def __init__(self, path: Path) -> None:
        self.file = path.with_name(path.name + ".owner.lock").open("a+b")
        self.file.seek(0)
        if os.fstat(self.file.fileno()).st_size == 0:
            self.file.write(b"0")
            self.file.flush()
        self.file.seek(0)
        try:
            if sys.platform == "win32":
                import msvcrt

                msvcrt.locking(self.file.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl

                fcntl.flock(self.file.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as error:
            self.file.close()
            raise StorageError(
                "Database is owned by another process; stop its API first"
            ) from error

    def close(self) -> None:
        self.file.close()


class Database:
    """One owner, shared short transactions; nested saves use SQLite savepoints."""

    def __init__(self, path: Path, *, busy_ms: int = 2000, authenticated: bool = False) -> None:
        self.schema_version = 2 if authenticated else SCHEMA_VERSION
        self.path = path.resolve()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.owner = OwnerLock(self.path)
        self.lock = RLock()
        self.depth = 0
        self.undos: list[Callable[[], None]] = []
        self.notifications: list[Callable[[], None]] = []
        self.denials: list[tuple[str, str, int, str, str, str | None, str]] = []
        self.connection: sqlite3.Connection
        existed = self.path.exists()
        self.created = not existed
        try:
            self.connection = sqlite3.connect(
                self.path, timeout=busy_ms / 1000, isolation_level=None, check_same_thread=False
            )
            self.connection.execute(f"PRAGMA busy_timeout={busy_ms}")
            if existed:
                self.validate()
            else:
                self._initialize()
            self.connection.execute("PRAGMA journal_mode=WAL")
            self.connection.execute("PRAGMA synchronous=FULL")
            self.connection.execute("PRAGMA foreign_keys=ON")
        except Exception as error:
            if hasattr(self, "connection"):
                self.connection.close()
            self.owner.close()
            raise StorageError(
                "Cannot open DIS-OS storage: corrupt, incompatible or unavailable database. "
                "Existing data was not replaced. Inspect/restore a verified backup."
            ) from error

    def validate(self) -> None:
        if (
            self.connection.execute("PRAGMA application_id").fetchone()[0] != APPLICATION_ID
            or self.connection.execute("PRAGMA user_version").fetchone()[0] != self.schema_version
            or self.connection.execute("PRAGMA integrity_check").fetchone()[0] != "ok"
        ):
            raise StorageError("Unsupported storage schema or failed integrity check")
        if self.connection.execute("SELECT value FROM metadata WHERE key='schema'").fetchone() != (
            str(self.schema_version),
        ):
            raise StorageError("Missing storage schema metadata")
        for family in FAMILIES:
            self.connection.execute(f"SELECT id,version,payload FROM {family} LIMIT 0")
        if self.schema_version == 2:
            if self.connection.execute(
                "SELECT value FROM metadata WHERE key='security_realm'"
            ).fetchone() != ("authenticated",):
                raise StorageError("Authenticated realm manifest unavailable")
            self.connection.execute("SELECT kind,id,version,payload FROM identity_records LIMIT 0")

    def _initialize(self) -> None:
        with self.transaction():
            self.connection.execute(f"PRAGMA application_id={APPLICATION_ID}")
            self.connection.execute(f"PRAGMA user_version={self.schema_version}")
            self.connection.execute(
                "CREATE TABLE metadata (key TEXT PRIMARY KEY,value TEXT NOT NULL)"
            )
            self.connection.execute(
                "INSERT INTO metadata VALUES ('schema',?)", (str(self.schema_version),)
            )
            for family in FAMILIES:
                self.connection.execute(
                    f"CREATE TABLE {family} (sequence INTEGER PRIMARY KEY AUTOINCREMENT,"
                    "id TEXT NOT NULL,version INTEGER NOT NULL CHECK(version>0),"
                    "tenant TEXT NOT NULL,workspace TEXT NOT NULL,case_id TEXT,"
                    "payload TEXT NOT NULL CHECK(json_valid(payload)),UNIQUE(id,version))"
                )
                self.connection.execute(
                    f"CREATE INDEX {family}_scope ON {family}(tenant,workspace,case_id)"
                )
                for operation in ("UPDATE", "DELETE"):
                    self.connection.execute(
                        f"CREATE TRIGGER {family}_no_{operation.lower()} "
                        f"BEFORE {operation} ON {family} "
                        "BEGIN SELECT RAISE(ABORT,'Immutable history'); END"
                    )
            self.connection.execute(
                "CREATE TABLE state (namespace TEXT NOT NULL,key TEXT NOT NULL,"
                "value TEXT NOT NULL CHECK(json_valid(value)),PRIMARY KEY(namespace,key))"
            )
            if self.schema_version == 2:
                self.connection.execute(
                    "INSERT INTO metadata VALUES ('security_realm','authenticated')"
                )
                self.connection.execute(
                    "CREATE TABLE identity_records (kind TEXT NOT NULL,id TEXT NOT NULL,"
                    "version INTEGER NOT NULL CHECK(version>0),payload TEXT NOT NULL "
                    "CHECK(json_valid(payload)),PRIMARY KEY(kind,id,version))"
                )
                for operation in ("UPDATE", "DELETE"):
                    self.connection.execute(
                        f"CREATE TRIGGER identity_no_{operation.lower()} BEFORE {operation} "
                        "ON identity_records BEGIN "
                        "SELECT RAISE(ABORT,'Immutable identity history'); END"
                    )

    @contextmanager
    def transaction(self) -> Iterator[None]:
        with self.lock:
            level = self.depth
            undo_start = len(self.undos)
            notification_start = len(self.notifications)
            committed_notifications: tuple[Callable[[], None], ...] = ()
            try:
                self.connection.execute("BEGIN IMMEDIATE" if level == 0 else f"SAVEPOINT s{level}")
            except sqlite3.OperationalError as error:
                raise StorageError(
                    "Local database is busy; retry the same request after recovery"
                ) from error
            self.depth += 1
            try:
                from dis_os.auth_guard import check_current

                check_current()
                yield
                check_current()
                if level == 0:
                    # A scoped aggregate may catch a nested denial and return a
                    # withheld view. Its savepoint rolled back the row, not the
                    # obligation to retain the minimal denial event.
                    self._write_denials()
                self.connection.execute("COMMIT" if level == 0 else f"RELEASE s{level}")
                if level == 0:
                    committed_notifications = tuple(self.notifications)
            except BaseException:
                self.connection.execute("ROLLBACK" if level == 0 else f"ROLLBACK TO s{level}")
                if level:
                    self.connection.execute(f"RELEASE s{level}")
                for undo in reversed(self.undos[undo_start:]):
                    undo()
                del self.undos[undo_start:]
                del self.notifications[notification_start:]
                if level == 0 and self.denials:
                    # A rejected operation may retain only its minimal denial audit.
                    self.connection.execute("BEGIN IMMEDIATE")
                    try:
                        self._write_denials()
                        self.connection.execute("COMMIT")
                    except BaseException:
                        self.connection.execute("ROLLBACK")
                        raise
                raise
            finally:
                self.depth -= 1
                if level == 0:
                    self.denials.clear()
                    self.undos.clear()
                    self.notifications.clear()
            # These are volatile runtime notifications, never required audit writes.
            # They occur after COMMIT and must never cause a fictitious rollback.
            for notification in committed_notifications:
                try:
                    notification()
                except Exception as error:
                    raise StorageError(
                        "Write committed; runtime notification failed. "
                        "Inspect or retry the same request; accepted history was retained."
                    ) from error

    def after_commit(self, notification: Callable[[], None]) -> None:
        with self.lock:
            if self.depth:
                self.notifications.append(notification)
            else:
                notification()

    def _write_denials(self) -> None:
        for row in self.denials:
            self.connection.execute(
                "INSERT OR IGNORE INTO audit(id,version,tenant,workspace,case_id,payload) "
                "VALUES (?,?,?,?,?,?)",
                row[1:],
            )

    def append(self, family: str, record: BaseModel) -> None:
        if family not in FAMILIES:
            raise ValueError("Unknown storage family")
        data = record.model_dump(mode="json")
        row = (
            family,
            str(data["id"]),
            int(data.get("version", 1)),
            str(data["tenant_id"]),
            str(data["workspace_id"]),
            str(data["case_id"]) if data.get("case_id") else None,
            record.model_dump_json(),
        )
        with self.transaction():
            self.connection.execute(
                f"INSERT INTO {family}(id,version,tenant,workspace,case_id,payload) "
                "VALUES (?,?,?,?,?,?)",
                row[1:],
            )
            if family == "audit" and data.get("outcome") == "denied":
                self.denials.append(row)

    def close(self) -> None:
        with self.lock:
            self.connection.close()
            self.owner.close()


class RecordMap[T: BaseModel](MutableMapping[UUID, T]):
    def __init__(self, db: Database, family: str, contract: Any) -> None:
        self.db, self.family = db, family
        self.adapter: TypeAdapter[T] = TypeAdapter(contract)
        # Fail startup on invalid payloads; no lazy fallback or reseeding.
        tuple(self.values())

    def __getitem__(self, key: UUID) -> T:
        with self.db.lock:
            row = self.db.connection.execute(
                f"SELECT payload FROM {self.family} WHERE id=? ORDER BY version DESC LIMIT 1",
                (str(key),),
            ).fetchone()
            if row is None:
                raise KeyError(key)
            return self.adapter.validate_json(row[0])

    def __setitem__(self, key: UUID, value: T) -> None:
        if key != getattr(value, "id", None):
            raise ValueError("Storage identity mismatch")
        self.db.append(self.family, value)

    def __delitem__(self, key: UUID) -> None:
        raise TypeError("Immutable history cannot be deleted")

    def __iter__(self) -> Iterator[UUID]:
        with self.db.lock:
            rows = self.db.connection.execute(
                f"SELECT id FROM {self.family} GROUP BY id ORDER BY MIN(sequence)"
            ).fetchall()
        return iter(UUID(row[0]) for row in rows)

    def __len__(self) -> int:
        with self.db.lock:
            return int(
                self.db.connection.execute(
                    f"SELECT COUNT(DISTINCT id) FROM {self.family}"
                ).fetchone()[0]
            )


class HistoryMap[T: BaseModel](MutableMapping[UUID, tuple[T, ...]]):
    def __init__(self, records: RecordMap[T]) -> None:
        self.records = records

    def __getitem__(self, key: UUID) -> tuple[T, ...]:
        with self.records.db.lock:
            rows = self.records.db.connection.execute(
                f"SELECT payload FROM {self.records.family} WHERE id=? ORDER BY version",
                (str(key),),
            ).fetchall()
            if not rows:
                raise KeyError(key)
            return tuple(self.records.adapter.validate_json(row[0]) for row in rows)

    def __setitem__(self, key: UUID, value: tuple[T, ...]) -> None:
        with self.records.db.transaction():
            old = self.get(key, ())
            if value[:-1] != old or getattr(value[-1], "version", None) != len(old) + 1:
                raise ValueError("Storage historical version conflict")
            self.records[key] = value[-1]

    def __delitem__(self, key: UUID) -> None:
        raise TypeError("Immutable history cannot be deleted")

    def __iter__(self) -> Iterator[UUID]:
        return iter(self.records)

    def __len__(self) -> int:
        return len(self.records)


class StateMap[K, V](MutableMapping[K, V]):
    """Typed namespaced auxiliary state; always updated inside the shared transaction."""

    def __init__(
        self,
        db: Database,
        namespace: str,
        key_type: Any,
        value_type: Any,
        *,
        immutable: bool = False,
    ) -> None:
        self.db, self.namespace, self.immutable = db, namespace, immutable
        self.keys_adapter: TypeAdapter[K] = TypeAdapter(key_type)
        self.values_adapter: TypeAdapter[V] = TypeAdapter(value_type)

    def encoded(self, key: K) -> str:
        return self.keys_adapter.dump_json(key).decode()

    def __getitem__(self, key: K) -> V:
        with self.db.lock:
            row = self.db.connection.execute(
                "SELECT value FROM state WHERE namespace=? AND key=?",
                (self.namespace, self.encoded(key)),
            ).fetchone()
            if row is None:
                raise KeyError(key)
            return self.values_adapter.validate_json(row[0])

    def __setitem__(self, key: K, value: V) -> None:
        with self.db.transaction():
            sql = "INSERT INTO state(namespace,key,value) VALUES (?,?,?)"
            if not self.immutable:
                sql += " ON CONFLICT(namespace,key) DO UPDATE SET value=excluded.value"
            self.db.connection.execute(
                sql,
                (self.namespace, self.encoded(key), self.values_adapter.dump_json(value).decode()),
            )

    def __delitem__(self, key: K) -> None:
        raise TypeError("Retained state cannot be deleted")

    def __iter__(self) -> Iterator[K]:
        with self.db.lock:
            rows = self.db.connection.execute(
                "SELECT key FROM state WHERE namespace=? ORDER BY rowid", (self.namespace,)
            ).fetchall()
        return iter(self.keys_adapter.validate_json(row[0]) for row in rows)

    def __len__(self) -> int:
        with self.db.lock:
            return int(
                self.db.connection.execute(
                    "SELECT COUNT(*) FROM state WHERE namespace=?", (self.namespace,)
                ).fetchone()[0]
            )
