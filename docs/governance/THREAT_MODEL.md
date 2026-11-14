# Sprint 0 threat model

Assets: scoped metadata, roles, authority/freshness, audit integrity and future privacy. Boundaries: browser → HTTP → server identity/policy → adapters. Dependency installation/CI is a separate supply-chain boundary. All seeded data is synthetic.

| Threat | Control and test | Remaining risk |
| --- | --- | --- |
| Tenant/workspace escape | Scoped list/get, concealed 404, negative HTTP/adapter/browser tests | No durable database isolation yet |
| Role escalation/audit disclosure | Server principals, record ACL, two audit gates, spoofing/role tests | Public demo sessions selectable locally |
| Stale/draft support for claims | Separate eligibility policy, date-boundary tests, UI labels | No claim-generation verifier yet |
| Self-promotion/fake approval | Canonical approval invariant, frozen models, no writes | Real approver/reference verification belongs to Sprint 1 |
| Audit overwrite | Frozen events, snapshots, unique IDs, append-only tests | Reset on restart; not durable/tamper-evident |
| Remote demo access | Loopback client/host/bind, foreign-origin denial, no CORS/production mode | Local processes trusted; tunnels/proxies prohibited |
| Browser injection | React text escaping, no HTML sinks or external assets | Production CSP pending; no ingestion yet |
| Secret/privacy leakage | No provider credentials/connectors, no token/content logs, no-store | Uvicorn logs paths; never put sensitive data in URLs |
| Supply-chain compromise | uv/npm locks, read-only CI token, repeatable setup; patched nested minimatch override, zero npm advisories at sprint close | Action major tags need immutable pins before release; reassess override and ESLint 9 support before release |
| Resource exhaustion | Tiny fixed data, no writes/uploads/execution, localhost only | Read events grow in memory; unsuitable for hostile/long-lived use |

No runtime external calls, generation, export, research or autonomous actions exist. New capabilities need threat review. Anonymous failures lack a tenant identity and do not create tenant audit events; future security logging must avoid tokens/content.

Production blockers: real identity, durable scoped storage, retention/deletion, transactionally durable audit, rate limits, production transport/headers, recovery and security review. This is a local foundation, not a deployment. Human privacy/accessibility acceptance remains a founder gate.
