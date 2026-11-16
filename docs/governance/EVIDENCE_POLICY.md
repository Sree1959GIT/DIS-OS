# Evidence policy — business-1.1 (Sprint 1)

Current case workflows retain all reconciled provenance safeguards below. Manual source input records text references only and never fetches a URL. The server assigns synthetic_demo consent to every local-demo source, irrespective of a human/synthetic source-origin label; excerpts inherit the immutable source origin, reference and consent. Demo review never grants authoritative status. Positive factual-support tests use isolated non-demo fixtures, never shipped records or HTTP-created material.

| Transition                                            | Actor              | Prerequisites                                                                                             |
| ----------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------- |
| draft → extracted                                     | Analyst or steward | Complete typed source/excerpt provenance and effective/current dates                                      |
| extracted → validated                                 | Steward            | Current record; for an excerpt, exact current source version in validated/canonical state                 |
| validated → canonical                                 | Steward            | Current record; for an excerpt, exact current canonical source; server-bound approval for the new version |
| canonical → expired                                   | Steward            | Expiry timestamp reached; stale at review deadline already blocks factual use independently               |
| draft/extracted/validated/canonical/expired → retired | Steward            | Explicit nonempty reason; retired is terminal                                                             |

No other transitions, backwards moves or automatic promotion are allowed. Each action requires expected_version and a nonblank bounded reason. Stale saves fail 409; unauthorized actions fail 403; invalid transitions/prerequisites fail 422. Reviewed records cannot be overwritten: corrections require a new source/excerpt with an explicit versioned relationship. Historical snapshots/approval/events remain unchanged. Metadata can remain inspectable while its factual eligibility is false.

Claims link exact excerpt revisions with locators. Every reference must resolve in the same permitted case, tenant/workspace and ACL. Factual classification requires every linked excerpt and source to be current, canonical, explicitly authoritative, approved for the exact version/current policy and allowed by the shared provenance/strength/freshness policy. Empty, raw-source, unapproved, stale, retired, superseded or demo links cannot establish a factual claim. Unsupported creation/update is rejected; an explicit assumption may retain inspectable evidence links. Support is recomputed on read, and unsupported stored statements display as assumptions rather than established facts. Review does not rewrite a claim's reference to a newer source or excerpt automatically.

Acceptance correction: wording/reason changes preserve all saved evidence IDs AND versions. Replacing/removing links requires an explicit previous/replacement envelope, matching claim version, authorized exact targets and an append-only audit delta. The editor must not preselect a newer excerpt in place of a saved historical revision. Historical inspection must show the exact excerpt and captured source version/reference, apply current and historical access checks, and never substitute latest content after denial/missing history. Inspection grants no factual authority. Expiry status is separate from retirement eligibility; a steward can retire with a reason before expiry, but cannot mark expired early.

## Preserved foundation rules

Every authoritative material claim needs allowed evidence; otherwise label it as an assumption or omit it. Retrieval chunks, embeddings and model outputs do not establish truth. Sprint 0 generates no recommendations or material business claims.

Eligibility requires matching tenant/workspace, allowed role, canonical lifecycle, authoritative status, explicit human approval no later than evaluation time, and effective ≤ now < review and expiry. A reached review date means stale. Restricted records cannot grant viewer access. Evidence strength is descriptive, not an opaque confidence score.

Sprint 0 reconciliation correction: the shared factual-support policy independently rejects synthetic source kind, synthetic_demo consent basis, and source references with synthetic:, demo: or fixture: schemes (case-insensitive, surrounding whitespace ignored). Only documented or corroborated evidence strength can qualify. Relabelling strength or adding approval cannot override a remaining provenance marker. All shipped fixtures are non-authoritative; the canonical sample demonstrates lifecycle metadata only. Positive eligibility fixtures exist only in unit tests and use non-demo provenance. These checks cannot authenticate forged metadata: verified source ownership, consent and approver identities remain prerequisites for future writes. Never infer real evidence merely because someone removed all demo markers.

Draft/extracted/validated/expired/retired metadata may be inspected where permitted but cannot support authoritative claims. Evaluate freshness on use. Canonical corrections need a new version and audit event. Historical decision/outcome corrections append events, never overwrite history.

Human/research/agent sources all require accountable human approval for canonical status. Research/agent outputs start draft/extracted and cannot self-promote. Sprint 0 has no write/promotion routes. Sprint 1 must bind approval to authorized stewards and verify scoped references on transitions; an approval-shaped object is not proof of authorization.

Calculations require input references/versions, units, formula/model version, timestamp and seed when applicable. No engine is enabled. Synthetic samples are labelled illustrative and never support real claims. No generic decision-accuracy improvement is claimed.

Cloud/research remain disabled. Future activation requires explicit consent, redaction, allow-lists, budgets and audit under its sprint gate. Show concise evidence, assumptions, uncertainty, dissent, calculation summaries and status; never hidden reasoning.
