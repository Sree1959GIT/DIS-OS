# DIS-OS project instructions

- Only DIS-OS is writable. Founder-OS and BOLT are read-only references: never modify, branch, push to, delete from, or use them as the working directory.
- Complete exactly the requested sprint, update `docs/planning/HANDOVER.md`, summarize and stop. A later sprint requires a new request.
- Before coding, read in order: `docs/DIS_OS_REARCHITECTURE.md`, `docs/CODEX_SPRINT_PROMPTS.md`, `docs/DIS_OS_CODEX_OPERATING_GUIDE.md`, HANDOVER if present, then documents routed by the sprint. Report the exact path and stop if a required document is missing.
- Business domain only. Legal/Career, political use cases, legal advice, voice, live research, autonomous actions, custom training, graph, agent-based modelling and game theory remain deferred unless explicitly gated.
- Govern one tenant-isolated Decision Memory model through typed Case Context, Canonical Evidence, Quantitative Lineage, Domain Policy, Risk and Dissent, and Decision/Outcome History views. Retrieval material/embeddings are never authoritative truth.
- Lifecycle: draft → extracted → validated → canonical → expired/retired. Research/agent outputs cannot self-promote. Only authorized, canonical, explicitly authoritative, current approved sources support factual claims.
- Require source, named owner, freshness dates, role access, authority, version, audit references, consent and retention basis. Historical decisions/outcomes are append-only; corrections are new events.
- Material claims need allowed evidence, an explicit assumption label, or omission. Calculations need input/version lineage, units, formula/model version, timestamp and seed where applicable. Identical inputs/seeds must give reproducible outputs.
- Authorize tenant, workspace and role before retrieval, generation, export and audit access. Deny by default; never trust client identity metadata.
- No secrets in code, fixtures, tests, logs or commits. Provider credentials remain server-side, never frontend variables. External models/research need explicit consent, redaction, budgets and audit. No connector without an approved sprint requirement and least privilege.
- Show concise evidence, assumptions, calculations, uncertainty, objectives and status, never private chain-of-thought. Use plain-English UI copy.
- Write typed production-quality code within scope; no placeholder feature stubs. Every defect fix requires a regression test. Never weaken, skip or disable tests.
- Mandatory closing gates: format, lint, type, unit, API-contract, authorization-negative and browser E2E via `scripts/check.ps1`. Tests must need no cloud APIs, external models, microphones, GPUs, Docker or live research.
- Record major choices in `adr/`. HANDOVER needs working behavior, actual test evidence, limitations, risks, decisions, next steps and Windows acceptance. Document blocked options and finish safe work without guessing.
- Sprint 0 demo adapters are synthetic, loopback-only and non-durable. They are not production identity/storage or durable audit. Do not deploy or accept real data.
