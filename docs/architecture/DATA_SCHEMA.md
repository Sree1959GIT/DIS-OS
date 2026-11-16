# Governed Decision Memory — Sprint 1 schema additions

Current definitions are in case_contracts.py alongside the unchanged base ContextRecord envelope. API major stays 1; CaseWorkspace projection is **1.2** after the explicit claim-update contract correction in ADR 0004. Base context/audit envelopes retain 1.0 with additive optional audit metadata. OpenAPI and the generated client describe all concrete contracts; no original implementation schema was imported. Existing clients must regenerate: ClaimUpdate no longer accepts the legacy evidence array.

### Exact-link revision and inspection contracts

- ClaimInput.evidence creates exact record_id/version links. ClaimUpdate text/kind/reason and expected_version remain explicit; omitted/null evidence_change preserves every saved link and its order. It never means clear, latest-version selection or replacement.
- ClaimEvidenceChange contains required previous and replacement arrays of exact references. A replacement, including an intentional empty array, requires this explicit envelope. The server compares previous with stored links and expected_version with the claim revision under the same lock; mismatch returns 409. New targets must be visible excerpts in the same case, with exact retained versions. Unauthorized/unknown targets return concealed 404; raw sources fail 422. Factual support is rechecked even when links are preserved.
- AuditEvent.evidence_change records the actual old/new references only when changed, alongside previous_version/new resource_version, actor/time/reason. Adapter commit validation rejects a mismatched delta. Wording-only revisions have null evidence_change.
- LinkedEvidenceView returns the exact excerpt MemoryView and captured source MemoryView, plus current_excerpt_version/current_source_version for clear historical labels. GET `/api/cases/{case}/claims/{claim}/evidence/{record}?version=N` requires that exact link on the current visible claim, both historical ACLs and both current ACLs. Denial returns no partial excerpt/source content; unavailable history never falls back to latest. Both returned views have no mutation actions.
- MemoryView.expiry_status is not_due/due, independently computed from expires_at. next_action describes an available lifecycle action or a target-specific prerequisite. Retirement permission is separate from expiry eligibility; reasons and transition guards are unchanged.

All existing immutable source/excerpt versions are retained only for the process lifetime. No new persistent store or historical claim/case browsing is introduced; an API restart resets cases, links, snapshots and audit. UI saved-link inspection reads the exact retained content and captured source reference/version; it does not change eligibility or the link.

| Contract             | Implemented semantics                                                                                                                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DecisionCase         | Server IDs/tenant/workspace/owner/ACL, title/question, bounded options/constraints, immutable creation time, version/update time and audit references. Access class fixed after creation.                                                                         |
| CaseMemory           | Base governance fields plus required case ID, source/excerpt type, immutable provenance, versioned source_record, excerpt text/locator and typed relationships. Every initial record starts draft.                                                                |
| Relationship         | supports/supersedes/derived_from/contradicts plus exact target UUID/version. Target must be authorized in the same case, not self, and cannot be more restricted than the linking record. Never retarget to latest implicitly.                                    |
| CaseConsent          | Purpose, server-assigned synthetic_demo basis, manually supplied permission reference, aware recorded_at and authenticated demo actor. External processing is fixed false. Excerpts retain the source's consent reference/time/actor; it predates their creation. |
| CaseApproval         | Approver subject, time, policy, exact case/record/new version. Created only by an authorized steward canonical transition; mismatched version binding is invalid. Retained in immutable prior versions when expired/retired.                                      |
| CaseClaim            | Explicit assumption/factual kind, text, exact excerpt references, immutable owner/creation, version/audit references. Factual writes require eligibility; display status is computed separately on every read.                                                    |
| MemoryView           | Metadata plus computed freshness, factual eligibility, role/prerequisite-filtered actions and next-action guidance. Historical reads have no mutation actions.                                                                                                    |
| AuditEvent additions | Optional case ID/reason/previous version/from/to state; business-1.1 for case events. Successful commits bind actor/scope/resource/version to their event; relevant denials never copy submitted content.                                                         |

Input models forbid extra authorization/owner/approval/authority fields. All strings are bounded; new workflow text trims whitespace. Dates are aware and ordered. API source review/expiry must be future at capture; source/excerpt provenance and ACL cannot be edited away. Source references are inert strings, not uploads or fetch instructions. Manual case/content changes use expected_version and reason; draft/extracted record revisions, case revisions and claim revisions append snapshots rather than replace them. Source/excerpt historical reads support an explicit version parameter, still subject to current and historical ACLs. Case/claim prior versions remain in memory and their change events are visible; full historical case/claim content browsing is not added in this sprint.

Case association is mandatory for all workflow data and read/write paths. Workspace-only Sprint 0 examples remain separate legacy projections and cannot reveal case data. Role-based case membership is the explicit demo policy; individual user assignments, cross-case sharing and production membership verification are not implemented. Relationship labels express recorded intent, not implicit transitions: to replace reviewed evidence, register the correction with a versioned relationship and explicitly retire the obsolete record as a steward. A new relation never silently promotes or retires a target. All state and audit reset together on API restart; no deletion, revocation or persistence workflow is claimed.

## Historical foundation schema 1.0

Source of truth: `backend/src/dis_os/contracts.py`, exposed through OpenAPI. Models forbid extra fields, freeze assignments, and use immutable tuples. IDs are UUIDs, dates timezone-aware, versions positive integers. No hidden reasoning, credentials or executable content field exists.

| Registry field                    | Meaning                                                                          |
| --------------------------------- | -------------------------------------------------------------------------------- |
| `schema_version`, `id`, `version` | Schema, stable record ID and positive revision                                   |
| `tenant_id`, `workspace_id`       | Required isolation boundaries                                                    |
| `domain`                          | One of the six domains below                                                     |
| `title`, `source`                 | Nonempty title; source reference/title/kind: human, synthetic, research or agent |
| `access_class`, `allowed_roles`   | Internal/restricted and nonempty ACL; restricted excludes viewer                 |
| `lifecycle`, `authority`          | Distinct status fields                                                           |
| `owner_id`, `owner_name`          | Accountable person reference and name                                            |
| `freshness`                       | created ≤ effective ≤ review ≤ expiry; aware dates                               |
| `evidence_strength`               | unassessed/illustrative/documented/corroborated; never a truth probability       |
| `related_record_ids`              | References in the governed model; no graph infrastructure                        |
| `audit_event_ids`                 | Nonempty immutable audit references                                              |
| `consent`                         | Purpose, synthetic_demo/user_supplied basis; external processing fixed false     |
| `retention_basis`                 | Nonempty retention basis; demo process lifetime                                  |
| `approval`                        | Human approver reference, timestamp, policy version; mandatory for canonical     |

Domains: `case_context`, `canonical_evidence`, `quantitative_lineage`, `domain_policy`, `risk_dissent`, `decision_outcome_history`. An evidence-domain record may be draft; domain assignment grants no authority.

Lifecycle: draft → extracted → validated → canonical → expired/retired. No transition API exists in Sprint 0; transition execution, actor/approver validation and revision storage belong to Sprint 1. Sprint 0 rejects authoritative noncanonical records and canonical records without approval. Authority: unverified/reviewed/authoritative. Eligibility requires canonical + authoritative + approved + authorized + current. At review or expiry eligibility ends, even if the stored lifecycle is still canonical. Reads never silently mutate lifecycle.

Fixture IDs 1–3 are viewer-visible in tenant 1/workspace 10; ID 4 excludes viewer; ID 5 belongs to tenant 2/workspace 20. Fixed UUIDs and names are synthetic. Dates are relative to app construction; tests inject a fixed UTC clock.

Principal: subject, tenant, workspace, role (viewer/analyst/steward/auditor). Context reads require matching scope and ACL. Client metadata cannot select identity.

Audit event: schema, ID, tenant/workspace, actor, timestamp, action, optional resource/version, allowed/denied result and policy version. Actions: demo_seeded, registry_read, record_read, audit_read, access_denied. Duplicate IDs fail; tuple snapshots/frozen events prevent overwrites. No bearer token/content is copied. This is not durable or tamper-proof storage. Future decision/outcome corrections append new events.

`CalculationLineage` defines scope, ID, nonempty input references and matching positive versions, units, formula, model version, aware timestamp, explicit seed or null, finite output. No engine/endpoint exists. Sprint 2 must authorize/snapshot inputs, validate units and apply seeds for stochastic methods.

Breaking changes need a version decision, ADR and reviewed OpenAPI snapshot. Never use unvalidated construction or `model_copy(update=...)` for trusted writes. Tenant-scoped approval and relation referential integrity need application enforcement when writes/storage arrive; model shape validation alone is insufficient.

## Sprint 1 design constraints (specification only)

No fields or write workflows below are implemented by this reconciliation. Before introducing writes, version and document any changed schema and regenerate its OpenAPI/client contracts.

- Case association: add an explicit case ID for case-bound memory, resolved within tenant/workspace. Workspace policies may be workspace-scoped with an explicit scope discriminator; an absent case is never permission to read every case. Cross-case relationships require an explicit policy.
- Relationships: replace bare related_record_ids for new writes with typed supports/supersedes/derived_from/contradicts relationships containing target ID and exact positive target version. Resolve in the same tenant/workspace and allowed case scope; never silently retarget to latest. Deny unauthorized targets without leaking existence. This is relational metadata, not graph infrastructure.
- Consent: record basis, durable reference, aware recorded_at, purpose, scope and actor. Establish the basis no later than the version's creation. User-supplied data alone never authorizes external processing; preserve the false external-processing setting. Consent revisions/revocations append events and invalidate affected uses; historical references do not authorize current use after revocation.
- Approval: server verification must bind the authenticated approver's tenant/workspace membership, steward permission, target record/version, source ownership or delegated authority, policy version and approval time. An approval object or synthetic owner ID is not authentication. Agent/research output cannot approve itself. Promotion follows allowed transitions, never direct caller assignment.
- Authority history: preserve the prior canonical version, approval and decision-time references unchanged. Expiry/retirement/correction append a version/event; eligibility always rejects expired/retired or stale evidence. The current schema forbids authoritative status on a noncanonical version: retain former authority in the prior version. A different historical-status model requires an ADR/schema change.
- Audit integrity: atomically append each new version and its actor/resource/version/policy event. Specify stable per-workspace ordering for persistence; timestamps alone are not sequence. No audit rewrite/delete endpoint. Durable transactions, retention and authenticated writes remain future work.
