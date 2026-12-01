"""Explicit offline backup/quarantine operations for fictional authenticated storage."""

import argparse
import hashlib
import json
import secrets
import sqlite3
from pathlib import Path
from uuid import uuid4

from cryptography.fernet import Fernet

from dis_os.auth_config import AuthConfig
from dis_os.auth_contracts import (
    LocalUser,
    LoginTransaction,
    Membership,
    PreLogin,
    SecurityEvent,
    Session,
)
from dis_os.auth_storage import IdentityRows
from dis_os.contracts import utc_now
from dis_os.private_files import restrict_private_directory, restrict_private_file
from dis_os.sqlite_storage import APPLICATION_ID, Database, StorageError


def backup(source: Path, target: Path) -> dict[str, object]:
    if target.exists() or source.resolve() == target.resolve():
        raise StorageError("Backup target must be a new path")
    with sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True, timeout=2) as reader:
        if (
            reader.execute("PRAGMA application_id").fetchone()[0] != APPLICATION_ID
            or reader.execute("PRAGMA user_version").fetchone()[0] != 2
        ):
            raise StorageError("Expected an authenticated schema2 source")
        if not target.parent.exists():
            target.parent.mkdir(parents=True)
            restrict_private_directory(target.parent)
        # Exclusive target reservation prevents accidental overwrite.
        with target.open("xb"):
            pass
        restrict_private_file(target)
        with sqlite3.connect(target) as writer:
            import time

            deadline = time.monotonic() + 10

            def progress(status: int, remaining: int, total: int) -> None:
                if time.monotonic() >= deadline:
                    raise StorageError("Backup deadline exceeded; target is incomplete")

            reader.backup(writer, pages=128, progress=progress, sleep=0.01)
            if writer.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                raise StorageError("Backup integrity failed; do not restore")
    return {
        "schema": 2,
        "integrity": "ok",
        "restore_status": "quarantined until explicit reconciliation",
    }


def reconcile(config: AuthConfig, confirmation: str, revocations_reviewed: bool) -> None:
    if confirmation != "RECONCILE-FICTIONAL-AUTH" or not revocations_reviewed:
        raise StorageError("Explicit fictional restore and revocation-ledger review required")
    if config.environment_file.exists():
        raise StorageError("Use a fresh environment key path; existing keys are never overwritten")
    db = Database(config.database, authenticated=True)
    try:
        users = IdentityRows(db, "user", LocalUser)
        if {(u.issuer, u.subject) for u in users.all()} != {
            (config.issuer, f.subject) for f in config.fixture_identities
        }:
            raise StorageError("Restore identity allowlist does not match")
        epoch = secrets.token_hex(32)
        config.environment_file.parent.mkdir(parents=True, exist_ok=True)
        with config.environment_file.open("x", encoding="utf-8") as stream:
            json.dump({"key": Fernet.generate_key().decode(), "epoch": epoch}, stream)
        restrict_private_file(config.environment_file)
        with db.transaction():
            sessions = IdentityRows(db, "session", Session)
            for s in sessions.all():
                if not s.revoked:
                    sessions.save(s.model_copy(update={"version": s.version + 1, "revoked": True}))
            logins = IdentityRows(db, "login", LoginTransaction)
            for login in logins.all():
                if not login.consumed:
                    logins.save(
                        login.model_copy(
                            update={
                                "version": login.version + 1,
                                "consumed": True,
                                "encrypted_verifier": "",
                            }
                        )
                    )
            prelogins = IdentityRows(db, "prelogin", PreLogin)
            for pre in prelogins.all():
                if not pre.consumed:
                    prelogins.save(
                        pre.model_copy(update={"version": pre.version + 1, "consumed": True})
                    )
            members = IdentityRows(db, "membership", Membership)
            for user in users.all():
                fixture = next(f for f in config.fixture_identities if f.subject == user.subject)
                users.save(
                    user.model_copy(
                        update={
                            "epoch": user.epoch + 1,
                            "version": user.version + 1,
                            "enabled": fixture.enabled,
                            "management": fixture.management,
                        }
                    )
                )
                desired = {(m.tenant_id, m.workspace_id): m for m in fixture.memberships}
                old_members = [m for m in members.all() if m.user_id == user.id]
                for old in old_members:
                    new = desired.pop((old.tenant_id, old.workspace_id), None)
                    members.save(
                        old.model_copy(
                            update={
                                "version": old.version + 1,
                                "enabled": new is not None,
                                "role": new.role if new else old.role,
                                "reason": "Explicit offline restore allowlist reconciliation",
                                "changed_at": utc_now(),
                            }
                        )
                    )
                for new in desired.values():
                    members.save(
                        Membership(
                            id=uuid4(),
                            version=1,
                            user_id=user.id,
                            tenant_id=new.tenant_id,
                            workspace_id=new.workspace_id,
                            role=new.role,
                            reason="Explicit offline restore allowlist reconciliation",
                            changed_at=utc_now(),
                        )
                    )
            IdentityRows(db, "security_event", SecurityEvent).save(
                SecurityEvent(
                    id=uuid4(),
                    actor_id=None,
                    action="restore_reconciled",
                    occurred_at=utc_now(),
                    reason=(
                        "Offline fictional operator attested revocation review; "
                        "all restored sessions invalidated"
                    ),
                )
            )
            binding = hashlib.sha256((str(db.path) + epoch).encode()).hexdigest()
            db.connection.execute(
                "UPDATE metadata SET value=? WHERE key='auth_binding'", (binding,)
            )
    finally:
        db.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Fictional authenticated storage operations only")
    sub = parser.add_subparsers(dest="command", required=True)
    copy = sub.add_parser("backup")
    copy.add_argument("--source", type=Path, required=True)
    copy.add_argument("--target", type=Path, required=True)
    restore = sub.add_parser("reconcile")
    restore.add_argument("--config", type=Path, required=True)
    restore.add_argument("--confirm", required=True)
    restore.add_argument("--revocations-reviewed", action="store_true")
    args = parser.parse_args()
    if args.command == "backup":
        print(json.dumps(backup(args.source, args.target)))
    else:
        config = AuthConfig.model_validate_json(args.config.read_text(encoding="utf-8"))
        reconcile(config, args.confirm, args.revocations_reviewed)
        print("Fictional restore reconciled; old sessions and login transactions invalid")


if __name__ == "__main__":
    main()
