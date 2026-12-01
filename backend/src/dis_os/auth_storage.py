"""Versioned identity rows share the business transaction coordinator."""

import hashlib
import json
import secrets
from pathlib import Path
from typing import Any
from uuid import UUID

from cryptography.fernet import Fernet
from pydantic import TypeAdapter

from dis_os.auth_contracts import (
    LocalUser,
    LoginTransaction,
    Membership,
    PreLogin,
    SecurityEvent,
    Session,
)
from dis_os.private_files import restrict_private_file
from dis_os.sqlite_storage import Database, StorageError

type IdentityRecord = LocalUser | LoginTransaction | Membership | PreLogin | SecurityEvent | Session


class IdentityRows[T: IdentityRecord]:
    def __init__(self, db: Database, kind: str, contract: type[T]) -> None:
        self.db, self.kind = db, kind
        self.adapter: TypeAdapter[T] = TypeAdapter(contract)
        # Validate ALL retained revisions, not just latest session pointers.
        for (payload,) in db.connection.execute(
            "SELECT payload FROM identity_records WHERE kind=?", (kind,)
        ):
            self.adapter.validate_json(payload)

    def all(self) -> tuple[T, ...]:
        with self.db.lock:
            return tuple(
                self.adapter.validate_json(row[0])
                for row in self.db.connection.execute(
                    "SELECT r.payload FROM identity_records r WHERE kind=? AND version="
                    "(SELECT MAX(s.version) FROM identity_records s "
                    "WHERE s.kind=r.kind AND s.id=r.id)"
                    " ORDER BY rowid",
                    (self.kind,),
                )
            )

    def get(self, record_id: UUID) -> T | None:
        return next((r for r in self.all() if r.id == record_id), None)

    def save(self, record: T) -> None:
        with self.db.transaction():
            self.db.connection.execute(
                "INSERT INTO identity_records(kind,id,version,payload) VALUES (?,?,?,?)",
                (self.kind, str(record.id), record.version, record.model_dump_json()),
            )


class AuthStorage:
    def __init__(self, db: Database, environment_file: Path) -> None:
        if db.schema_version != 2:
            raise StorageError("Authenticated storage requires a separate schema2 realm")
        self.db = db
        environment_file = environment_file.resolve()
        if db.created and not environment_file.exists():
            environment_file.parent.mkdir(parents=True, exist_ok=True)
            # No overwrite/recovery by guessing a key, including after a partial setup.
            with environment_file.open("x", encoding="utf-8") as stream:
                json.dump(
                    {"key": Fernet.generate_key().decode(), "epoch": secrets.token_hex(32)}, stream
                )
            restrict_private_file(environment_file)
        try:
            environment: dict[str, Any] = json.loads(environment_file.read_text(encoding="utf-8"))
            self.key = str(environment["key"]).encode()
            self.cipher = Fernet(self.key)
            self.epoch = str(environment["epoch"])
            if len(self.epoch) != 64:
                raise ValueError("Invalid epoch")
        except OSError, ValueError, KeyError:
            raise StorageError(
                "Authenticated environment key unavailable; access blocked"
            ) from None
        binding = hashlib.sha256((str(db.path) + self.epoch).encode()).hexdigest()
        with db.transaction():
            manifest = db.connection.execute(
                "SELECT value FROM metadata WHERE key='auth_binding'"
            ).fetchone()
            if db.created:
                db.connection.execute("INSERT INTO metadata VALUES ('auth_binding',?)", (binding,))
            elif manifest != (binding,):
                raise StorageError(
                    "Authenticated restore quarantined: explicit offline reconciliation required"
                )
        self.users = IdentityRows(db, "user", LocalUser)
        self.members = IdentityRows(db, "membership", Membership)
        self.sessions = IdentityRows(db, "session", Session)
        self.logins = IdentityRows(db, "login", LoginTransaction)
        self.prelogins = IdentityRows(db, "prelogin", PreLogin)
        self.events = IdentityRows(db, "security_event", SecurityEvent)
