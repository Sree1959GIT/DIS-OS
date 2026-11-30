# Independent local SQLite acceptance review

Reviewed 30 November 2026 (Asia/Calcutta), `C:\DIS-OS`, `main`, commit `a7b1fe46c4a8f811fcf4c0e28c78263a42ee4b95`.

Read-only application review. All new scripts, disposable databases, fault fixtures, logs and screenshots are in this ignored review directory. No source, committed documentation, original evidence, dependencies, commits, remotes or founder services were changed. Only explicitly owned test process trees were terminated. Hosted CI was not queried, triggered or retried.

## Independent result by area

| Area | Disposition | Fresh evidence and scope |
| --- | --- | --- |
| 1. Complete durable history | PASS | Actual API termination/restart preserved 18 exact API views covering captured source/excerpt history, a v1 evidence link after the excerpt reached v4, calculation/input snapshots, council, comparison/divergent choice/forecast, roadmap/approval/check-in, three observations/corrections and six evaluation/configuration records. Original audit entries remained; repeated startup changed no rows or seeds. |
| 2. Atomicity and replay | PASS for probed boundaries | Independent SQL failures at business record, required mutation audit, idempotency publication, activation pointer and precommit response audit left every table unchanged after reopening. Corrected same-key activation succeeded. A later committed-replay inspection-audit failure returned truthful503 guidance; another restart/replay kept the same ID and no duplicate record/key. Three concurrent writers returned200/409/409. Held SQLite writer returned503 in2.31seconds. |
| 3. Authorization after restart | PASS for probed scopes | All18 historical routes denied another tenant and a same-tenant/different-workspace principal. Viewer writes and cross-case calculation IDs denied. Current case revocation withheld historical routes and aggregates. Restricting the older plan or check-in in disposable copies withheld the latest correction and removed its score contribution; authorized Steward reads retained originals. Source-current-ACL denial also withheld exact historical evidence and nested calculation content after reopening. |
| 4. Interrupted execution | PASS | Killed an owned API with a nonterminal, budget-reserved simulated council run. Restart appended failed/interrupted recovery, retained reservations and exact approved snapshots, released no Advisor/output and did not resume. Same-key start returned the retained interrupted run. Another startup added no duplicate recovery. |
| 5. Backup/restore/migrations | PASS for supported Windows schema1 operations; future migrations/portable busy-reset handling UNVERIFIED | Online backup excluded an open uncommitted write, included it after commit, and restored exact rows to a fresh target. Existing targets, wrong reset confirmation and active ownership were rejected. Corrupt/empty/future-schema/incomplete-seed copies failed without reseeding or replacement. Schema1 migrate was a no-op. Killing an uncommitted schema-change transaction rolled it back; there is no implemented schema1→2 migration to accept. |
| 6. Configuration/filesystem/UI | FAIL — one confirmed status defect | SQLite/memory behavior, absolute path with spaces, other working-directory launches, safe health responses and Git ignore patterns passed. An already-open page kept the SQLite durability promise after its same-address API restarted in memory mode and case data successfully reloaded. Full browser refresh corrected it. |
| 7. Final-checkpoint full gates | PASS | One `scripts/check.ps1` invocation at the exact checkpoint exited0:380 backend,77 frontend, one intentional contract-drift negative test and136 browser tests; all required static/contract/build gates passed. No suite retry, timeout change, skip or assertion weakening. Independent probes are separate from this regression run. |

## Ranked findings

### P2 confirmed: storage notice can promise durability for an active memory API

`frontend/src/StorageNotice.tsx:8` fetches health only in a mount-time effect with an empty dependency array (`:20`). Its state is separate from the case/workspace reloads. There is no reconciliation when the API reconnects or changes mode.

Reproduction performed by `browser.cjs`:

1. Launch an owned disposable API in SQLite mode and open the functional case page.
2. Create a fictional case; restart at the same database path and verify case/audit persistence.
3. Leave the page open, stop only this owned API, then start it at the **same port** in explicitly configured memory mode.
4. Switch demo role, causing a successful case reload. The list now correctly shows no cases. `/api/health` reports `storage_mode: memory`.
5. The notice still says “Local SQLite storage: accepted fictional work and exact history survive API restarts.” A full page reload changes it to the correct memory warning.

Practical consequence: a user who continues after a mode-changing restart can believe new fictional work is durable when it is reset-on-restart. This does not show corruption or loss of the original SQLite database. No fix was implemented.

Evidence: [health versus displayed notice](browser-results.json), [stale notice screenshot](browser-mode-switch-before-refresh.png), [corrected after document refresh](browser-memory-after-refresh.png). Source: [StorageNotice.tsx](C:/DIS-OS/frontend/src/StorageNotice.tsx:8).

### Bounded uncertainty: reset ignores the WAL checkpoint result

`backend/src/dis_os/storage_cli.py:45` invokes `PRAGMA wal_checkpoint(TRUNCATE)` without inspecting the returned busy/log/checkpointed tuple before closing and renaming the main file. A separate reader can prevent checkpoint completion.

Fresh Windows probe: create a disposable database, hold an earlier read transaction in another SQLite connection, commit a later marker, release application ownership, then invoke guarded reset. Windows rejected rename with `WinError32`; the original file and committed marker remained. **No data loss was reproduced on Windows.** The raw exception includes only local paths, not stored content.

The code has no explicit successful-checkpoint guard. Whether renaming while a reader retains WAL on a platform that permits open-file rename loses access to later committed frames is **UNVERIFIED here**, not a confirmed Windows defect. A focused non-Windows held-reader test is needed before treating that reset path as portable. Do not infer safety from hosted Linux tests that were not run. See [probe](reset-held-reader.json) and [reset implementation](C:/DIS-OS/backend/src/dis_os/storage_cli.py:39). A separate clean, offline disposable reset succeeded: the archived database retained identical rows and the original path was not automatically reseeded ([evidence](reset-success.json)).

## Persistence and transaction inspection

- [sqlite_storage.py:116](C:/DIS-OS/backend/src/dis_os/sqlite_storage.py:116): separate record-family tables, indexed scope/identity/version, immutable update/delete triggers, metadata and namespaced state. Each payload is one typed record with its own captured lineage, not an opaque live application object. SQLite application ID and schema1 are explicit.
- [sqlite_adapters.py:240](C:/DIS-OS/backend/src/dis_os/sqlite_adapters.py:240): established service/store authorization remains in use; private maps are backed by typed versioned records, not an unscoped alternate API. Audit, keys, review revision and active pointer share the connection/unit of work.
- [sqlite_storage.py:146](C:/DIS-OS/backend/src/dis_os/sqlite_storage.py:146): root transactions, nested savepoints, rollback/cache undo and after-commit notifications. The final audit-only change reinserts minimal caught denial events before root commit. A new three-nested-denial probe retained each denied event and none of the rolled-back allowed events after reopening. Injecting failure into final denial insertion prevented the outer business marker from committing.
- [sqlite_adapters.py:145](C:/DIS-OS/backend/src/dis_os/sqlite_adapters.py:145): unfinished-run recovery is an appended status/audit change, not executable task restoration. Original record revisions remain stored. Cancellation/restart cannot undo accepted writes.
- [case_service.py:535](C:/DIS-OS/backend/src/dis_os/case_service.py:535), [quant_service.py:241](C:/DIS-OS/backend/src/dis_os/quant_service.py:241), [review_service.py:208](C:/DIS-OS/backend/src/dis_os/review_service.py:208): exact historical/current ACLs and correction ancestry remain enforced at reads. A restricted ancestor cannot enter scored aggregates through its later correction.

Independent numerical oracle: changed the fixture weights to0.25/0.75. Expected A=`0.25×80+0.75×50=57.5`, B=`0.25×60+0.75×90=82.5`. Stored outputs were exactly57.500000/82.500000, retained with original input/source references. Forecast120, observations110→113→115 resulted in one latest scored pair, MAE/RMSE5.000000 with denominator1; original correction records remained accessible. Fixture report default-path release stayed `blocked`.

The complete journey uses existing request/payload builders for lengthy domain forms; it does not call existing test functions or reuse engine output as expected answers. Fresh IDs, process ownership, inputs, before/after snapshots, SQL faults and assertions are in the new review scripts. The full gate separately runs the repository regressions.

## Evidence index and reproducibility

- [review.py](review.py), [results.json](results.json), [journey-before.json](journey-before.json), [journey-after.json](journey-after.json), [journey-identifiers.json](journey-identifiers.json): real HTTP journey and four process starts, exact views, immutable IDs/versions, audits/replay and interrupted work.
- [faults.py](faults.py), [fault-results.json](fault-results.json): atomic fault injection/reopen, corrected retry, replay503, three-writer CAS, bounded locking and final-denial change.
- [operations.py](operations.py), [operations-results.json](operations-results.json): backup/restore, schema checks, interrupted SQL transaction, invalid copies, reset guards, direct API mode/cwd/path behavior and ignored filenames.
- [authorization.py](authorization.py), [authorization-results.json](authorization-results.json), [scope-source.json](scope-source.json): old-parent restrictions, scoped reads, score exclusion and source history. Old plan/check-in ACLs are deliberately restricted **offline in disposable copies** because no such ACL-edit endpoint exists. This verifies enforcement, not a new application revocation workflow. Current case/source revisions use trusted test adapter writes. No founder database was opened for mutation.
- [browser.cjs](browser.cjs), [browser-results.json](browser-results.json): independent create/reopen/audit, Viewer, keyboard,320px/axe, actual native zoom and same-port mode-switch reproduction.
- [restart and audit screenshot](browser-restart-audit.png), [Viewer at320px](browser-viewer-320.png), [native200%](browser-native-200.png). Native browser zoom factor2 measured innerWidth640/scrollWidth640. The320px view measured320/320; axe reported no violations for the inspected state. These are automation results, not human screen-reader/comprehension acceptance.
- [full-gates.txt](full-gates.txt): the single documented full-suite run at this checkpoint. Source/contract generation check includes the intentional drift-negative test, which restores the intended schema itself.

Scripts create new files and must be run in a new disposable review directory to repeat; do not rerun them against retained artifacts as though they were empty. Test APIs use loopback/free ports and absolute disposable database paths; their launchers terminate only captured owned PIDs/trees. The complete journey uses an explicit fictional file clock, not actual calendar outcome claims.

One extra source-ACL probe initially constructed a v5 source while retaining its v4 approval. Startup correctly rejected that invalid custom fixture; it was not an application regression. A separate validated retired/restricted revision with no approval then completed the intended probe. The rejected database is retained as `scope-source.sqlite3`; the valid one is separate. An offline reset probe also initially retained its own review observer connection through Python's transaction-only SQLite context manager, causing a safe Windows sharing violation. The review helper was corrected to close its own observer explicitly; reset on a fresh copy then passed without an application change. Both attempts are recorded in `reset-success.json`. No complete suite was rerun because of these review-harness mistakes.

## Limits and release readiness

This is engineering persistence acceptance for fictional local development. It does not establish production authentication, encryption, filesystem isolation, tamper-evident audit, retention/deletion, certified recovery or decision accuracy. Demo identities remain public, SQLite/backup files are readable by their local operator, and cooperative single-API ownership is not a security boundary against that operator. No live providers, research or real data were used. Real default-path release remains blocked.

Absolute custom paths with spaces and direct API startup from another directory were exercised. The fixed-port founder launcher was inspected, not started against a possibly occupied founder port; a complete fresh-machine/project-directory-with-spaces installation remains unverified. No actual future numbered migration exists; the interrupted SQL transaction probe is not evidence for a future migration implementation. Human screen-reader/device/founder visual checks remain outstanding. Historical Windows timeout causes are not established by any later passing run.

**CI pending until 1 Dec**. Hosted Windows/Linux verification is separate and was not queried, awaited, triggered or retried.

## Full-gate closure

The **single** `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/check.ps1` invocation exited **0**, ending `PASS: all required DIS-OS gates completed.` Actual results at the reviewed checkpoint:

- PowerShell regression checks, backend format/lint/mypy: PASS.
- Backend: **380 passed in463.91seconds**.
- Live OpenAPI, generated client, intentional temporary schema-drift negative test: PASS.
- Frontend format/lint/types: PASS; **77 tests across10 files passed**.
- Production frontend build: PASS.
- Playwright: **136 passed in6.4minutes**, two workers, no retries and no required skips. The desktop and mobile SQLite process-restart scenarios both passed. No Windows timeout/context-closure failure recurred in this run; that is non-reproduction, not proof that earlier reliability causes were resolved.

These results were obtained during this independent review, not copied from the implementation's earlier379-test full run or380-test backend-only follow-up. The passing regression gate does not cover away the new mode-switch defect reproduced independently.

Actual environment: Python3.14.7, SQLite3.50.4, Node24.22.3, Playwright1.65.0, Windows. Existing project-local tools were used; none installed. Some independent disposable API/storage probes overlapped backend/static gate execution; the standalone independent browser check completed before the full Playwright run. No timing comparison or contention-causation conclusion is drawn.

Final Git HEAD remains `a7b1fe46c4a8f811fcf4c0e28c78263a42ee4b95`; staged and working-tree diffs are empty. New review artifacts are ignored under `.cache`. No commits, pushes, source/documentation edits or hosted-CI actions occurred. Stop at acceptance review; no fixes or subsequent feature work performed.
