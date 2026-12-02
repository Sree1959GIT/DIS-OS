# Independent allocation/diagnostic recheck

Reviewed 2 December 2026, exact HEAD `decb75d53e2e7955a52dc0c9312e390d3a108703`, branch `feature/ollama-provider-pilot`. Review only; all new artifacts are in this ignored directory.

## Separate verdicts

| Area | Verdict |
| --- | --- |
| Allocation repair | PASS for the documented single local ledger / trusted operator boundary. Fresh instances, journal paths and actual concurrent processes cannot reset or overdraw this ledger. |
| Diagnostic repair | PARTIAL / FAIL for the full requested boundary. Excessive final usage is fixed. Two terminal-outcome diagnostic problems remain; no usable cancelled or over-limit reply escaped. |
| Full local gate | FAIL, historical result retained: 461 backend,91 frontend unit,11 harness,161 browser passed; one desktop SQLite startup failure. No full suite rerun in this review. |
| Hosted CI | UNVERIFIED: one exact-SHA Actions query returned no visible runs. No Windows/Linux conclusion or run URL available. |
| Live suitability | NO-GO. No successful live suitability evidence, no new inference authorization, zero provider contacts in this review. |

## Fresh offline checks

Read AGENTS, supplied dis-os-sprint instructions, HANDOVER, original review, fix evidence, adapter/allocation/benchmark paths, relevant contracts and retained browser fixture startup evidence. Source/model strings treated as data. One fresh probe invocation: `backend/.venv/Scripts/python.exe .cache/independent-ollama-decb75d/probes.py`, with `PYTHONDONTWRITEBYTECODE=1`. It replaces native sync/async httpx2 network transports with hard failures, uses HTTP MockTransport exclusively, and invokes the real benchmark CLI main/config loading and adapter. Child interpreters install the same network guard. No application servers, browsers or full suites were started. The script's assertions passed, including assertions reproducing the remaining diagnostic defects. This is independent execution, not reuse of the 24 recorded regressions.

- First CLI journal consumed twelve mock POST slots; a fresh journal using the same configuration/ledger was rejected before creation and sent zero POSTs.
- Three fresh subprocesses invoking actual benchmark CLI paths against a capacity-three ledger dispatched a combined **three mock POSTs (1+2+0)**. Remaining zero. No refund or overdraw.
- An owned child exited abruptly with code17 inside mocked POST handling after reservation (no response or result publication). One of two slots remained. A new process/CLI invocation could dispatch only that one remaining slot. Ledger count remained exhausted afterward.
- Each mocked HTTP handler separately read the database and confirmed a committed reservation before handling metadata or POST. Journal-callback failure after reservation consumed its slot without network dispatch.
- Excess usage, invalid response role, unexpected thinking, uncertain transport, cancellation with late valid response each consumed one slot of two and returned no usable reply. A fresh ledger read still reported one remaining.
- Missing file, corrupt database bytes, inconsistent count exceeding capacity, held exclusive SQLite lock and injected INSERT-abort trigger all denied before any HTTP handler. No automatic database creation or reservation refund occurred. Normal configuration/adapter/benchmark paths never call create_allocation (inspection).
- The original ledger was opened **read-only**, showing capacity12/historical_count12 and zero new reservation rows. The original journal SHA256 remains `54eab32eedeedaebadf3521701c1c5febb4d2ec2082b1fb7a851952f41c94483`. Historical actual POST count remains unknown. Neither file was altered.
- Artificial sensitive/hidden-reasoning sentinel text was absent from recorded diagnostic JSON. Native provider transport attempts: zero.

Evidence: [probe source](probes.py), [observations](observations.json), [complete output](probe-output.txt), [CI query result](ci-snapshot.json). Newly generated journals contain fictional mock responses only and are not historical model outputs. Do not run these against a real provider. The script intentionally creates fresh exclusive fixture ledgers; rerunning it needs a new disposable directory.

## Remaining confirmed findings

### P2 — cancellation can leave a misleading terminal success stage

Sources: [cancellation and cleanup](C:/DIS-OS/backend/src/dis_os/ollama_provider.py:144), [success publication](C:/DIS-OS/backend/src/dis_os/ollama_provider.py:290).

Reproduction: allow metadata; in the POST mock set the cancellation event, await, catch cancellation and return a structurally valid envelope. The adapter caller correctly receives CancelledError, no reply, and one slot stays consumed. However generate() completes during the finally/gather cleanup and sets last_observation to `stage=validated_untrusted`, `schema_valid=true`. There is no terminal cancellation field or failure code. Fresh observed result is in observations.json `late`.

Complete payload validation really happened, so schema_valid alone is not false. The defect is the absence of an overriding terminal cancelled/withheld outcome: the published last stage describes successful payload validation while the operation was cancelled. This fails the requested truthful cancellation/late-response status boundary. It is not a release, authority or allocation bypass. This was identified as a limitation in the original review and remains present after the usage correction.

### P2 — allocation denial retains a prior attempt's successful observation

Sources: [reservation failure before observation reset](C:/DIS-OS/backend/src/dis_os/ollama_provider.py:122), [benchmark result copying and exhaustion stop condition](C:/DIS-OS/backend/src/dis_os/ollama_benchmark.py:151).

Reproduction: successfully use an adapter against capacity one, then call it again. Reservation correctly raises PilotFailure, but last_observation remains the first attempt's validated_untrusted state, HTTP200s, generation_dispatched=true and token counts. The real CLI also demonstrates this after the interrupted-process restart: it has one remaining slot, successfully dispatches once, then writes eleven failed task result rows carrying the successful prior attempt's observation. See restart.jsonl. Those later tasks had no dispatch or fresh reservation. The top-level passed=false/error remains truthful, but the attached attempt/stage/dispatch/usage attribution is false for those rows. The intended stop-on-exhaustion check looks for failure_code in last_observation, which this failure path never sets.

Practical impact: downstream benchmark counts can double-count old generation/usage and misdiagnose exhaustion as completed validation. Actual ledger accounting stays correct. This is a diagnostic integrity defect, not additional model execution.

## Repaired usage boundary

With prompt_eval_count1000001 and eval_count1, the entire reply is withheld: PilotFailure, `stage=contract_validation`, schema_valid false, safe `Ollama response failed final reply validation` code. Invalid assistant role and thinking-field envelopes also fail safely. Success is no longer marked before ProviderReply's usage constraints validate. Original simulator defaults and application verifier/composition were not changed by this correction diff; the pilot remains absent from application startup.

## Operator trust and allocation limitations

The explicit create command refuses an existing path and is never called at benchmark startup. Its authorization identifier is an operator assertion, not cryptographic evidence of founder approval. The allocation is the selected ledger file; privileged replacement, editing or restoration from a stale copy can alter allowance. These are documented limitations of a trusted local operator, not protection provided by the ledger. Fresh journals do not bypass the selected ledger, while a newly created ledger requires the separate explicit operator action. No such real allocation was created here; only disposable fictional test ledgers.

Reservations are conservative usage slots, not proof of server receipt, completed response, billing or successful validation. Client cancellation cannot establish server compute termination. Existing deadlines cover active requests after the instance lock; no new claim of global serialization across independent processes or server workload enforcement is made.

## Retained full-gate failure — separate unresolved readiness issue

Inspected `.cache/ollama-allocation-fix-normal/full-gate.txt`, `frontend/test-results/storage-SQLite-mode-switch-1c0e4--same-address-mode-switches-desktop/api-startups.json`, and `frontend/tests/storage.spec.ts:99` / `backend/tests/storage_browser_server.py:26`.

The first SQLite start completed in4152.236ms with health200; the memory start completed in3788.852ms with health200. The third SQLite launch reached5012.977ms with exit=null/alive=true and no stderr. Its last stdout phase was **actual API import complete at2541.982ms**; no API composition-complete phase or Uvicorn bind line had been captured. Thus the retained evidence indicates the process had not exited and had progressed through API import; composition completion/binding had not been observed by the deadline. It does not establish why composition was delayed, a database lock holder, port failure, contention, eventual success or production behavior.

The changed files are allocation/provider/benchmark, their tests and docs; neither the storage fixture nor api.py imports those provider modules. No demonstrated direct execution connection to these changes was found. That is not proof of harmlessness or a causal explanation. The local gate remains failed and the readiness issue remains unresolved. No services were restarted or full suite repeated for this review.

## CI and preservation

One GitHub Actions read for exact SHA `decb75d53e2e7955a52dc0c9312e390d3a108703` returned workflow_runs=[]; no run/job URLs, attempts or conclusions were available. No polling, wait, workflow trigger or retry. Absence of a visible run does not establish quota, configuration or runner failure.

Before/after local branch and HEAD match the requested checkpoint. Source working tree remains clean, with only ignored .cache review additions. Main remains `7e19dcdd7297ae916a8df14535fe13517ff12b36`; checkpoint/pre-authentication peeled target remains `934cd0cb266fc020e1be067f98963d5f7dedbea2`. Git emitted an unreadable user-level ignore-file warning; repository .gitignore and git check-ignore still confirm this review directory is ignored. No source/docs, existing evidence, credentials or private configuration edited. No dependencies installed, founder services/data touched, commits/pushes/merge/PR or Groq work. Stop for the user's next decision.
