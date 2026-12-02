# ADR0022: isolated opt-in Ollama Business Analyst pilot

Date: 2 December 2026. Authorized fictional-data pilot only, separate feature branch.

Use the existing SpecialistProvider execute boundary with an opt-in Ollama adapter and an explicit local configuration. Do not compose it into normal council execution: simulated defaults and approved registry time/budget ceilings stay unchanged. Only the Business Analyst case-domain projection is permitted. Existing service authorization, current-authority checks, recursive projections, deterministic verifier and atomic audit remain mandatory before any future live-council integration.

Endpoint origins are pinned by SHA256, with addresses held only in ignored local configuration. No caller URL, proxy environment, redirects, retries, model management or cloud fallback. Generation uses only /api/chat, non-streaming structured JSON, think:false, bounded context/output, total deadline, response bytes and sequential requests. Metadata calls are read-only. Server compute cancellation is not guaranteed by client cancellation.

Add an explicit versioned untrusted-local-model output label, retaining legacy simulated defaults/history. Validate the strict output contract; validation is not factual verification. Facts still require exact accessible eligible non-synthetic quotations; explicit assumptions and calculated metrics retain existing rules. No hidden reasoning is requested, exposed or retained; unexpected thinking is rejected without retaining its text.

The stand-alone benchmark uses six authored fictional tasks twice, an append-before-dispatch attempt journal, at most twelve sequential requests, no retries. Independent expected properties check contract and template selection/assumption discipline; they do not establish semantic truth or business accuracy. Server timings and token counts are untrusted reported observations, not invoices. Readiness and naturally observed model residency are separate from file size. Keep failure counts and incomplete/blocked work explicit. Recommend future limits only; do not raise council limits or activate a live specialist in this task.

No new dependency: use existing locked httpx2/Pydantic. Mandatory tests inject HTTP responses and need no Ollama server. Local LAN HTTP is unencrypted and unauthenticated; never send founder/real data. External provider interoperability, malicious-server guarantees, professional judgment and production readiness remain unverified.
