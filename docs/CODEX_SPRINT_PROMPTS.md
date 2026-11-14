# DIS-OS Codex Sprint Prompts: Decision Memory Revision

Use one prompt per session. Work only in the DIS-OS repository. Founder-OS and BOLT are read-only references; never modify, copy wholesale, commit, push to, or use them as working directories.

Use GPT-6.1 Sol / High for Sprints 0–3. Use GPT-6 Astra / High for the Sprint 4 major review.

## Sprint 0 — foundation and governed-memory contracts

/goal Complete DIS-OS Sprint 0 only. Read DIS_OS_REARCHITECTURE.md, AGENTS.md and HANDOVER before writing code. Build a Windows-first React/Vite + FastAPI modular-monolith foundation with tenant-aware interfaces, fake/in-memory adapters, health/version APIs, CI, local setup/run scripts, accessible shell and seeded demo tenant. Create concise AGENTS.md plus architecture, threat-model, evidence-policy, domain-policy, data-schema, test-strategy, ADR and HANDOVER documents.

Make Governed Decision Memory explicit in data contracts: Context Registry, context domains, lifecycle, authority, owner, freshness, role access, version and audit events. Do not implement vector retrieval, cloud models, web research, voice, autonomous agents or graph infrastructure. Add format, lint, type, unit, API-contract, RBAC-negative and browser smoke tests. Run all checks, update HANDOVER with test evidence and Windows acceptance steps, then STOP.

## Sprint 1 — cases, evidence and context registry

/goal Complete DIS-OS Sprint 1 only. Implement tenant-isolated Decision Cases, options, constraints, sources, evidence excerpts, claims, Context Registry records and append-only audit events. Implement lifecycle states: draft, extracted, validated, canonical, expired and retired. Build browser workflows for cases, sources, provenance, assumptions and audit history.

Enforce tenant, role, authority, freshness and case filters for every read. Raw or extracted items cannot be returned as authoritative evidence. Do not add LLM synthesis, live research or automatic promotion. Prove cross-tenant/direct-ID denial, lifecycle behavior, audit integrity and end-to-end case creation. Run all gates, update HANDOVER and STOP.

## Sprint 2 — deterministic quantitative lineage

/goal Complete DIS-OS Sprint 2 only. Implement versioned deterministic engines for weighted option comparison, expected monetary value/decision trees, seeded Monte Carlo percentile outputs and Bayesian updates only where explicit inputs permit. Every result must write Quantitative Lineage: input references, units/currency, formula/version, seed, timestamp and output.

Show ranges, sensitivity, trade-offs, assumptions and “what would change this,” without false precision. Add model-applicability rules that decline calculations when inputs are insufficient. Add known-answer, boundary, monotonicity, conversion and reproducibility tests. Do not add opaque confidence scores, game theory or ABM. Update model cards, HANDOVER and Windows acceptance steps, then STOP.

## Sprint 3 — bounded council and verification

/goal Complete DIS-OS Sprint 3 only. Implement a versioned Specialist Registry with typed contracts, permitted context domains, least-privilege tools, time/cost budgets and failure policy. Implement team proposal, user approval/edit/remove/add, bounded parallel runs, activity events, cancellation and amended re-runs.

Include Evidence Librarian, Quantitative Analyst, Business Analyst, independent Risk/Devil’s Advocate, Decision Planner, Verifier and concise Advisor. Every output must use claims/evidence/assumptions/calculations/uncertainties/counterarguments. The verifier must block unsupported claims, stale canonical sources, unresolved citations, unlabeled assumptions and unlineaged numbers. Add adversarial retrieval/prompt-injection, evidence-policy, E2E and concurrency tests. Update HANDOVER and STOP.

## Sprint 4 — decision records and calibration

/goal Complete DIS-OS Sprint 4 only. Implement immutable decision records separating evidence, assumptions, recommendation, dissent, user choice, uncertainty, leading indicators, review date and “what would change this.” Add outcome check-ins, prediction-versus-outcome views, versioned golden evaluations, calibration reports, routing metrics and controlled promotion/rollback for prompts, registry rules and model versions.

Build a blinded A/B evaluation harness comparing retrieval-first and Decision Memory paths. Report unsupported-claim rate, citation precision, freshness compliance, context relevance, completion time and comprehension. Do not claim improved decision accuracy without measured outcome evidence. Complete a major Windows gate, update HANDOVER and STOP.

## Sprint 5 — optional voice and consented research

/goal Complete DIS-OS Sprint 5 only if Sprint 4’s major gate is explicitly accepted in HANDOVER. Add optional, interruptible voice and consented research without making either a dependency for the visual workspace. Research must be user-approved, allow-listed, budgeted, time-stamped, citation-captured and stored as draft/extracted memory only; it cannot be promoted automatically.

Use simulated audio/research adapters in CI. Test consent, redaction, interruption, research prompt injection, fallback, latency and accessibility. Measure cost/latency, complete the major Windows gate, update HANDOVER and STOP.
