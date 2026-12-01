# Local fictional authentication composition

ADR0019 adds AuthConfig/AuthService, typed session/membership ports, OIDCClient and AuthStorage behind the existing modular-monolith adapters. Authenticated schema2 shares the SQLite transaction/audit/idempotency coordinator, with current-authority guards before commits and output release. It has no demo seed/fallback; existing demo schema1/memory adapters stay supported. Read [LOCAL_AUTHENTICATION.md](LOCAL_AUTHENTICATION.md) for exact configuration, limitations and restore quarantine. No live identity provider is configured.

# DIS-OS implementation architecture

Current implemented milestone: Sprint4 Stage4A, detailed in the final section and ADR0010. The following Sprint3 paragraph is historical: Sprint3 council with the four acceptance corrections. It composes the existing FastAPI modular monolith and React/Vite case shell using council contracts/service/runtime/verifier and in-memory scoped adapters. [Specialist Registry](SPECIALIST_REGISTRY.md) and [schema](DATA_SCHEMA.md) describe current run3.1/provider1.1 and retained historical versions. [Governed architecture](../DIS_OS_REARCHITECTURE.md) and [ADR0009](../../adr/0009-adaptive-review-and-longitudinal-decision-contracts.md) specify the approved future Sprint4 direction; this checkpoint adds no runtime module, endpoint, dependency, storage or permission.

The following Sprint2/Sprint1/foundation sections preserve implementation history; their then-deferred capabilities are not statements that later Sprint3 work is absent. Use the current registry/schema for later superseding behavior.

## Retained Sprint 2 architecture

Sprint 2 adds deterministic quantitative scenarios inside the same FastAPI modular monolith and case shell. No persistence requirement was approved; identity, cases, inputs, results and audit remain local/demo/reset-on-restart. See ADR 0005 and docs/models/QUANTITATIVE_ENGINES.md for applicability, formula, precision/replay and resource contracts. Earlier Sprint 1 implementation details below remain applicable to case/evidence workflows.

`quant_contracts.py` defines the discriminated explicit engine specifications, versioned QuantitativeInput (a governed ContextRecord specialization), CalculationRun/Result and reproducibility metadata. `engines.py` is pure bounded Decimal arithmetic with a fresh seeded stdlib RNG for each simulation. `quant_service.py` authorizes before selecting exact input/evidence snapshots or executing; `QuantitativeStore`/`InMemoryQuantitative` in quant_store.py append immutable revisions/results under the existing case/audit lock boundary. There is no independent agent memory, external service, background promotion or new backend tree.

| Case-scoped route                                           | Behavior                                                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| GET/POST `/api/cases/{case}/quantitative-inputs`            | Permitted latest input list / explicit analyst-steward preparation                                   |
| GET/PUT `.../quantitative-inputs/{input}`                   | Exact optional version / compare-and-swap new input revision with reason and explicit evidence array |
| GET/POST `.../calculations`                                 | Scoped result history summaries / new result from an exact input ID/version and reason               |
| GET `.../calculations/{result}`                             | Immutable full lineage, retained assumptions/parameters and outputs                                  |
| GET `.../calculations/{result}/evidence/{record}?version=N` | Only an exact input-linked excerpt and captured source, with current/historical ACL enforcement      |

Analyst/steward prepare/revise/run; Viewer/Auditor only read permitted metadata/results. No role bypasses current case, input, historical or evidence ACLs. Hidden/missing IDs are concealed 404; stale input revisions fail 409. Results have no update/delete route. Audit/source-snapshot binding precedes commit; audit failure leaves no result. Run/read/history/input events are case-scoped and synthetic results never support factual claims. Case audit retains its steward/auditor boundary; the legacy workspace audit cannot disclose case calculation events.

The browser's case-level Quantitative analysis section lazily loads its own scoped data. QuantitativeEditor offers empty manual fields, clearly labelled optional fictional worked examples, explicit acknowledgement, parameter validation and separate save/run actions. QuantitativeWorkspace selects exact input versions and revisits immutable results via `calculation=<uuid>`; case changes clear unrelated result selection. Results show retained values, ranges, contribution/sensitivity statements, assumptions, warnings, mathematical “what would change this,” runtime/configuration lineage and exact evidence inspection. No UI confidence gauge, FX lookup or inferred model parameter exists. Role/case remounts and aborted reads clear stale contents.

Still deferred: production identity/storage, engines outside these four bounded families, LLM synthesis, agents, research, voice, graph infrastructure, game theory, ABM and Sprint 3. Quantitative arithmetic is illustrative, not a decision-accuracy evaluation.

## Retained Sprint 1 architecture

Current scope adds manual case workflows to the foundation below. Business only; one FastAPI modular monolith and React/Vite shell. Storage remains process-local because Sprint 1 does not require persistence. All entered material is demo-only; no real factual claim is established by a public demo identity.

`case_routes.py` adapts typed HTTP requests to `CaseService`; `case_contracts.py` defines cases, sources/excerpts, references, claims and review views; `CaseRepository` in `case_store.py` is the tenant/workspace/case-scoped port with an `InMemoryCases` adapter. The composition root accepts an injected repository and clock. The existing identity, governed ContextRecord, evidence policy and AuditStore boundaries remain in use. This is one governed data model with typed projections, not independent agent stores.

Browser entry: Decision cases in the established shell (`/?view=cases`); `case=<uuid>` revisits a case. The demo session selector sends public fixed bearer identities, never tenant/role request-body grants. Changing sessions remounts the case view and aborts pending initial reads so prior-role content/audit is not retained. Case changes/refresh/unmount cancel pending audit requests; response updates additionally require the selected case to match. Backend authorization remains authoritative.

Sprint 1 acceptance corrections (ADR 0004): claim wording updates preserve exact stored evidence tuples by default; explicit compare-and-replace is a distinct typed request envelope with audited old/new links. The editor uses ID/version values and labels historical saved options separately from current versions. A claim-bound exact-version inspection endpoint authorizes the saved excerpt, captured source and both current/historical ACLs before returning content. EvidenceLinks.tsx supplies an accessible read-only inspector with loading, denied/retry and keyboard focus behavior; abandoned requests abort. Existing immutable in-memory versions suffice; no persistence is added. Computed expiry status and action guidance are separate. See DATA_SCHEMA.md for the intentional update-contract migration to projection 1.2.

| Route                                           | Behavior                                                                              |
| ----------------------------------------------- | ------------------------------------------------------------------------------------- |
| GET/POST `/api/cases`                           | List permitted cases / analyst or steward creation                                    |
| GET/PUT `/api/cases/{case}`                     | Scoped workspace / versioned case revision                                            |
| POST `.../sources`, `.../excerpts`              | Manual provenance/excerpt capture; no fetching or uploads                             |
| GET/PUT `.../memory/{record}`                   | Authorized metadata (optional exact historical version) / draft or extracted revision |
| POST `.../memory/{record}/transitions`          | Explicit authorized action, expected version and reason                               |
| POST `.../claims`, GET/PUT `.../claims/{claim}` | Versioned evidence links and explicit classification                                  |
| GET `.../audit`                                 | Case-scoped steward/auditor history                                                   |

Every case operation resolves server identity, tenant/workspace, case ACL and record ACL before returning or mutating data. Cross-case IDs/references are rejected even if the actor can read both cases separately. Hidden and missing direct IDs return the same 404. Input identity/owner/approval/authority fields are forbidden. Case access class cannot change after creation; source/excerpt ACL and provenance cannot be edited away. Claims with unreadable references are omitted/concealed. Relationships cannot disclose a more restricted target. The legacy workspace registry contains only Sprint 0 examples; workspace audit excludes case events so it cannot bypass case-scoped audit access.

All writes append immutable revisions with compare-and-swap checks inside a shared repository/audit lock. Audit append failure prevents the resource revision; successful changes include actor, case/resource/version, reason and timestamp. Transitions additionally record previous version/from/to state. Duplicate audit IDs and mismatched commit events fail. Reads and relevant authenticated denials are audited; inaccessible case IDs are omitted from denial events. Validation denials record only a generic reason, not submitted content. This is process-level atomicity, not durable transactional storage or crash recovery.

Metadata visibility does not establish evidence eligibility. Demo consent is assigned server-side on manual entry and inherited by excerpts; review can make a record canonical but never authoritative in this local demo. Claims marked factual require exact current eligible excerpt/source versions; otherwise creation/update fails with guidance to save an explicit assumption. Reads recompute support and label unsupported statements as assumptions. Review dates, expiry, retirement and source-version changes invalidate support without rewriting history. See governance policies and ADR 0003.

Normal run ports stay 8000/5173. Browser tests own 18000/15173, keep `reuseExistingServer=false`, and set an exact HTTP loopback-only `DIS_OS_WEB_ORIGIN`. Vite's test port/proxy are process-environment overrides. No existing demo server is stopped or reused by tests; external origins/clients remain denied.

Still deferred: engines, synthesis, external research, uploads, voice, agents, graph infrastructure, production authentication, persistence and Sprint 2. Founder screen-reader, fresh-machine, path-with-spaces and manual zoom acceptance are not implied by automated tests.

## Historical Sprint 0 foundation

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

| GET route                      | Access                    | Purpose                              |
| ------------------------------ | ------------------------- | ------------------------------------ |
| `/api/health`                  | Public loopback           | Process health and mode              |
| `/api/version`                 | Public loopback           | Application/API/memory versions      |
| `/api/workspace`               | Authenticated             | Server-derived tenant/workspace/role |
| `/api/context-registry`        | Authenticated, record ACL | Visible synthetic metadata           |
| `/api/context-registry/{uuid}` | Authenticated, record ACL | Visible record or concealed 404      |
| `/api/audit`                   | Auditor/steward, scoped   | Immutable event snapshots            |

API v1, memory schema 1.0, application 0.1.0. `backend/tests/openapi.json` is compared with the full generated schema. No mutation, generation, export or workflow endpoints exist. Authentication precedes registry access; adapters also enforce scope. Audit authorization precedes audit reading. Registry/record/audit reads and authenticated denials append events. Anonymous failures have no tenant and are rejected without a tenant event. Health/version and workspace identity lookups are not record-access events.

Reconciliation: this schema also generates the client types used in the shell. Local and CI gates check live schema/snapshot equality and generated-client drift, including a deliberately incompatible temporary schema. Synthetic fixture authority is non-authoritative; factual-support eligibility additionally rejects synthetic/demo provenance and illustrative/unassessed strength. See ADR 0002 for the bounded correction and Sprint 1 contract specifications in DATA_SCHEMA.md.

Five public fixed demo sessions resolve server-side; UI uses `demo-viewer`. Headers/query strings cannot elevate roles. These sessions are fixtures, not security credentials. HTTP middleware rejects non-loopback clients, untrusted hosts and foreign origins. Tunnels/proxies defeat this local perimeter and are prohibited. Uvicorn binds 127.0.0.1; production mode is rejected. Vite uses no external fonts/assets. Records/audit reset on restart. One process only.

Accessibility: semantic landmarks, one main heading, skip link, visible focus, keyboard-native details, textual statuses, loading/error/retry/empty states and responsive layout. Desktop/mobile Chromium smoke includes axe WCAG A/AA checks; human screen-reader acceptance remains necessary.

Deferred: durable storage, real identity, creation/promotion workflows, claims verifier, engines, decision/outcome workflows, council, research/models, voice, vectors, graph and deployment. There are no placeholder routes for these capabilities.

## Stage 4A implementation

`review_schedule.py` performs deterministic routing/work preflight; `specialists.py` retains registry1.0 and adds adaptive1.1. The coordinator executes explicit rounds against one shared reservation/deadline, preserving cancellation, current-release verification and global concurrency. Each round records immutable completed output/verification snapshots; unsuccessful whole runs release no output, even if an earlier round passed.

`decision_contracts.py`, `decision_service.py`, `decision_store.py` and `decision_routes.py` use existing tenant-aware case/council/quantitative boundaries. Lock order is decision → council → quantitative → case → audit. The adapter validates retained council/snapshot/lineage identities and append-only IDs, binds audit before writes and rejects duplicate/conflicting keys. No new storage service/tree or dependencies. Browser panels use generated OpenAPI types; request ownership and immediate clearing prevent late responses or revoked access restoring old commitment content. Authorized user history exposes full captured lineage; specialist payloads remain recursively projected and filtered.

Decision Memory is still one governed model: new comparison/selection/forecast specializations inherit ContextRecord and expose Decision History, not a competing truth store. Restart clears all histories and audit. See ADR0010, schema and Stage4A evidence for the precise demo boundary.

## Stage4A acceptance fixes

ADR0011 keeps the30-option limit consistent across writes/comparison and separates write-only normalized uniqueness from readable historical case fields. Legacy invalid labels receive an explicit existing-form correction path with a new case version. No separate option store, identity migration or automatic renaming.

For forecast-only422 handling, useCommitments retains a hidden mounted selection article, reauthorizes the exact selected record and reveals it only on a positive current check. This preserves uncontrolled fields and nested metric-choice state without browser persistence. All other failure/current-eligibility paths remain fail closed; case/selection/role keys and request ownership prevent late cross-context restoration. This changes neither server authorization nor evidence authority.

## Stage4B implementation

`review_contracts.py`, `review_validation.py`, `review_service.py`, `review_routes.py` and `review_store.py` extend the existing monolith with immutable Decision History projections. `outcome_scores.py` computes scoped descriptive summaries. Services compose the existing case/decision/council/quantitative stores; no second backend, persistence service, dependencies or provider tools are introduced. Lock order is review → decision → council → quantitative → case → audit. The adapter binds append-only audit before publishing records/idempotency/revision, and service transactions enforce exact references, role and compare-and-swap approval state. An audit failure leaves no accepted workflow write.

`ReviewWorkspace`, structured roadmap/outcome forms and `useReview` consume generated OpenAPI types. Selection is a separate existing event. Scope keys, abort/request ownership, immediate masking and fresh same-parent reauthorization guard forms/history and aggregate release. Recoverable422 preserves page-local fields only after current eligibility succeeds; denial/outage/scope changes clear protected state. No browser draft storage. Full authorized historical calculation/evidence lineage remains available through existing user inspection; new workflow records are not added to provider payloads/tools. [ADR0012](../../adr/0012-confirmed-roadmaps-and-outcome-review.md) and [schema](DATA_SCHEMA.md) define the bounded workflow. All state resets on API restart; Stage4C is absent.
