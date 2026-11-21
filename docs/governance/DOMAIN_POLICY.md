# Business policy — business-1.3 (Sprint 3)

Council analyst/steward permissions are limited to propose/revise teams, approve exact snapshots, cancel further work and explicitly amend a terminal run. Viewer/auditor may only inspect permitted teams/runs/events/output. Case audit remains steward/auditor. No role bypasses current or historical scope/ACL checks. Registered context domains and read tools also constrain output certification; an evidence-less role cannot certify factual evidence, and a non-quantitative role cannot certify numeric metrics. All runs remain synthetic/unverified and no authority or production identity permission is added. See `docs/architecture/SPECIALIST_REGISTRY.md`.

## Retained Sprint 2 quantitative policy

Sprint 2 adds only the four bounded quantitative families documented in docs/models/. Numeric inputs are explicitly acknowledged conditional assumptions, not automatic extraction or verified facts. Analyst/steward may prepare/revise inputs and run an exact authorized revision; Viewer/Auditor may inspect authorized inputs/results/history only. All prior case/evidence read, review and audit permissions below remain unchanged. There is no admin or role bypass.

Authorize tenant/workspace/case, quantitative input current/historical ACL and exact linked evidence/captured source before storage, compute, history/result reads or inspection. Restricted evidence requires restricted input access. Frozen prior input/results are retained but do not override present access denial. Successful arithmetic never promotes an input/evidence lifecycle, supplies an approval or supports an authoritative claim. Calculations always remain illustrative and reset on API restart. Different currency/time horizons are declined rather than guessed/converted.

Quantitative mutations/read/history events append scoped audit using business-1.2; source/case lifecycle approvals continue under business-1.1. Compare-and-swap input updates require a reason; results are append-only new objects and have no edit/delete workflow. Resource caps and model applicability are mandatory. Further engines or model assumptions require a new version/model-card decision, not an inferred permission to expand scope.

## Retained business-1.1 case/evidence policy

Current policy permits manual Business decision cases, options, constraints, source/excerpt records, explicitly classified claims/assumptions, governed review actions and scoped audit inspection. Local fake identities and reset-on-restart storage remain explicit; this does not authorize confidential real-data use or production deployment.

| Role    | Scoped reads                                           | Case/content writes                                                                    | Lifecycle                                                | Case audit          |
| ------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------- |
| Viewer  | Case/record ACL; no restricted material                | Denied                                                                                 | Denied                                                   | Denied              |
| Analyst | Case/record ACL                                        | Create/revise cases, manual sources/excerpts and claims; edit draft/extracted metadata | Draft → extracted only                                   | Denied              |
| Steward | Case/record ACL                                        | Same manual preparation rights                                                         | Explicit permitted transitions and delegated case review | Allowed within case |
| Auditor | Case/record ACL, including allowed restricted material | Denied                                                                                 | Denied                                                   | Allowed within case |

The underlying read/audit matrix is retained: auditor is not audit-only, steward can inspect audit, and no admin role exists. New write privileges apply only to this sprint's analyst/steward manual workflows. No role bypasses ACL, tenant, workspace or case scope. Internal cases/records allow all four roles; restricted ones exclude viewer. Case access is immutable after creation. Excerpts cannot broaden source access. Relationships require target visibility and compatible ACLs; claims with hidden references are hidden too. No cross-case links are permitted.

Within a permitted demo case, stewards are explicitly delegated human reviewers for analyst/steward-owned entries. Approval is generated server-side with the actual session subject, exact case/record/version, time and business-1.1 policy. The permission is simulated local membership, not verified production identity or external source ownership. No caller can provide approval or factual authority. No automatic promotion or background review exists. See EVIDENCE_POLICY.md and DATA_SCHEMA.md for transition prerequisites and future production blockers.

## Historical business-1.0 scaffold policy

Sprint 0 permits a local read-only shell, synthetic Business workspace, Context Registry contracts, tenant-aware fake adapters, health/version, scoped audit and policy checks. No real ingestion, advice generation or external action.

| Role    | Registry                                | Audit                     | Writes/promotion |
| ------- | --------------------------------------- | ------------------------- | ---------------- |
| Viewer  | Matching scope/ACL; no restricted items | Denied                    | No routes        |
| Analyst | Matching scope/ACL                      | Denied                    | No routes        |
| Steward | Matching scope/ACL                      | Matching tenant/workspace | No routes        |
| Auditor | Matching scope/ACL                      | Matching tenant/workspace | No routes        |

No role bypasses record ACL or tenant/workspace scope. Anonymous/unknown sessions get 401. Hidden/missing IDs get identical 404. Caller tenant/workspace/role metadata is ignored. Only the server identity provider creates principals. Future generation/export/audit must authorize before data access.

Reconciliation retains this exact demo matrix. Analyst/steward/auditor may read restricted records only when explicitly in their ACL; auditor is not audit-only, and steward retains audit access. There is no admin role, role-switching UI or permission expansion. Public local identities do not establish a production role model. All roles are denied writes because no write routes exist.

Legal/Career packs, political advocacy/persuasion, legal advice, voice, live research, autonomous actions, custom training, graph, game theory and agent-based modelling remain deferred. The planned neutral business-condition exception is narrowly specified below; no connector is approved. External-processing consent is false. Local demo use never authorizes future cloud use.

Owners are synthetic fixtures. Before real data, approve identity, durable isolation, retention/deletion, verified ownership, human approvals and consent. Record major choices in ADR/HANDOVER; do not silently invent missing product decisions.

## Recursive provider context correction

Existing grants are unchanged. Enforce them on explicit typed projections and recursively on domain-tagged nested data before each provider/tool return. Quantitative Analyst receives numerical inputs/assumptions/output and exact lineage references, without embedded Canonical Evidence/source/governance records. The same reduced calculation DTO is used for other authorized calculation readers; full lineage remains available only through scoped user history or separately permitted selected evidence. IDs do not grant follow-up capabilities. Existing tenant/workspace/case/role/current/historical ACL checks remain mandatory before projection. This does not classify arbitrary free-text meaning or authorize a live provider.

## Planned Sprint 4 workflow policy — not implemented

[ADR0009](../../adr/0009-adaptive-review-and-longitudinal-decision-contracts.md) approves design only. Current business-1.3 routes/grants stay unchanged until a separately authorized implementation versions the policy/contracts. Proposed demo permissions: analyst/steward prepare comparisons, explicitly select options, record forecasts/observations, propose/confirm/amend/reconsider/approve roadmaps and approve exact review configurations within permitted cases. Viewer/auditor read only permitted workflow records; case audit stays steward/auditor. Controlled prompt/registry/model configuration release/rollback is an explicit steward action with a bound evaluation report, never an agent action. No admin bypass or production identity is added. Named milestone ownership is accountability metadata, not an authorization grant. Real organizational approval, delegation and separation-of-duties policy need separate agreement before real operation.

Every read/write/review/report/assembly/history boundary must check server identity, tenant/workspace/case, record access, exact references and current/historical ACLs. Configuration release authority is workspace-scoped and cannot make another tenant's report or configuration visible. Shared evaluation reports may not expose hidden case content; any aggregation must be separately authorized and carry restrictive component ACLs. Access failure clears selected text and prevents late responses restoring it. Neither depth nor role/team selection alters domain/tools/permissions, eligibility or consent.

Neutral geopolitical analysis is allowed **only as proposed business external-condition assessment**: e.g. a supplied logistics disruption source, an explicitly labelled regional supply-risk interpretation and uncertainty. It cannot advocate political positions, persuade populations, profile targets or support political campaigns. Sources/quotations, interpretations and legal applicability remain separate. Legal/regulatory applicability requires appropriate qualified domain review and stays unresolved where absent; this is not permission for a Legal pack or legal advice. SME/adversarial/geopolitical roles are software capabilities, never claims to licensed expertise. Adversarial review is a bounded tabletop of relevant exploitation/competitive responses/abuse, with no executable attack or external action.

Pre-selection comparison must cover all options and identify infeasibility/unknowns. Quantitative risks require justified explicit inputs and exact calculation lineage; qualitative ratings and mitigation/residual-risk assessments remain labelled judgments. After selection, changed risks/costs/feasibility are shown before exact-version roadmap confirmation/approval. Only an explicit new user selection changes the option. Forecast issuance and outcome resolution are distinct versioned events; observations, missingness, external changes and deviations cannot be rewritten into the original forecast. Generated assembly cannot approve, promote or execute.

Manual supplied sources/fixtures only; no fetching, connectors, model downloads, SDKs, credentials or external calls. Future typed classifier/time-series adapters and Jev/Decider/ci-proto candidate evaluation do not grant deployment/adoption permission. Classification probability is not decision-success probability. Demo authority/provenance prohibition, evidence lifecycle and explicit human gates remain independent of any model. Real longitudinal use requires separately approved persistent scoped storage, durable audit, retention/recovery, verified identity/ownership and consent. Restart-reset demo data cannot satisfy that prerequisite.

## Stage 4A policy business-1.4

Policy1.4 binds comparison_committed, decision_selected, forecast_committed and decision_history_read events with server actor/scope, exact version, timestamp and user reason; older policy histories retain their identity. Analyst/Steward may append within authorized case/record scope. Viewer/Auditor may read permitted commitments/history and cannot write or execute council; audit permissions remain the existing matrix (Viewer denied). Approval is exact team/config/snapshot consent, not evidence authority. Optional specialists do not expand user/tool permissions. User choice can disagree with recommendation.

Documentation Steward copies structured user judgments and exact authorized lineage deterministically. All shipped commitment sources/consent remain synthetic_demo, draft, unverified, illustrative, no approval and factual-support false. No writes promote underlying evidence. Unit-checked arithmetic, extra rounds, Risk/SME labels or user review do not certify real-world facts. Neutral geopolitical analysis is supplied-source simulation only; legal applicability/professional review unresolved. Detailed roadmap/outcome/calibration/configuration workflows remain4B/4C.

## Stage4B policy business-1.5

The later explicit4B request activates the bounded roadmap/outcome portion only. Server-derived Analyst/Steward may append drafts, confirm exact risks/choice, approve, amend/reconsider, record check-ins/observations/corrections and issue forecast revisions in authorized cases. Viewer/Auditor read permitted workflow/history/scores only. Case-audit access remains Steward/Auditor; Viewer/Analyst receive no new audit grant. `roadmap_drafted`, `roadmap_confirmed`, `roadmap_approved`, `roadmap_reconsidered`, `milestone_checked_in`, `outcome_observed` and `outcome_review_read` bind exact server actor/case/resource/version/time/reason under business-1.5; relevant denials are scoped audit events. Older policy versions remain intact.

Confirmation/approval requires exact latest plan/risk/selection and expected case/workflow versions. Named milestone owners do not gain permissions; demo approval has no organizational separation-of-duties or professional-review claim. All reads/history/aggregates reauthorize ancestors and current release. Changes or unknown eligibility cannot leave a stale approval presented as current. All new data is manual synthetic/non-authoritative; no outcome or score upgrades evidence or establishes causality. Production approval/delegation, durable longitudinal use and Stage4C configuration releases remain unimplemented.
