# Authenticated local storage amendment — 1 December 2026

Schema1 demo operations below remain unchanged. The explicit local-authentication task adds a separate schema2 realm, never an automatic founder-store migration. Authenticated backup/quarantine/reconciliation use [LOCAL_AUTHENTICATION.md](LOCAL_AUTHENTICATION.md) and dis_os.auth_operations; schema1 reset/restore commands refuse schema2. A restored copy cannot authenticate with old sessions until an explicit reviewed fresh-epoch reconciliation, which invalidates them. Existing founder backup remains unverified. Future-schema migrations and Linux held-reader reset remain separate unverified checks.

# Local-development storage contract

Design recorded before implementation, 29 November 2026. ADR0017 authorizes this bounded addition; earlier in-memory-only descriptions are historical.

## Schema and migration design

SQLite `application_id` identifies DIS-OS; `user_version=1` is the first storage schema. A metadata table records initialization and seed completion. Each record family has its own table with insertion sequence, record UUID, positive version, tenant/workspace/case indexes and a typed JSON payload. The primary identity is `(id, version)`; revisions append. Immutable payloads are protected against SQL update/delete by triggers. Current pointers are separate from immutable records. Auxiliary scoped keys bind adapter namespace, tenant, workspace, case, actor and request UUID to the exact digest/result. Review revision and configuration activation pointers are compare-and-swap state, not replacements for historical records.

Repository operations use the same shared transaction across all families and audit. No accepted mutation survives a required audit/idempotency failure. Denials can leave a separate minimal audit event. Transactions are short and synchronous, locking waits are bounded, and only one API owns a file. Independent calls serialize at this boundary; historical reads still apply current and historical ACLs on every request. JSON decoding validates the concrete versioned Pydantic contract, never executes content and never falls back to current versions.

There is no legacy on-disk format to import. Migration 0→1 creates a **new** database only; an existing empty/unrecognized file is rejected. Future migrations require an explicit numbered migration and pre-migration backup. Newer versions fail closed. Backup and restore retain storage schema/version identities and must not downgrade silently.

## Restart contract

All accepted record revisions, exact evidence/source/calculation snapshots, historical approvals, evaluation reports, fixture activations, keys and audit survive. Uncommitted SQLite transactions roll back. Pending/running council work becomes interrupted with a new system recovery event; no automatic dispatch occurs. Reserved work already recorded remains recorded. Transient candidates and cancellation signals are not executable persisted state. Earlier accepted writes are not undone by cancellation or restart. Replays use retained request digests and IDs; stale versions still conflict.

## Configuration and Windows operation

`scripts/run.ps1 api` selects SQLite and defaults to `C:\DIS-OS\data\dis-os.sqlite3`. `scripts/run.ps1 api -Storage memory` selects reset-on-restart behavior. `-DataPath 'C:\DIS-OS\data\another-demo.sqlite3'` selects a separate fictional database. Direct Uvicorn composition defaults to memory; set `DIS_OS_STORAGE=sqlite` and optionally an absolute `DIS_OS_DATA_PATH` for persistent direct launches. Unknown modes fail. Do not use multiple Uvicorn workers or reload against one file. A sibling `.owner.lock` is OS-held; stale lockfile presence alone does not block reopening after a crash.

Health and workspace responses expose mode/schema, never filesystem paths. The functional UI reports the API's mode. The isolated prototype is unchanged. Explicit test services remain in memory unless the test supplies SQLite adapters. There is **no import of a running in-memory session**; first persistent startup creates a separate fictional workspace.

From project root, online backup is allowed while the API runs:

```powershell
.\backend\.venv\Scripts\python.exe -m dis_os.storage_cli backup .\data\dis-os.sqlite3 --destination .\backups\fictional-20261129.sqlite3
```

Backup uses a read-only source connection and SQLite snapshot backup (including committed WAL), a ten-second work bound, exclusive destination creation and integrity verification. A failed command's destination is unusable; never restore it. Existing paths are never overwritten. Backups contain the same fictional content; public demo identity does not protect them.

Restore to a **new** path while its owning API is stopped, then select it explicitly:

```powershell
.\backend\.venv\Scripts\python.exe -m dis_os.storage_cli restore .\backups\fictional-20261129.sqlite3 --destination .\data\restored-demo.sqlite3 --confirm RESTORE-FICTIONAL-DEMO
.\scripts\run.ps1 api -DataPath C:\DIS-OS\data\restored-demo.sqlite3
```

Offline `inspect <database>` validates identity/version/integrity. `migrate <database>` validates schema1 and reports no migration required. No older persistent format exists; unknown/newer versions are refused. Future numbered migrations require a pre-migration backup and tests; this command cannot downgrade or guess unknown schemas. Stop only the API owning the target file before offline commands. Never stop founder services as part of acceptance.

Guarded demo reset, **not invoked for this task**: stop the target API, make/verify a backup, then run `python -m dis_os.storage_cli reset <database> --confirm ARCHIVE-FICTIONAL-DEMO`. It checks ownership/integrity, checkpoints WAL and archives the database with a UTC suffix. It does not delete data or seed anything. A subsequent explicit start at the original now-absent path creates a new demo. Database files, journals, owner locks, data and backups are ignored by Git.

## Transaction and recovery details

Every adapter shares the connection/lock; savepoints isolate nested failures. Outermost success commits business records, required response/mutation audit, request digest/result, consumed council approval and current pointer together. Failure rolls them back and restores live council record-cache references. A minimal denied event survives a caught nested denial even when its savepoint rolls back; on outer rejection it may be appended separately. Allowed inner writes are never carried over. Required audit failure propagates. Cancellation signals are deferred until commit and discarded on rollback. A separate post-commit runtime-notification failure truthfully reports the committed outcome; it cannot roll back accepted history. Evaluation response preparation remains before commit. A committed replay whose inspection audit is unavailable returns existing503 recovery guidance and retains the accepted record/key/pointer.

`BEGIN IMMEDIATE` serializes writers; expected versions/revisions/pointers provide compare-and-swap. Busy waits are bounded to2seconds with503 guidance to retry the same key. No transaction spans an async wait. Historical rows/audit cannot be SQL-updated/deleted through this schema; pointers are separate mutable state. Local disk owners can bypass these controls: this is not externally tamper-evident audit.

Startup validates schema/integrity and typed retained payloads. Missing seed metadata in an existing file is an error, not permission to reseed. Incomplete initialization fails clearly. Recovery appends a system event (`actor_id=00000000-0000-0000-0000-000000002328`, policy `local-storage-1`) to unfinished council runs, preserving the original approving actor. Run status becomes `failed`, verification `interrupted`, and started/pending activities interrupted. Original revisions remain stored. Incomplete recovered runs release no outputs/Advisor/round results; completed rounds remain inspectable only in their retained original revisions by authorized storage/history mechanisms. Terminal runs are unchanged. Recorded reservations and scoped keys survive; uncommitted reservations do not. A consumed approval cannot be reused with a new key. New work requires an amended, explicitly approved plan.

Existing bounded record/run capacities still apply across restarts. There is no deletion UI, retention scheduler, encryption, production identity, multi-process scheduler, automatic resume, cloud backup or production migration framework. Restart survival establishes neither real longitudinal evaluation nor improved decision accuracy. Verification is under `docs/testing/evidence/local-persistence/`.

## Current connection notice (30 November 2026)

Functional data responses include `X-DIS-OS-Storage-Mode` (`memory` or `sqlite`) and `X-DIS-OS-Storage-Schema` (`none` or `1`). The same response that reloads data supplies the notice metadata; no extra health requests or polling are used. All functional API clients use the shared connection-status transport. Starting a request clears the previous promise. Only the newest started request can publish metadata; failures, aborts, missing/invalid metadata and unsuccessful responses leave the notice unavailable. This status is informational, not authorization or a production durability guarantee. It changes in either direction after successful data reconnection without refreshing the document. An idle page cannot detect a server restart until its next request. Existing draft/access/race controls remain independent and unchanged.


## Authentication planning boundary —not implemented

Fictional local persistence has engineering acceptance documented in [identity-design evidence](../testing/evidence/identity-design/README.md). Authentication remains public demo identity in this runtime. [Proposed ADR0018](../../adr/0018-authenticated-access-design.md) requires separate authenticated stores/realms, no automatic founder-file migration or user reassignment, additive identity tables and preserved business history. The proposed authenticated restore gate must invalidate restored sessions and reconcile stale grants; present schema1 backup/reset commands do not provide that future authenticated recovery guarantee. Future schema2 migration and Linux held-reader reset remain unverified. This section authorizes no storage reset, conversion or authentication code.
