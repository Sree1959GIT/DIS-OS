# ADR 0007 — approved simulated council and deterministic verification

Date: 17 November 2026. Status: accepted for Sprint 3 local demo.

Keep the modular monolith and in-memory ports. Add immutable versioned team/snapshot/run contracts, a scoped council adapter, an asynchronous bounded coordinator and an injectable provider interface. Only the deterministic simulator is configured. No provider SDK, external calls, credentials, retrieval or promotion capability is installed.

Risk completes its initial review before seeing peer conclusions. Risk, Verifier and Advisor are mandatory; other preparation roles are editable/removable. User approval binds one team version, case version and exact context. UUID idempotency, expected versions, append-only events and explicit parent-run amendments prevent duplicate work and silent reruns. Concurrency, deadlines, conservative simulated usage reservations and finite process caps bound local work. Cancellation is a terminal control event, not rollback.

Enforce a deterministic server boundary independent of the Verifier specialist. Accept facts only as exact quotations from selected eligible accessible current evidence; preserve all synthetic/stale/approval safeguards. Accept assumptions only with explicit captured labels or a fixed template, and numbers only as exact saved calculation metrics. Other explanation sections use finite templates. Advisor may select only verified structured items. Reject untrusted executable/tool/extra fields. Reauthorize history and withhold invalid factual output without rewriting the original record.

This restrictive contract sacrifices free-form synthesis and inferred entailment to make simulated verification testable. It does not certify business truth, statistical independence, live model capability or improved accuracy. A future live provider needs separately approved consent, redaction, pricing/tokenization and evaluation; this sprint does not authorize that work. See `docs/architecture/SPECIALIST_REGISTRY.md` for exact limits, failure policies and contracts.
