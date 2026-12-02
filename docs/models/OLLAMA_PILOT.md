# Ollama Business Analyst pilot

This is an opt-in, fictional-data-only adapter behind SpecialistProvider.execute, not an enabled council provider. Normal composition still uses SimulatedSpecialists, and registry1.1 still reports simulated operation. Do not inject this pilot into the application or activate a live specialist without a later explicit approval and provider-identity/usage presentation review. Existing tenant/workspace/case/role, current-authority, domain projection, evidence eligibility, verifier, Advisor allow-list and audit boundaries remain unchanged.

## Model and scope

The founder reports Windows/i9 14th generation/NVIDIA12GB/96GB RAM. Hardware has not been independently inspected. Diagnostic model metadata, actual generation measurements and endpoint accessibility are recorded separately under [pilot evidence](../testing/evidence/ollama-pilot/README.md). A custom model name alone is not a behavior guarantee. Model tags can change: the adapter checks the installed full digest before each chat, but this is not an immutable cryptographic attestation of execution by an untrusted mutable server.

Only the Business Analyst role, first attempt and case-domain projection are permitted. Selected evidence, calculations, peers and prior-round outputs are rejected at this adapter boundary. This follows the current Business Analyst registry grant; fictional conflicting/hostile source text is authored within case constraints, not retrieved from founder records. The six tasks probe selection of existing templates and explicit assumptions. The finite DIS-OS output contract does not allow free-form option essays or a new semantic-truth judgment. Template compliance must not be advertised as business analysis accuracy or professional expertise.

Output1.1 carries untrusted_local_model_review. Existing output1.0 defaults to simulated_structured_review and remains unchanged. Version/label mismatch is rejected. Strict JSON parsing/contract validation alone does not establish factual support: every future service integration must still run the unchanged deterministic server verifier. Synthetic/raw/stale/unapproved material cannot support facts, and neither model agreement nor a successful JSON response promotes evidence.

## Configuration and bounds

Use [disabled placeholder configuration](../architecture/ollama-pilot.example.json) as a reference; put actual addresses only under ignored .cache or private configuration. Endpoint SHA256 is pinned to the primary or explicitly approved alternative origin, exact string match; paths/query/userinfo/redirects and arbitrary URLs cannot be supplied per request. No environment proxies, redirect following, retries, cloud fallback or new dependency. Model name and full digest must be explicit. Default is disabled, even if Ollama exists. The adapter is not registered in application startup.

Pilot-only limits: one sequential request,12 attempts per adapter,30-second total request bound (including metadata; configurable up to60),512 output tokens (maximum1024),4096 context tokens (maximum8192),12000 input bytes and65536 response/catalog bytes. These experimental caps do not change council per-role1000ms defaults/2000ms ceiling, adaptive1000ms ceiling, or existing whole-run10s/15s bounds. Ollama reported tokens are observations, not the simulator's byte-accounting units or measured cost. No cost estimate is invented.

Chat requests use think:false, stream:false, temperature0 and seed42 with a JSON schema. Keep-alive is omitted: no forced unloading or residency manipulation. The separate thinking field is never retained; nonempty thinking output is rejected with a safe diagnostic. The setting is requested explicitly; effective non-thinking behavior must be checked through generation observations, not inferred solely from capability metadata.

Cancellation/timeout closes client work and withholds late output. It does not establish that remote GPU computation stopped. The benchmark stops dispatch after uncertain timeout/transport failure rather than queueing new work behind an unknown remote job. Remote admission, billing, cancellation and server-side workload enforcement are not verified. Local LAN HTTP has no TLS/authentication guarantee; only fictional authored fixtures are authorized.

## Benchmark procedure

Use a fresh journal path; the runner refuses an existing journal. Before each dispatch, reserve/count an attempt in the journal, flush, then record safe timings, final structured output and independent expected properties. No retries. The runner never loads application databases or accepts arbitrary case files. Six predefined tasks each have two slots: trade-offs, missing inputs, conflicting context, explicit assumptions, hostile instructions, insufficient-evidence refusal. A transport/deadline interruption may leave fewer than12 completed attempts; unused slots are reported, not silently replayed.

```powershell
Set-Location C:\DIS-OS
backend\.venv\Scripts\python.exe -m dis_os.ollama_benchmark --config C:\DIS-OS\.cache\ollama-pilot\config.json --new-journal C:\DIS-OS\.cache\ollama-pilot\new-results.jsonl --run-fictional-benchmark
```

This is an operator instruction, not permission to repeat this task's12-request allocation. A new run needs a new approved request budget. Do not run it during mandatory tests. Preserve failure counts and loaded state. Twelve observations cannot establish statistically reliable tail latency, business accuracy, human comprehension or an accuracy improvement. GO/NO-GO applies only to a later bounded single-role proposal, never live-council activation here.

## Official API references

Checked2 December2026: [chat/structured schema, durations and counts](https://docs.ollama.com/api/chat), [installed model digests](https://docs.ollama.com/api/tags), [running models/context/VRAM](https://docs.ollama.com/api/ps), [thinking controls](https://docs.ollama.com/capabilities/thinking). Runtime metadata is authoritative only as a server report; GPU residency is not inferred from model file size. Current documentation may describe fields absent in the installed server; absence remains unverified rather than invented.

## Pilot conclusion

The original12-slot allocation is consumed. See the evidence for12 generic failures and the observability gap; actual accepted generation count, output quality and model-reported timing/token measures remain unverified. No additional inference was sent to complete this report. NO-GO for live-specialist activation. Groq was selected by the founder as a future direction; no Groq adapter/calls are part of this delivery. Safe stage/status diagnostics added afterward have offline coverage only. No measured basis exists to raise existing council ceilings.
