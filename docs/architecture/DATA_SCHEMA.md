# Governed Decision Memory schema 1.0

Source of truth: `backend/src/dis_os/contracts.py`, exposed through OpenAPI. Models forbid extra fields, freeze assignments, and use immutable tuples. IDs are UUIDs, dates timezone-aware, versions positive integers. No hidden reasoning, credentials or executable content field exists.

| Registry field | Meaning |
| --- | --- |
| `schema_version`, `id`, `version` | Schema, stable record ID and positive revision |
| `tenant_id`, `workspace_id` | Required isolation boundaries |
| `domain` | One of the six domains below |
| `title`, `source` | Nonempty title; source reference/title/kind: human, synthetic, research or agent |
| `access_class`, `allowed_roles` | Internal/restricted and nonempty ACL; restricted excludes viewer |
| `lifecycle`, `authority` | Distinct status fields |
| `owner_id`, `owner_name` | Accountable person reference and name |
| `freshness` | created ≤ effective ≤ review ≤ expiry; aware dates |
| `evidence_strength` | unassessed/illustrative/documented/corroborated; never a truth probability |
| `related_record_ids` | References in the governed model; no graph infrastructure |
| `audit_event_ids` | Nonempty immutable audit references |
| `consent` | Purpose, synthetic_demo/user_supplied basis; external processing fixed false |
| `retention_basis` | Nonempty retention basis; demo process lifetime |
| `approval` | Human approver reference, timestamp, policy version; mandatory for canonical |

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
