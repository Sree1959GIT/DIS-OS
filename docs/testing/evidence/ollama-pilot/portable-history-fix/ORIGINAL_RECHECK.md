# Independent Ollama diagnostic-fix acceptance recheck

Reviewed 3 December 2026 (Asia/Calcutta), exact commit **881b948e69045effaee474b8b26b7d1dc5499912**, local feature/ollama-provider-pilot head and hosted run head. Review only. No inference, provider contact, installations, fixes, commits, pushes, PR, merge or Groq work.

## Separate verdicts

| Boundary | Verdict | Basis |
| --- | --- | --- |
| Diagnostic repairs | **PASS within tested scope** | Fresh cancellation, stale-observation, concurrent ownership and real benchmark-entry-point probes passed. No prior P2 diagnostic defect reproduced. |
| Previously accepted allocation safeguards | **PASS for existing ledger enforcement; historical import portability FAIL** | Atomic reservations, no refunds, exhausted-state restart and journal isolation remain. A separate confirmed P2 rejects the LF form of the committed historical journal. This is fail-closed, not an allowance bypass. |
| Recorded full local gate | **Historical PASS, not rerun** | Committed log records 465 backend,91 frontend unit,11 harness,162 browser, all required gates passed. Previous decb75d failed full gate remains historical failure. |
| Current hosted CI | **FAIL, both platforms** | Exact SHA run46930367979 attempt1: Linux historical-journal hash failure; Windows desktop SQLite restart API readiness deadline. |
| Live-provider suitability | **NO-GO / unverified** | No new successful model evidence or inference allocation. Twelve original reservations exhausted; actual historical POST count unknown. |

Recommendation: accept the two diagnostic repairs as independently verified for the disabled pilot. Do not give the whole pilot an unqualified cross-platform/merge-ready engineering acceptance while the confirmed importer portability defect and failed hosted gate remain. This review authorizes no merge or activation. The Windows readiness cause remains a separate uncertainty, not an alleged provider/security root cause.

## Exact review method and preserved state

Read root AGENTS, dis-os-sprint skill, architecture/operating/test guidance, applicable provider requirements, exact-commit HANDOVER and model card, both earlier independent reviews and diagnostic-fix evidence. Read the correction diff, adapter, benchmark, allocation implementation and relevant regression tests. Captured model/source text was treated as inert data.

The working checkout was already on unrelated **codex/ci-run-efficiency** at560dd71d91e6fdcdc4b0f548ddf028f6f8b25513. It was left there. `git archive` extracted the reviewed backend into this ignored review directory; provider, benchmark and allocation bytes were independently compared with exact Git blobs and matched. Existing installed Python3.14.7/dependencies were reused with the snapshot source first on sys.path and bytecode disabled. No application services or browsers were started.

Before/after refs and working-tree state were identical:

- HEAD560dd71d91e6fdcdc4b0f548ddf028f6f8b25513, codex/ci-run-efficiency, clean.
- Pilot feature881b948e69045effaee474b8b26b7d1dc5499912.
- main7e19dcdd7297ae916a8df14535fe13517ff12b36.
- checkpoint/pre-authentication peeled934cd0cb266fc020e1be067f98963d5f7dedbea2.

No tracked changes; git diff --check clean; git check-ignore confirmed .cache/independent-ollama-881b948. Existing evidence/private configuration/founder services and data were not modified. Git warned of an unreadable user-level ignore file; repository ignore rules still applied.

## Fresh probes and observations

Bounded plan: one independent offline batch covering six groups; one corrected probe invocation was used after the review's Git-blob/working-tree hash assumption failed. No full suite was run or repeated. Native synchronous and asynchronous HTTP transports were replaced by fail-fast guards; every adapter HTTP interaction used MockTransport at an invented .invalid origin. Child interpreters exercised only SQLite allocation code and made no provider calls. **Native HTTP calls: zero.** Disposable authorizations/ledgers belong exclusively to offline fixtures and do not replenish a real allocation.

Reproduce with a new, unused output directory name:

```powershell
$env:PYTHONDONTWRITEBYTECODE='1'
backend/.venv/Scripts/python.exe -B .cache/independent-ollama-881b948/probes.py fresh-probe-directory
```

Do not supply a real provider configuration. The probe patches the accepted-origin hash only within its process, injects mocked transport and never reads private endpoint configuration. It refuses reuse of fixture ledger files through production exclusive creation.

1. **Valid response then cancellation:** actual adapter generate/contract/usage validation completes; a synchronization wrapper sets cancellation before delivery. Caller receives CancelledError, no reply. Terminal stage=cancelled, outcome=cancelled_withheld, reply_withheld=true; validation_stage=validated_untrusted and schema_valid=true truthfully retain intermediate success. Attempt1 remains consumed; dispatch=true, generation HTTP200 and token count7 remain attributed to this attempt.
2. **Completion after cancellation:** actual mocked POST sets cancellation, waits, deliberately catches task cancellation and returns a valid envelope. Validation finishes during cleanup, then the outer adapter publishes cancelled/withheld. Same truthful observations/no usable reply/no refund. These exercise both original race orderings, not just a pre-cancelled call.
3. **Fresh diagnostics:** one successful call (independent expected token total11+7=18), then exhaustion, two role/attempt rejections and pre-cancellation. Each call starts from a deliberately prefilled old observation dictionary. Distinct UUIDs, attempt=null, dispatch=false, JSON/schema=null, no prior HTTP status/token/timing fields. Disabled configuration also produces a fresh withheld record. Prior saved success remains unchanged.
4. **Concurrent ownership:** hold an older authorized metadata response, complete a newer rejected call, then release the old success. Each record retains its own outcome; the compatibility last_observation remains the newer denial. A queued call cancelled before lock acquisition receives fresh cancelled diagnostics and consumes no reservation, while the prior call finishes normally. Different call dictionaries are required by the documented supported API.
5. **Final-envelope failures and actual benchmark CLI:** excessive usage1000012, forbidden thinking sentinel and malformed-content sentinel all withhold replies, schema_valid=false, stage=contract_validation, safe failure code and no sentinel disclosure. Real CLI config loading/main/benchmark paths with one remaining slot write exactly one reservation and two result rows: its own success and a fresh exhaustion failure. A deliberately interposed newer adapter rejection cannot contaminate the benchmark's success row. Another journal using that exhausted ledger fails before journal creation. A separate capacity-two CLI produces two distinct metadata503 failures plus one fresh exhaustion row, with no inherited generation/token claims.
6. **Allocation preservation:** every mocked HTTP handler reads a separately opened SQLite connection and verifies a committed reservation before metadata or POST. Three real interpreter processes competing for capacity4 reserved4 total (observed0+4+0), and a restarted interpreter reserved0. Cancellation and all validation/metadata failures retained usage. Missing/corrupt stores rejected without creating replacement state. Original ledger opened read-only: capacity12, historical_count12, new reservation rows0; byte hash unchanged. Historical POST count remains unknown.

Sources at reviewed SHA: [attempt initialization/terminal publication](checkpoint/backend/src/dis_os/ollama_provider.py:100), [latest-request ownership](checkpoint/backend/src/dis_os/ollama_provider.py:149), [reservation and cancellation cleanup](checkpoint/backend/src/dis_os/ollama_provider.py:178), [complete reply validation](checkpoint/backend/src/dis_os/ollama_provider.py:331), [benchmark call-owned copy](checkpoint/backend/src/dis_os/ollama_benchmark.py:139). Allocation, application composition, runtime verifier and simulator files are unchanged by decb75d..881b948. No new authorization/factual-support bypass was reproduced or indicated by this diff; this is not a full re-audit of those previously accepted boundaries.

Evidence: [probe source](probes.py), [first invocation](probe-output.txt), [corrected invocation](probe-output-attempt2.txt), [fresh observations](attempt2/observations.json), [actual CLI journal](attempt2/journal-one.jsonl), [consecutive failure journal](attempt2/metadata-failures.jsonl). All journals here are fictional mock evidence, separate from retained live pilot artifacts.

## Confirmed P2: historical allocation import is newline-dependent

Source: [ollama_allocation.py:16](checkpoint/backend/src/dis_os/ollama_allocation.py:16), [raw-byte check at39–41](checkpoint/backend/src/dis_os/ollama_allocation.py:39); regression test `backend/tests/test_ollama_provider.py::test_reservation_survives_failure_and_historical_exhaustion`; repository `.gitattributes` sets text=auto but has no fixed JSONL line ending.

Reproduction using the actual importer, no networking:

1. Read the exact committed `docs/testing/evidence/ollama-pilot/benchmark/attempts.jsonl` Git blob, which contains LF line endings. SHA256=b3faa0aa859cb1954ca68f6f67c976f42d94a5ee948066e8e14a25dd8e51647d.
2. Save only that byte-for-byte blob to a disposable review file; call create_allocation with correct model digest, capacity12 and that historical_journal. It rejects **Historical journal identity differs** before creating a ledger.
3. In a separate disposable file, render the same logical journal with CRLF. SHA256=54eab32eedeedaebadf3521701c1c5febb4d2ec2082b1fb7a851952f41c94483, matching the hard-coded constant. The importer accepts it and creates an exhausted12/12 fixture ledger.

Practical impact: the approved historical accounting cannot be recreated using the ordinary Linux checkout representation, and the mandatory Linux gate fails. It does not refund or overdraw the existing ledger, weaken its transaction boundary or establish any actual extra POST. This code predates the current diagnostic diff; the finding qualifies the earlier allocation acceptance rather than invalidating the new diagnostic results. Original journal/store were not normalized or rewritten. The first probe's hash assertion exposed this mismatch; the second invocation explicitly tests both forms and preserves the finding instead of treating the first failure as a provider failure.

## Hosted CI — one snapshot, exact SHA/attempt

[Run46930367979](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46930367979), attempt1, feature/ollama-provider-pilot, exact881b948e69045effaee474b8b26b7d1dc5499912, completed/failure. Created2026-12-02T16:59:04Z; updated2026-12-02T17:12:46Z. No workflow triggering, polling, waiting or retries. Job logs fetched once as part of this inspection; generic annotation endpoint was unsupported by the connector, so conclusions use dedicated job logs.

- [Linux job143637042547](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46930367979/job/143637042547): completed/**failure**. **464 passed,1 failed** backend; exact historical-exhaustion test rejects the journal hash. Subsequent frontend/browser gates were not reached. This corroborates the independently reproduced LF portability defect.
- [Windows job143637042047](https://github.com/Sree1959GIT/DIS-OS/actions/runs/46930367979/job/143637042047): completed/**failure**. Browser **161 passed,1 failed**: desktop `storage.spec.ts:27` SQLite restart, **Owned API did not bind within5000ms**, thrown atstorage.spec.ts:101. Both desktop/mobile mode-switch scenarios passed in that run; this failure is specifically restart. Logs do not establish why readiness failed. No causation from Ollama diagnostics, contention, database locking or product/security fault is asserted.

[Snapshot](ci-snapshot.json), [Linux log excerpt](ci-job-143637042547-excerpts.txt), [Windows log excerpt](ci-job-143637042047-excerpts.txt). No CI pass is inferred from the separately recorded local pass. Hosted workflow failure is not a credit/quota blockage: both jobs actually ran required checks; account quota itself was not inspected.

## Remaining limits

The previous local SQLite startup failure remains unexplained; neither this focused pass nor a prior successful full gate resolves it. This review did not rerun browser startup or diagnose its root cause. Client dispatch=true means an attempted client POST, not server receipt/billing/completed compute. Cancellation containment assumes cooperative cleanup and does not prove remote compute stopped. Allocation authorization remains a trusted local operator assertion; privileged ledger editing/copy/rollback is outside its protection. Shared mutable per-call dictionaries are unsupported. Source and exact-commit CI were inspected, not a new live-model run, human review, semantic-truth evaluation or production security assessment. Live activation remains **NO-GO**.
