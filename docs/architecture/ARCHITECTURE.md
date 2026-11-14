# Sprint 0 architecture

Local foundation, Business only. Governing amendment: `../DIS_OS_REARCHITECTURE.md`. Decision: `../../adr/0001-local-modular-monolith.md`.

```text
Browser (React + Vite, viewer demo session)
  -> same-origin /api proxy (loopback only)
  -> FastAPI / server-side identity lookup
  -> tenant + workspace + role policy
  -> ContextRegistry and AuditStore ports
  -> process-local immutable records / append-only audit adapter
```

`contracts.py` owns versioned immutable models; `policy.py` owns access and authority eligibility; `ports.py` defines scoped interfaces; `adapters.py` implements fake stores/identity; `seed.py` supplies two synthetic tenants; `api.py` composes dependencies and routes. App factories isolate test instances. No external service calls occur at runtime.

The Context Registry holds all six context domains in one record model. Domains describe typed views, not separate stores, models or agents. Inspection may show draft/expired metadata with explicit status. Inspection never grants eligibility to support claims. Authority policy separately requires access, canonical state, explicit authority, human approval and current dates.

| GET route | Access | Purpose |
| --- | --- | --- |
| `/api/health` | Public loopback | Process health and mode |
| `/api/version` | Public loopback | Application/API/memory versions |
| `/api/workspace` | Authenticated | Server-derived tenant/workspace/role |
| `/api/context-registry` | Authenticated, record ACL | Visible synthetic metadata |
| `/api/context-registry/{uuid}` | Authenticated, record ACL | Visible record or concealed 404 |
| `/api/audit` | Auditor/steward, scoped | Immutable event snapshots |

API v1, memory schema 1.0, application 0.1.0. `backend/tests/openapi.json` is compared with the full generated schema. No mutation, generation, export or workflow endpoints exist. Authentication precedes registry access; adapters also enforce scope. Audit authorization precedes audit reading. Registry/record/audit reads and authenticated denials append events. Anonymous failures have no tenant and are rejected without a tenant event. Health/version and workspace identity lookups are not record-access events.

Reconciliation: this schema also generates the client types used in the shell. Local and CI gates check live schema/snapshot equality and generated-client drift, including a deliberately incompatible temporary schema. Synthetic fixture authority is non-authoritative; factual-support eligibility additionally rejects synthetic/demo provenance and illustrative/unassessed strength. See ADR 0002 for the bounded correction and Sprint 1 contract specifications in DATA_SCHEMA.md.

Five public fixed demo sessions resolve server-side; UI uses `demo-viewer`. Headers/query strings cannot elevate roles. These sessions are fixtures, not security credentials. HTTP middleware rejects non-loopback clients, untrusted hosts and foreign origins. Tunnels/proxies defeat this local perimeter and are prohibited. Uvicorn binds 127.0.0.1; production mode is rejected. Vite uses no external fonts/assets. Records/audit reset on restart. One process only.

Accessibility: semantic landmarks, one main heading, skip link, visible focus, keyboard-native details, textual statuses, loading/error/retry/empty states and responsive layout. Desktop/mobile Chromium smoke includes axe WCAG A/AA checks; human screen-reader acceptance remains necessary.

Deferred: durable storage, real identity, creation/promotion workflows, claims verifier, engines, decision/outcome workflows, council, research/models, voice, vectors, graph and deployment. There are no placeholder routes for these capabilities.
