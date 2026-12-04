# Conversation-first planning amendment — 4 December 2026

[ADR0023](../adr/0023-advisor-conversation-and-planning.md) and the [founder review guide](design/ADVISOR_CONVERSATION.md) add a deterministic text conversation before the first saved proposed team. `/?view=conversation` is the primary entry; earlier case workflows remain available. The server previews and retains a separately typed immutable, scoped advisor plan with exact context/approval history. It is not an executable Council TeamPlan and grants no tools or execution. Anonymous exploration has no remembered profile; authenticated context is explicitly selected and reauthorized. No provider, voice or later comparison/roadmap functionality is added. Schema/storage/security details are in the corresponding current contracts.

# Local fictional authentication amendment — 1 December 2026

ADR0019 implements the approved offline OIDC/code+PKCE and durable opaque-session foundation on the isolated feature branch. See [operations and actual boundaries](architecture/LOCAL_AUTHENTICATION.md). Demo and authenticated stores/actors remain separate; no external provider, production identity, founder-store migration or Sprint5 authorization is implied. Historical stage plans below remain evidence, not instructions to expand this task.

# DIS-OS Architecture Amendment: Governed Decision Memory

Current local-development storage amendment (29 November 2026): [ADR0017](../adr/0017-local-sqlite-persistence.md) and [storage contract](architecture/LOCAL_STORAGE.md) supersede process-local-only statements for explicitly selected SQLite mode. In-memory adapters remain for isolation. The Windows launcher selects SQLite; demo identity, simulated providers and real-release blockers remain unchanged.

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

## Approved Sprint 4 direction — documentation only

[ADR0009](../adr/0009-adaptive-review-and-longitudinal-decision-contracts.md) records the approved amendment, trade-offs, traceability and three substantial implementation stages. No application feature is implemented or authorized by this documentation checkpoint. The historical sections above describe implemented scope at their dates; the following is the proposed Sprint4 contract. [Schema](architecture/DATA_SCHEMA.md), [registry](architecture/SPECIALIST_REGISTRY.md), [policy](governance/DOMAIN_POLICY.md), [evaluation specification](../evals/README.md) and [Sprint4 goal](CODEX_SPRINT_PROMPTS.md#sprint-4--decision-records-and-calibration) hold the corresponding details.

### Adaptive review, unchanged safeguards

Quick assessment, Standard review and Deep review propose increasingly broad scoped coverage and at most one/two/three review rounds. A round is a bounded scheduled review pass, not an autonomous loop. Actual roles/rounds, routing reasons, omissions, time/cost constraints and exact case/evidence/calculation versions require user approval. Subject, impact, reversibility, uncertainty, available evidence and explicit preferences inform a deterministic explainable proposal; missing values remain unknown. Registered mandatory Risk/Verifier/Advisor, recursive domain projections, current eligibility, exact citations, budgets/retries/cancellation and server verification remain at every depth. Shared inputs/templates are not independent expertise. Simulated reservations are not measured cost or duration; unmeasured estimates display unknown. A requested plan that cannot fit approved registry/aggregate limits is declined or explicitly amended, never silently expanded or relabelled as a completed deep review.

### Comparison, choice and implementation sequence

Before selection, compare every option's feasibility, dependencies, resources, quantitative risk only where justified, labelled qualitative risk, mitigation cost and residual risk. Retain unavailable information and evidence-gathering actions. Preserve the original recommendation, supporting versions, assumptions, uncertainty, dissent, indicators, review date and what would change the recommendation. The user's explicitly recorded choice may differ, with a reason; it is a separate versioned record, never an inferred engine winner.

Only after selection create the detailed SMART roadmap: specific deliverables, measurable acceptance, feasible resources, relevance to the chosen objective and deadlines. Every milestone has a named accountable owner, dependencies, stage risks, mitigations, warning indicators and proceed/hold/revise/stop criteria. Reassess risk and highlight differences from the comparison, including new costs, timing or infeasibility. Require an explicit confirmation, amendment or reconsideration record before approval of that exact roadmap/risk revision. Reconsideration pauses planning; only a new explicit selection can change the chosen option. Approval records human intent, not evidence promotion or autonomous execution.

### Forecast commitments and outcome learning

Link decisions/options to exact evidence/calculation/input versions, acknowledged assumptions/values, metric definition, units/currency, baseline/as-of date, target horizon, method/version, uncertainty and invalidation conditions. If unsupported, record not estimable with an evidence-gathering plan, owner and review date. A baseline forecast describes expected conditions under its explicit scenario; an action-effect estimate separately names its contrast/causal assumptions and identification limits. Never derive causal effects or invent probabilities from a preference score, simulation percentile or classifier probability.

Freeze original forecasts. Append observations, revisions, external changes, implementation deviations and missing-outcome reasons. Compare only compatible metrics, units, populations and horizons. Outcomes from the chosen option are not observations of unchosen alternatives. Calibration/error measures, chronological backtests, simple baselines and future-data-leakage controls follow the evaluation specification; no general decision-accuracy claim follows. Keep original prediction-versus-outcome views, versioned golden evaluations, routing metrics, blinded A/B comparison and controlled prompt/registry/model promotion/rollback. Existing15% relative unsupported-claim and10 percentage-point citation-precision thresholds, no material timing/comprehension decline and zero isolation/audit regression remain unchanged. Unavailable real-provider/human evidence stays unverified and cannot approve the default-path gate.

### Delivery and prerequisites

Stage4A covers adaptive comparison and frozen decision/forecast commitments;4B covers confirmed roadmap/outcome loop;4C covers evaluation and controlled release. Each is a substantial browser/API slice with generated contracts, all gates and separately reviewable evidence; completing one is not Sprint4 acceptance. The later implementation request must authorize stages. None starts now.

Retain the existing modular monolith, adapter boundaries, demo identity and in-memory storage until separately authorized. All demo decisions/forecasts/observations/audit reset on restart. Persistent versioned storage, transactional audit, backup/recovery, retention/deletion and verified identity/consent are prerequisites for real longitudinal operation, not hidden Sprint4 infrastructure. Optional classifier/time-series interfaces are future specifications; Jev/Decider and ci-proto remain unevaluated candidates, with no adopted dependency, download, SDK, credentials or external call. Neutral geopolitical business-condition analysis is narrowly permitted as described in policy; political advocacy/persuasion, legal advice, live research, voice, autonomous actions and other deferred capabilities stay excluded.

## Stage 4A implemented boundary

The subsequent explicit Stage4A request authorizes the bounded implementation in ADR0010; the documentation-only checkpoint above remains historical. The existing council supports adaptive registry1.1/team4.0/run4.0/provider-input1.2 alongside legacy versions. A deterministic schedule validates all selected roles, actual rounds, retries and known projected input sizes against unchanged whole-run ceilings. Standard/two rounds is initially selected; the user can correct routing assumptions, depth and actual count before approving exact saved configuration/snapshots. No hidden budget multiplication or coverage reduction occurs.

Decision contracts/service/routes and a scoped append-only in-memory decision adapter compose the existing monolith. Deterministic Documentation Steward assembly freezes user-entered all-option assessments, recommendation/dissent, a separate explicit choice and conditional forecast/not-estimable commitments under Decision History. These are labelled illustrative, unverified and non-authoritative; the simulator does not supply professional judgments or establish semantic truth. Earlier case/evidence/calculation versions remain inspectable subject to current authorization and release policy. Stage4B/4C, persistence, real identity, live research/providers and accuracy/default-path release claims remain absent.

## Stage4B implemented boundary —21 November2026

The later explicit Stage4B-only request authorizes [ADR0012](../adr/0012-confirmed-roadmaps-and-outcome-review.md). It supersedes earlier forward-looking statements that roadmap/outcome workflows are absent; those sections remain historical. Stage4A remains the recovery baseline. Stage4B adds exact-selection SMART drafts, structural risk deltas, separate user confirmation and approval, amendments/reconsideration, manual milestone check-ins, frozen forecast revisions and append-only matched observations/corrections. [Outcome scores](models/OUTCOME_SCORES.md) implement descriptive Brier/MAE/RMSE only. Stage4C, complete Sprint4/default-path acceptance, real calibration, production identity/persistence and live providers remain absent.

The same governed ContextRecord envelope, server-derived authorization, current/historical ACL and release rules apply. Unknown required information blocks approval; deterministic assembly never invents owners, outcomes, probabilities, costs or causal conclusions. Current approval is derived separately from immutable approval history. A new selection, case/plan amendment, reconsideration, review expiry or ineligible parent invalidates current use. Named owners receive no external assignment. All records remain synthetic, unverified and non-authoritative. HANDOVER and durable4b evidence distinguish implemented/browser-tested behavior from human/environment/provider checks that remain unverified.

## Stage4C implemented demo evaluation boundary

The explicitly authorized Stage4C adds `evaluation_*` contracts, service, typed offline comparator and case-scoped in-memory adapter after Review. [ADR0014](../adr/0014-immutable-fixture-evaluations-and-demo-release.md) defines immutable setup/reports, rolling-origin baseline availability/purge rules, blinded manual fixture assessment, authorized adjudication and atomic case-local demo activation/rollback. New council proposals pin the active compatible simulator configuration before acquiring council locks; default depth changes its actual schedule while exact team approval and recursive provider filters remain. No live provider, retrieval/model adoption, production identity or persistence is added.

The fixed goldens and fixture adapter establish engineering mechanics only. Real default-path thresholds above are preserved and remain blocked pending representative comparator, qualified labels, human timing/comprehension, real outcomes/providers and agreed adequacy/noninferiority/uncertainty. See [evaluation model card](models/EVALUATION_HARNESS.md) and actual evidence under testing/evidence/sprint-4/4c. Sprint5 remains unauthorized.

Configuration4c-1.1 freezes existing run work limits with the versioned simulator configuration. The existing scheduler validates feasibility before save, reporting and release; future proposals inherit exact caps. Deep three rounds require an explicit15000ms duration allowance. No budget increases automatically and no historical configuration/run is rewritten. See the configuration-bounds evidence linked from the Stage4C index.

Stage4C evaluation-1.1 corrects historical cutoff snapshots, report exclusion accounting, exact threshold decisions, scoped release recovery and precommit response/audit preparation. See ADR0014. Real default-path release remains blocked.

## Authenticated-access design gate —30 November2026

Local-persistence engineering acceptance is recorded from accumulated independent review and final local verification, scoped to fictional local storage/history. [Acceptance record](testing/evidence/identity-design/README.md) distinguishes hosted/human/environment and historical reliability evidence. This does not accept real default-path release or all future production prerequisites.

[Proposed ADR0018](../adr/0018-authenticated-access-design.md) recommends external OIDC through the backend with opaque server-side sessions and application-owned memberships for the intended professional multi-user app. [Design](architecture/AUTHENTICATED_ACCESS.md), [proposed schema/demo transition](architecture/AUTHENTICATED_ACCESS_SCHEMA.md), [planned tests](testing/AUTHENTICATED_ACCESS_ACCEPTANCE.md) and [implementation goal/founder decisions](planning/AUTHENTICATED_ACCESS_GOAL.md) define a later substantial request. These are not implemented. Current runtime still uses selectable public demo identities and local-only composition. No provider, owner, registration, credential, paid service or new production mode is authorized by this amendment.

Authentication must preserve server scope and all historical/current ACL, synthetic provenance, lifecycle/authority and transactional guarantees. It cannot reattribute old demo approvals, create membership from email/claims, or silently treat a demo file as an authenticated store. No UI redesign or Sprint5 work starts at this decision gate.

# Intent-led advisor amendment —4 December2026

[ADR0022](../adr/0022-intent-led-advisor.md) adds a public unsaved structured conversation and an authenticated/scoped guided case journey over existing functional modules. Optional typed `DecisionIntent` is user context versioned with its case and exact council/comparison snapshots, never authoritative evidence. Business remains the only enabled domain; broader consequential decisions require separately approved policies. Simulator approval, budgets, recursive filtering, verification, history, current eligibility and separate explicit selection remain unchanged. No live providers, research, voice or autonomous actions are added.
