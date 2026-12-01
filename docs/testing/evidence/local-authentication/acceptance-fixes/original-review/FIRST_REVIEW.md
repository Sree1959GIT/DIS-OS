# Independent offline authentication review

Reviewed checkpoint: `135678703e9af331a0e7ef516b05f03bb538cdc9`, branch `feature/local-authentication-foundation`, 1 December 2026 (Asia/Calcutta).

**Disposition: FAIL for acceptance. Two confirmed defects; broader adversarial coverage remains UNVERIFIED.** This is a fresh independent review, not a repeat of the implementation test report. No full suite, hosted CI, installation, source/documentation change, commit, push, PR or merge was performed. All artifacts and disposable fictional stores are under this ignored review directory. Only owned child processes were stopped.

## Repository and scope

Local and remote feature head match the requested checkpoint. Local/remote main remain `7fa55635ecd5e7e2242fd2d0e998453dafcad12a`. Recovery tag object remains `0d723d825a5c98b2e4f270b9938ebf695390e1f5`, peeled target `934cd0cb266fc020e1be067f98963d5f7dedbea2`. Git working tree remains clean. Founder data/services were not located, opened or restarted. Founder backup remains unverified.

Read AGENTS, ADR0018, access design/schema/acceptance matrix, operations guide, latest HANDOVER and authentication evidence/reliability. Original design text sometimes still says no implementation exists, below an implementation-status preface; interpret that as historical design context, not current runtime evidence.

## Ranked findings

### P1 — Older management response restores protected directory after a newer denial

File: `frontend/src/AuthenticatedAccess.tsx:25` (load), particularly lines35–40. The raw fetch has no request sequence/AbortController or current-auth response guard. A failed request clears local data but does not invalidate the enclosing authentication generation. An earlier request can subsequently setData and clear the error while the same management component remains mounted.

Independent reproduction: `management-race.mjs` extracts and executes the actual load function body (only removing its TypeScript assertion), issues two deferred responses, resolves the newer one as denied, then the older one as an allowed fictional directory. After denial: data absent, access error present. After older response: data present, error empty. See `management-race.json`. This is deterministic function-level execution, **not** a claimed browser-timed revocation test. An enclosing explicit account refresh unmounts this component, but overlapping Inspect requests alone do not do that.

Practical consequence: previously authorized user/membership/security-history data can reappear after a newer denial/revocation result. Server mutation authorization is not shown bypassed. Browser reproduction recipe: hold an allowed Inspect response, revoke the manager or let recent-auth expire, issue a second Inspect which denies, then release the first response. Expected withholding is absent in the inspected loader.

### P2 — Manager-induced session revocations are attributed to the target user

Files: `backend/src/dis_os/auth_service.py:278` (revoke), `:389` (membership-change caller), `:417` (user-change caller), and `:91` (event projection).

Fresh disposable API/service probe: create Steward sessions and a separately provisioned manager; manager revokes Steward membership with an explicit reason/version. Three resulting session_revoked events all carry the Steward's actor_id/session correlation, rather than the manager initiating revocation. The separate membership_changed event correctly names the manager. `revoke(session)` passes the victim session to `event`, so the source also affects administrative user disablement and automatic session-limit eviction attribution.

Evidence: `api-probes.json`, check “manager revocation audit attributes initiating manager” FAIL. The same probe verifies the revocation actually invalidates a captured Principal; this is truthful audit attribution failure, not an observed privilege-escalation bypass. Required-audit fault injection on that operation rolled back grant, epoch/session and audit changes successfully.

## PASS / FAIL / UNVERIFIED by requested area

| Area | Disposition | Fresh evidence and limits |
| --- | --- | --- |
| 1 Protocol enforcement | PASS for tested paths; full area UNVERIFIED | Real isolated TLS browser authorization/code/token exchange, S256 in authorization, callback replay rejected and query stripped. Independent signed-token matrix accepts valid token and rejects wrong issuer/audience/nonce/expiry/future auth_time/signature/azp, malformed token and alg-none. Wrong-key test hit bounded cooldown. Direct wrong-PKCE, stolen-browser-state, missing required claims, multi-key rotation/refresh traffic ceilings and arbitrary redirect attempts were not independently executed. |
| 2 Mode/identity isolation | PASS for tested paths | Demo bearer401; Pending/manager business access403; foreign tenant direct case404; Viewer read200/write403; Pending has no memberships. Source confirms exact configured issuer+subject lookup, no email/group-derived grants and explicit allowlist management only. Real-person identity assurance is unavailable by design. |
| 3 Sessions/CSRF/browser state | FAIL | Secure/HttpOnly/Lax/host-prefix session cookie; missing/wrong CSRF403; hostile Origin/Host/forwarded proto403; idle and recent-auth equality rejected; real local logout clears case. Management response race above fails. Browser localStorage/sessionStorage empty at inspection. Absolute-expiry equality, logout-all, scope rotation, cross-tab expiry, validation draft retention and all delayed body-response variants were not freshly exercised. |
| 4 Authorization/concurrent work | FAIL for audit attribution; broader behavior UNVERIFIED | Fresh role/tenant/direct-case denial and captured-actor revocation pass. Source shows case require/current guard, SQLite entry/precommit checks, council post-await authorization and response-release checks. Nested evaluation references, older observation-correction parents, simultaneous writes, council-await revocation and idempotent replay were not freshly reproduced; prior passing regressions are historical only. |
| 5 Transaction/restart/restore | PASS for tested paths; full area UNVERIFIED | Required membership-security-audit injection leaves original membership, session authority and event count intact. Actual owned API termination/restart preserves browser session and exact created case identity. Online backup copied to a new path refuses auth until explicit quarantine reconciliation; old manager session then rejected. Login/logout/business pre/at/postcommit fault matrix, interrupted council tasks and restored-grant ledger reconciliation were not independently exhausted. |
| 6 TLS/operational separation | PASS for inspected local configuration; live operation UNVERIFIED | Browser uses only ephemeral certificate SPKI exception; no global TLS/security bypass/system trust modification. Config permits exact HTTPS127.0.0.1 origins and fictional_only; launcher disables proxy trust/access logs. Authenticated APIs recheck TLS/origin and reject forwarded headers. No external issuer/MFA/recovery/production compatibility tested or configured. |
| 7 Reliability/visual evidence | Visual checks PASS in fresh viewport; reliability UNVERIFIED | Fresh actual200% viewport is unclipped; factor2, innerWidth640, scrollWidth640, devicePixelRatio2. Account/reload/scope/logout controls visible, keyboard Tab reaches scope and logout works. Retained whole-suite startup/cleanup failures remain unresolved. No human screen-reader/comprehension acceptance. |

## Fresh attempts, expected values and isolation

Declared budget before execution: one fresh API/security probe run and one browser journey, with at most one setup-diagnostic retry. No unchanged full suite rerun. Fresh expected outcomes were explicit401/403/404/200/201, expiry equality, unchanged revision/event counts on rejection, invalid-token rejection and exact original case identity on process restart; not application outputs reused as expected answers.

- `probe.py`: independently composed real application/store/service with fresh UUID actors, fictional records, controllable server time and a fresh signing key. 32 checks:31 PASS,1 FAIL (audit attribution). Lower-layer identity setup deliberately invokes verified-session issuance directly for fault/clock isolation; **it is not represented as protocol login evidence**. Protocol evidence comes from the real browser exchange separately.
- Browser attempt1: real TLS login passed, S256/cookie/storage checks passed. Reviewer used Playwright's standalone request client for replay, which does not inherit Chromium's SPKI trust, and received a self-signed certificate error. This is a review-harness failure. Its transient callback/cookie error details were redacted from saved JSON; no product credential leakage is inferred. Services/context were closed. Retained `browser-attempt1.json`.
- Permitted diagnostic retry used a new fixture and the trusted browser transport for replay. All11 browser checks passed: login, S256, stripped query, cookie flags, absent persistent browser credentials, replay denial, authenticated write, actual restart, native200%, keyboard scope focus, logout clearing. `browser-results.json` records API starts3323.06/3546.88ms, issuer2776.67ms and context.close429.40ms. Each startup retains the existing5second bound. This dedicated script has no full-suite30second scenario deadline and cannot substitute for the failed suite.
- `management-race.mjs`: read-only extracted-function probe with controlled ordering; no additional services/browser run or application source edit. Demonstrates the second defect without pretending to be a real network revocation.

## Retained reliability failures independently classified

Read original startup JSON and cleanup-operation projection under committed `docs/testing/evidence/local-authentication/final-browser-failures/`.

1. Desktop OIDC/restart API: initial child not exited at5011.08ms, empty stdout/stderr. Issuer already ready. Failure occurs before browser workflow. Exact import/startup phase is not established; no evidence of bind conflict, wrong port, database corruption or natural process exit.
2. Desktop Viewer API: same class at5016.01ms, empty stdout/stderr and no recorded exit. Not a failed Viewer/zoom assertion. The later teardown timing does not identify the startup cause.
3. Desktop SQLite restart: both starts returned health200 at4390.15/4369.82ms. Trace projection shows native storage/history/focus/geometry assertions and screenshot completed; blank-page navigation and unroute succeeded. Context.close at storage.spec.ts295 took3519.071ms across remaining30second deadline. This is a post-assertion cleanup deadline, not a numerical or authorization assertion failure. Why close was slow remains unknown.

Fresh isolated startup/close succeeded; this establishes **non-reproduction only**. It neither proves resource contention nor repairs a lifecycle issue. No hosted CI was queried or retried; earlier433 backend/87 frontend/151 browser plus3 failures remains historical implementation evidence.

## Screenshots and remaining evidence gaps

- `native200-viewport.png`: fresh1280x900 viewport screenshot, browser zoom2 and CSS viewport640. No right clipping; account controls and warning visible. `zoom-geometry.json` records controls within bounds. This demonstrates that an unclipped viewport capture is possible; it does not prove the exact cause of the older full-page capture clipping.
- `signed-out-native200.png`: anonymous state after keyboard/control exercise and local logout.
- `browser-results.json`, `api-probes.json`, `management-race.json` contain safe results. Fixture keys/databases/private profiles are ignored local review resources and must not be published.

Review is incomplete against the entire requested adversarial matrix: especially awaited council revocation, simultaneous writes, older correction/evaluation references, login/logout/business postcommit faults, direct PKCE/state theft and bounded JWKS refresh tests, draft/scope/expiry races. Those remain explicitly UNVERIFIED; no complete security approval follows. Live-provider interoperability, MFA/recovery, human accessibility, founder backup and production readiness remain unverified. Real default-path release stays blocked. No fixes were implemented.
