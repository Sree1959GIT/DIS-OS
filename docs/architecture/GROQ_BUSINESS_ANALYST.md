# Groq Business Analyst — fictional MVP milestone1

ADR0023 authorizes this opt-in case workflow, not council-wide activation, research, voice or Sprint5. Default council remains simulated. No real founder material or automatic decision/execution/promotion is permitted.

## Workflow and limits

Create2–6 options/constraints and up to8 explicit assumptions in the existing case/claim forms. Open **Optional Business Analyst (Groq)**, inspect the exact preview, confirm fictional data/external transmission and give an approval reason. A changed case/assumption invalidates approval. Each preview executes at most once; reuse returns409. Refresh/reopen uses GET without inference. The user’s separate choice remains untouched.

One model **openai/gpt-oss-20b**, fixed HTTPS Groq chat-completions endpoint, strict JSON schema, include_reasoning:false, reasoning_effort:low,512 completion tokens. No tools, streaming, retries, redirects, environment proxies or fallback. Only question/options/constraints/assumption text is sent; tenant/user identities, source text, nested evidence/calculation lineage and peers are excluded. The local record retains exact input IDs/versions/digest, consent reason, approval/result timestamps and audit references.

The model organizes exact user statements into per-option considerations and fixed questions about cost/capacity/evidence/reversibility. It cannot invent prose, numbers, assumptions or a winner. Additional server verification rejects missing/duplicate options and forged indices; the established mandatory verifier checks the derived assumption/note envelope. These are reference/eligibility checks, not semantic truth or expertise. User context remains unverified and factual_support_eligible=false. Empty considerations explicitly remain unknown. This narrow output is intentional, not an unrestricted analyst essay.

The workflow shares the existing council concurrency semaphore, retains1000ms including capacity wait,4096 server units (16384 combined serialized prompt/schema plus output bytes),6000 preview-input bytes and32768 response bytes. It does not increase council ceilings. Provider token observations are separate. Cancellation withholds late results but does not prove remote compute stopped. Pending work is interrupted on restart under system actor9000, never auto-resumed. Required business/audit writes use short shared transactions; no lock spans provider await. An external POST cannot be undone by a later local commit failure; inspect accepted history/reservation instead of resubmitting blindly.

## Official documentation checked3December2026

[Model](https://console.groq.com/docs/model/openai/gpt-oss-20b), [strict schema](https://console.groq.com/docs/structured-outputs), [reasoning suppression](https://console.groq.com/docs/reasoning), [account limits](https://console.groq.com/docs/rate-limits). Published free-plan limits are30RPM/1000RPD/8000TPM/200000TPD, subject to actual organization settings. Neither a key nor public documentation establishes founder Free status. Published token speed is not measured workflow latency. No paid request/upgrade/fallback is authorized.

## Founder setup — live acceptance remains blocked until verified

Implementation environment had no GROQ_API_KEY/DIS_OS_GROQ_CONFIG; Free-account verification unavailable. No key is requested in chat. Verify the organization is Free and inspect its exact console limits first. Then use a separate loopback API terminal, fresh fictional application database and distinct ports; preserve founder services/store.

From C:\DIS-OS, explicitly create the ignored directory and one milestone ledger:

```powershell
New-Item -ItemType Directory -Path .private/groq-mvp1
backend/.venv/Scripts/python.exe -m dis_os.groq_provider --create-allocation C:\DIS-OS\.private\groq-mvp1\allocation.sqlite --confirm-authorization founder-groq-mvp1-eight-attempts-2026-12-03
```

The command refuses any other path or an existing file. All processes/app stores/journals/diagnostics share this fixed ledger. Startup never creates or replenishes it. Eight committed reservations maximum, before any POST, no refunds for failure/cancel/interruption/uncertain dispatch. Missing/corrupt/mismatched/locked state fails closed. Failure halts further dispatch pending review. Never delete/edit/restore a stale copy to resume this authorization. A local file-owner/operator is trusted; this is not tamper-proof billing control. Do not fabricate multiple approvals by invoking internal allocation functions.

After Free verification only, save ignored `.private/groq-mvp1/config.json`:

```json
{
  "enabled": true,
  "verified_free_account": true,
  "allocation_path": "C:\\DIS-OS\\.private\\groq-mvp1\\allocation.sqlite",
  "model": "openai/gpt-oss-20b"
}
```

Set DIS_OS_GROQ_CONFIG to that absolute file path in the isolated API terminal. Supply GROQ_API_KEY only through that server-process environment using your local secret manager/secure prompt. Never use a command-line literal, source/config file, frontend variable, screenshot, log, CI or chat. No dotenv discovery is performed. Unset both variables to disable. Existing local run scripts support separate data paths/ports; do not restart founder services. Demo identity remains insecure and fictional even with a provider key.

The authored [fixture plan](../testing/evidence/groq-mvp/FIXTURES.json) precedes live requests: at most2 diagnostics, reserve at least6 of8 slots for application verification, stop on first actionable failure. A successful history GET is not another inference. If measured live work cannot fit1000ms, stop and prepare a separately approved bounded configuration proposal; do not silently raise limits. No successful live suitability claim exists here.

## Durable history and remaining limits

Reservations retain unique application request IDs, preventing the same restored preview from acquiring another slot. Pending/interrupted records report dispatch **unknown**, rather than inventing false/zero dispatch. Completed attempts retain their own envelope/usage/wall observations; available validated prompt/completion/queue/total seconds and total tokens are separate server reports. A reservation is not proof of server receipt, successful inference or billing. The private ledger and application store are separate durability boundaries; an interrupted run can be reconciled by request ID without refunding allowance.

For an isolated local-demo review after Free verification, set these in the **API terminal only** (the two Groq variables must not be placed in the frontend terminal):

```powershell
$env:DIS_OS_GROQ_CONFIG = 'C:\DIS-OS\.private\groq-mvp1\config.json'
$groqSecret = Read-Host 'Groq key for this API process only' -AsSecureString
$env:GROQ_API_KEY = [System.Net.NetworkCredential]::new('', $groqSecret).Password
$env:DIS_OS_STORAGE = 'sqlite'
$env:DIS_OS_DATA_PATH = 'C:\DIS-OS\.private\groq-mvp1\fictional-review.sqlite'
$env:DIS_OS_WEB_ORIGIN = 'http://127.0.0.1:15183'
backend/.venv/Scripts/python.exe -m uvicorn dis_os.api:create_app --factory --host 127.0.0.1 --port 18010
```

In a separate frontend terminal with no API key:

```powershell
$env:DIS_OS_API_PORT = '18010'
$env:DIS_OS_WEB_PORT = '15183'
npm --prefix frontend run dev
```

Review `http://127.0.0.1:15183/?view=cases`. If a chosen port is occupied, select another unused pair and update the explicit origin/proxy consistently; never terminate an unknown service. The convenience run.ps1 API command is fixed at8000, so the explicit Uvicorn command above supplies the separate port. On closing the owned API, remove its GROQ_API_KEY environment value; never save the key with the configuration.

Typed per-record immutable revisions use existing namespaced SQLite StateMap `groq_ba_v1_revisions`, within the shared transaction/audit coordinator; no migration or founder-store conversion. Memory mode resets; SQLite retains exact snapshots/results. Historical reads recheck current and exact historical case, assumptions and linked evidence/source access. Client scope/request ownership clears denied state and rejects older responses. Old records are never reassigned to a newly authenticated user. Real-provider/human/production/MFA/recovery checks and historical Windows startup/context-close uncertainty remain separate. See HANDOVER and [verification evidence](../testing/evidence/groq-mvp/README.md).
