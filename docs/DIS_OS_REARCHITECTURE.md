# DIS-OS Architecture Amendment: Governed Decision Memory

## Decision

Adopt a governed, tenant-scoped Decision Memory layer. This enhances the original planner -> specialist agents -> verifier -> advisor design; it does not replace deterministic analysis, verification, or human decision-making.

## Revised architecture

    User workspace
      -> Case intake and consent
      -> Orchestrator and user-approved specialist team
      -> Verification and advisor synthesis
      -> Immutable decision record and outcome review

    All specialists use:
      Governed Decision Memory / Context Registry
        - Case Context
        - Canonical Evidence
        - Quantitative Lineage
        - Domain Policy
        - Risk and Dissent
        - Decision and Outcome History

The context domains are typed, permission-scoped views over one tenant-isolated data model. They are not separate LLMs, separate agent databases, or unrestricted autonomous systems.

## Context Registry

Every knowledge item must record: tenant/workspace, context domain, source, access class, authority status, named owner, created/effective/review/expiry dates, evidence strength, relationships, version, audit history, consent, and retention basis.

Embeddings and chunks are retrieval aids only. They are never authoritative records by themselves.

## Knowledge lifecycle

    draft -> extracted -> validated -> canonical -> expired or retired

Only canonical, non-expired, authorized sources may support an authoritative claim. Research and agent outputs start as draft/extracted and cannot self-promote.

## Specialist contract

The orchestrator selects agents from a versioned registry. Each has typed inputs/outputs, allowed context domains, least-privilege tools, timeout, cost budget, and failure policy.

Every output includes: claims, evidence references, assumptions, calculations, uncertainties, counterarguments, questions, next actions, and status.

The verifier blocks final output when material claims lack allowed evidence, an assumption label, or calculation lineage.

## First-release scope

Business domain only:

- Decision cases, options, constraints, and evidence
- Case Context and Canonical Evidence
- Quantitative Lineage for deterministic engines
- Risk and Dissent
- Immutable decision records
- Outcome check-ins and evaluation harness

Defer separate-brain infrastructure, automatic promotion, unrestricted ingestion, graph infrastructure, live research, Legal/Career packs, voice, fine-tuning, game theory, and agent-based modelling.

## Governance and security

- Authorization precedes retrieval, generation, export, and audit access.
- Credentials remain server-side.
- Redact sensitive data before optional cloud use.
- Research needs visible user consent, allow-lists, and cost/time limits.
- Retrieval filters tenant, role, domain, authority, freshness, and case relevance before semantic ranking.
- Audit events are append-only.
- Never expose hidden chain-of-thought; show concise objectives, evidence, assumptions, calculations, uncertainty, and status.

## Evaluation gate

Do not promise generic “decision accuracy.” Measure unsupported-claim rate, citation precision/completeness, freshness compliance, retrieval relevance, deterministic-engine accuracy, routing quality, forecast calibration, user comprehension, and isolation violations.

Before making Decision Memory the default, run a blinded comparison against the earlier retrieval-first architecture. Require:

- At least 15% relative reduction in unsupported material claims
- At least 10 percentage-point increase in citation precision
- No material decline in task completion time or user comprehension
- No tenant, authorization, or audit regression
- Identical deterministic results for identical inputs and seeds

## Sprint 3 implemented boundary — 17 November 2026

The existing case/quantitative modules now compose a scoped council module: versioned registry/plans/runs, in-memory adapter, deterministic simulated provider, asynchronous bounded coordinator and mandatory server verifier. Risk runs before peer conclusions. Explicit user approval binds the team and exact context. Two concurrent attempts globally, deadlines, conservative simulated usage reservations, idempotency, cancellation and linked amended reruns bound work. Advisor selects only server-verified structured items. No external provider, autonomous tool execution, evidence promotion or Sprint 4 outcome/calibration work is configured. See [Specialist Registry](architecture/SPECIALIST_REGISTRY.md), [simulator model card](models/COUNCIL_SIMULATOR.md) and ADR 0007 for contracts, exact limits and failure semantics.

## Sprint 3 acceptance corrections

Provider input1.1 now projects numerical context rather than forwarding full calculation history, then recursively enforces registered domains at tool/provider boundaries. User history retains full scoped lineage. Run3.1 tracks verification phase explicitly and releases output only after final complete-set verification; historical3.0 outcomes are retained and interpreted conservatively. The view separates original execution from current eligibility, and the client reconciles selected analysis with current authorized responses using fail-closed request ownership. ADR0008 records the bounded correction; no role expansion, live provider, optional focus change or Sprint4 work is included.
