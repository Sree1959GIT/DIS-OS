# Pre-authentication recovery checkpoint

Recorded30 November2026. This guide is committed **after** the tag; the tag deliberately retains the earlier code/design state. Commands below are operator instructions, not actions already executed in this task.

## Verified code checkpoint

- Annotated tag: `checkpoint/pre-authentication`.
- Target commit: `934cd0cb266fc020e1be067f98963d5f7dedbea2` (identity design only; public-demo authentication runtime).
- Tag object: `0d723d825a5c98b2e4f270b9938ebf695390e1f5`.
- Local HEAD and remote main matched that commit before this recovery-document update. The initially clean working tree had no unrelated changes. The tag did not exist locally/remotely and was created/pushed without overwrite or force. Remote annotation and peeled commit were verified.

Code rollback and database rollback are **separate operations**. A Git tag contains tracked source/documents/locks, not ignored runtime data, settings, secrets or installed environments. A later documentation commit on main must not move this tag.

## Data recovery status —gap

The documented source `C:\DIS-OS\data\dis-os.sqlite3` was absent. No `DIS_OS_DATA_PATH` override existed in the task environment. A project-local database scan excluding dependencies/generated test artifacts found only mypy cache databases, which are not founder data. The usual API health port did not return readable storage status; that does not prove no custom API or external database exists.

**No founder backup was created; no current-data schema/integrity or restore verification was possible.** Backup path: none. Restore target: none. Do not substitute an old test database or create/seed a new file and call it the founder's backup. The source path must be supplied/confirmed to complete this part. No reset, migration, restore-over, process restart or running-memory import occurred. An API using in-memory mode has no SQLite file to snapshot through this mechanism.

The checkpoint code supports SQLite schema1; this is a code contract, not verification of a missing database. Supported historical backup tests are documented in [LOCAL_STORAGE.md](../architecture/LOCAL_STORAGE.md), but they do not establish a fresh founder-data backup.

## Inspect/recover code without destroying later work

Preserve any current changes first in their existing branch or a secure separate copy; do not indiscriminately stash/commit secrets. From any terminal:

```powershell
git -C C:\DIS-OS status --short
git -C C:\DIS-OS fetch origin tag checkpoint/pre-authentication
git -C C:\DIS-OS rev-parse 'checkpoint/pre-authentication^{commit}'
git -C C:\DIS-OS worktree add --detach C:\DIS-OS-recovery-pre-auth checkpoint/pre-authentication
```

Confirm the printed commit equals the target above before use. The recovery folder must be new; if it exists, inspect it and choose another unused path. Existing/conflicting local tags must be investigated, never force-fetched or overwritten. Detached checkout is sufficient for inspection. To make recovery changes, create a **new**, unused branch inside it:

```powershell
git -C C:\DIS-OS-recovery-pre-auth switch -c codex/recovery-pre-authentication
```

The original main/future-auth branch keeps all later commits. Rebuild a separate Python/frontend environment from the checkpoint's lockfiles with its documented setup procedure; do not reuse an editable environment that loads another checkout's current source. Setup requires available tools/dependency access and has not been run in the recovery folder by this task. Keep this guide accessible from main because it is newer than the tag.

To return to pre-auth code operationally, use this separate checkout and an explicitly selected separate database path. Do not move main backwards, hard-reset, clean later work, reuse an occupied service port or force-push. If recovery changes later belong on main, review them as new commits/PRs through an explicitly authorized workflow; reverting code does not automatically downgrade data.

## Complete a safe online backup when the source is identified

Only run against the confirmed existing founder SQLite source. A custom source path replaces `$source`; the backup filename must be new. The following values are a **future procedure**, not an existing verified backup:

```powershell
Set-Location C:\DIS-OS
$source = 'C:\DIS-OS\data\dis-os.sqlite3'
if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw 'Source absent: stop; do not initialize a replacement.' }
$stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssfffZ')
$backup = "C:\DIS-OS\backups\pre-authentication\founder-$stamp.sqlite3"
& .\backend\.venv\Scripts\python.exe -m dis_os.storage_cli backup $source --destination $backup
if ($LASTEXITCODE -ne 0) { throw 'Backup failed: do not restore its destination.' }
```

Use the checkpoint's documented CLI/schema compatibility if later main changes storage. This mechanism opens the source read-only and uses SQLite's online backup API, including committed WAL. Do not file-copy an active database or separately copy its journal/WAL. Do not stop the founder API for online backup. It refuses existing targets and verifies SQLite integrity; failed destinations remain unusable and must never be treated as accepted backups. No retry loop or destructive fallback.

Record source/backup paths, UTC snapshot time, code/tag, schema/application ID, integrity result and a backup SHA256 in a local Git-ignored manifest. A live snapshot includes committed data at its snapshot point; later writes are not included and the Git tag timestamp is not a database transaction boundary. Keep backups local, Git-ignored and access-restricted. Do not commit row contents, actor names, query results or secrets in recovery evidence.

## Verify/restore only into a new target

Use an unused path under the recovery checkout, never the founder source or an existing target. With the checkpoint environment installed:

```powershell
Set-Location C:\DIS-OS-recovery-pre-auth
# Set this to the actual successful backup, not an invented filename.
$backup = '<verified local backup path>'
$restored = 'C:\DIS-OS-recovery-pre-auth\data\restored-pre-auth.sqlite3'
& .\backend\.venv\Scripts\python.exe -m dis_os.storage_cli restore $backup --destination $restored --confirm RESTORE-FICTIONAL-DEMO
if ($LASTEXITCODE -ne 0) { throw 'Restore failed: do not launch this target.' }
& .\backend\.venv\Scripts\python.exe -m dis_os.storage_cli inspect $restored
if ($LASTEXITCODE -ne 0) { throw 'Restored schema/integrity verification failed.' }
```

Compare read-only schema/integrity and record identities/counts/hashes between backup and restored copy without printing content. Existing target refusal is intentional; choose a new path. To inspect the recovered API, verify a chosen loopback port is unused, then explicitly configure the new data path so an inherited environment cannot point back to founder data:

```powershell
$env:DIS_OS_MODE = 'local_demo'
$env:DIS_OS_STORAGE = 'sqlite'
$env:DIS_OS_DATA_PATH = $restored
& .\backend\.venv\Scripts\python.exe -m uvicorn dis_os.api:create_app --factory --host 127.0.0.1 --port 18081
```

Do not use18081 if occupied. A separate frontend may use another free port and proxy to this API through the documented Vite configuration. Do not stop a founder service to free a port. API startup can append truthful interruption-recovery events for unfinished runs in the **restored copy**; preserve the original verified backup. Startup never resumes old work, and replay/cancellation cannot undo accepted writes. A schema newer than the checkpoint is a compatibility error, not permission to migrate/downgrade/reseed. Future authenticated restores need their separate session-revocation/reconciliation policy.

## Ignored configuration and secrets need separate preservation

Inventory filenames only, keep sensitive copies in approved encrypted/restricted local storage, and keep secret values out of Git, logs and this guide:

- `.env`, `.env.*` local overrides; `.private/`, `.secrets/`, `secrets/`, `credentials.json`; local TLS/private-key files if any. Existence is not evidence they are backed up. No automatic secret-file copying was performed.
- Shell/user environment settings: storage mode/data path, allowed web origin, local demo mode, service ports, proxy/certificate configuration. A Git checkout does not restore them. Reapply only reviewed values for the recovery environment; never inherit the founder data path accidentally.
- Future identity issuer/client configuration, server-side keys, external recovery epoch and credential-store entries require their own secure backup/rotation runbook. No provider credential is created by this checkpoint. Do not export credentials to a plaintext repository file.
- Installed `.venv`, `node_modules`, caches and generated builds are rebuilt from tracked setup/locks rather than treated as recovery data. Current database files, WAL/journals, backups and owner locks remain ignored; do not delete owner locks as a recovery shortcut.

## Historical authentication isolation plan

After the founder resolves ADR0018 and issues an implementation request, create a separate `codex/authenticated-access` feature branch/worktree from the then-current reviewed main. Use a fresh authenticated **test** database at an explicit isolated path; no automatic conversion, migration, replacement or ownership reassignment of the founder demo store. Do not use the founder's running services or secrets for mandatory tests. The legacy archive remains separate; login does not make old public demo actors verified human authors.

This checkpoint task implements no authentication and grants no deployment/real-data permission. Data backup/restore acceptance remains blocked until an actual source database is identified and verified through the procedure above.

## Current accepted offline foundation - 2 December 2026

Main was fast-forwarded from7fa55635ecd5e7e2242fd2d0e998453dafcad12a to reviewed application commit **c74b241de5e21450b261d08f905c834830843663**. The accepted feature branch remains feature/local-authentication-foundation at that commit. Integration acceptance documentation is committed separately afterward. This section supersedes the historical implementation plan above; it does not change the pre-authentication checkpoint or its recovery procedure.

Exact accepted CI: [run46839602415 attempt1](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46839602415), feature SHA c74b241, Windows/Linux completed success. [Independent report and safe evidence](../testing/evidence/local-authentication/integration/README.md) are tracked. The local desktop SQLite initial-startup deadline failure remains unresolved despite hosted success; neither contention nor a product/security cause has been established. New main push/documentation CI is reported separately.

The annotated recovery tag still targets **934cd0cb266fc020e1be067f98963d5f7dedbea2**, tag object0d723d825a5c98b2e4f270b9938ebf695390e1f5. Code rollback and database rollback remain separate. **Founder backup remains unverified.** Never open an authenticated schema2 store with pre-auth schema1 tools. Keep local_demo/schema1 and local_authenticated/schema2 stores separate; integration performs no migration or reattribution. Real-provider/MFA/recovery, human/environment and production gates remain unverified. Landing-page/navigation refinement remains deferred.

### Later fictional review commands (not run during integration)

Use an unused fixture directory and unoccupied loopback ports18443/18444. If either is occupied, stop and choose a new pair; do not stop another service. Existing fixture directories must not be reused or overwritten for a fresh review. These commands create only the explicit disposable fictional store, not a founder-data migration. Existing locked dependencies/Chromium must already be available; use the documented setup separately if needed.

```powershell
Set-Location C:\DIS-OS
npm --prefix frontend run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
if (Test-Path -LiteralPath C:\DIS-OS\.cache\auth-review-after-integration) { throw 'Choose a new fixture directory' }
backend\.venv\Scripts\python.exe -m dis_os.local_auth_fixture prepare --directory C:\DIS-OS\.cache\auth-review-after-integration --app-port 18443 --issuer-port 18444
if ($LASTEXITCODE -ne 0) { throw 'Preparation failed' }
```

In two separate terminals, each starting in C:\DIS-OS:

```powershell
backend\.venv\Scripts\python.exe -m dis_os.local_auth_fixture issuer --config C:\DIS-OS\.cache\auth-review-after-integration\config.json
```

```powershell
backend\.venv\Scripts\python.exe -m dis_os.local_auth_fixture api --config C:\DIS-OS\.cache\auth-review-after-integration\config.json
```

In a third terminal:

```powershell
Set-Location C:\DIS-OS\frontend
node scripts/review-auth.mjs C:\DIS-OS\.cache\auth-review-after-integration
```

The isolated browser opens https://127.0.0.1:18443/?view=cases with only the fixture certificate SPKI exception, no system trust change. Use fictional Steward/Viewer/Identity Manager subjects; see [operations](../architecture/LOCAL_AUTHENTICATION.md) for exact behavior. Close only the owned review browser/terminals afterward. Do not publish fixture keys/config/database/private profiles. For code-only inspection use git show c74b241:docs/architecture/LOCAL_AUTHENTICATION.md; no services are needed.
