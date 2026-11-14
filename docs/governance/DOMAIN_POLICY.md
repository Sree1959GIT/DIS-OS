# Business policy — business-1.0

Sprint 0 permits a local read-only shell, synthetic Business workspace, Context Registry contracts, tenant-aware fake adapters, health/version, scoped audit and policy checks. No real ingestion, advice generation or external action.

| Role | Registry | Audit | Writes/promotion |
| --- | --- | --- | --- |
| Viewer | Matching scope/ACL; no restricted items | Denied | No routes |
| Analyst | Matching scope/ACL | Denied | No routes |
| Steward | Matching scope/ACL | Matching tenant/workspace | No routes |
| Auditor | Matching scope/ACL | Matching tenant/workspace | No routes |

No role bypasses record ACL or tenant/workspace scope. Anonymous/unknown sessions get 401. Hidden/missing IDs get identical 404. Caller tenant/workspace/role metadata is ignored. Only the server identity provider creates principals. Future generation/export/audit must authorize before data access.

Reconciliation retains this exact demo matrix. Analyst/steward/auditor may read restricted records only when explicitly in their ACL; auditor is not audit-only, and steward retains audit access. There is no admin role, role-switching UI or permission expansion. Public local identities do not establish a production role model. All roles are denied writes because no write routes exist.

Legal/Career packs, political use cases, legal advice, voice, live research, autonomous actions, custom training, graph, game theory and agent-based modelling remain deferred. No connector is approved. External-processing consent is false. Local demo use never authorizes future cloud use.

Owners are synthetic fixtures. Before real data, approve identity, durable isolation, retention/deletion, verified ownership, human approvals and consent. Record major choices in ADR/HANDOVER; do not silently invent missing product decisions.
