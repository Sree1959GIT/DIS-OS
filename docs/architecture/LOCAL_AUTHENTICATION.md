# Local fictional authentication operations

Implemented under ADR0019 and accepted into `main` by fast-forward at `c74b241de5e21450b261d08f905c834830843663`; the feature branch remains retained. See [integration evidence](../testing/evidence/local-authentication/integration/README.md). This exercises an actual OIDC authorization-code/S256 PKCE exchange and signed ID-token verification against an **offline fictional issuer**. Choosing a fixture subject is not authentication of a real person. No external provider, credentials, MFA, password recovery, production operator or deployment has been configured. Business specialists remain simulated and real default-path release stays blocked.

## Modes and trust

The existing `local_demo` composition and schema 1 stores retain their public demo tokens, role selector and original attribution. `local_authenticated` rejects all bearer credentials, uses schema 2 with an explicit `authenticated` manifest and never seeds demo registry/audit or imports a demo file. It requires an absolute-path configuration, exact distinct HTTPS127.0.0.1 app/issuer origins, an explicitly reviewed fixture allowlist and a separate environment key. Conflicting storage overrides, HTTP origins, external issuers, forwarded headers and wrong Host/port are rejected. The supported launcher disables proxy-header trust. No HTTP exception exists in authenticated mode.

Authlib 1.9.10, joserfc 1.8.0 and cryptography 50.0.2 are locked; no handwritten signature crypto. Fixed metadata endpoints must match the configured issuer. HTTP responses are limited to 64KiB and a total3 second deadline (including queueing), at most4 concurrent network requests, no redirects/proxy environment/retries. Cached JWKS expire after 5 minutes; initial refresh is coalesced and an invalid/unknown key permits at most one refresh outside a5 second cooldown. RS256 only; issuer, audience/azp, signature, finite expiry/issuance/authentication times and nonce are validated. A failed/consumed code exchange requires a fresh login. Callback queries are immediately stripped; launchers suppress access logs so codes/state are not logged. Source text never controls an endpoint.

## Durable identity and transactions

Schema2 adds `identity_records(kind,id,version,payload)` with immutable update/delete triggers. Typed kinds are user (exact issuer/subject mapping), membership, session, prelogin, login and security_event. Revisions are independently stored, not an application-object dump; all retained revisions are validated on open. The existing per-family business tables/relationships remain unchanged. SQLite version1 files are refused in authenticated mode, and schema 2 files are refused by demo tools. There is no automatic version1→2 conversion. Fresh schema creation is transactional; incomplete/corrupt/unknown-version files fail closed and are never reseeded.

Explicit fictional config provisions new local UUIDs once, with at most20 identities and8 distinct workspace memberships each. Changed startup config never silently changes accepted grants. One effective role per user/workspace; no email identity, public signup, first-login admin, group-derived membership, role union or automatic legacy ownership. The generated manager has a separate global **fixture identity-management** capability and no business membership. It can inspect only this isolated fixture directory, change allowlisted workspace memberships or enable/disable provisioned users, with expected versions, a reason and recent sign-in. It cannot grant itself a business membership, change management capability online or disable itself/the last enabled manager. Management capability is explicitly assigned in the fixture config; it is not a Steward permission.

Session cookies are256-bit opaque random values; only SHA256 verifiers are stored. `__Host-dis_os_session`/prelogin cookies are Secure, HttpOnly, Path=/, SameSite=Lax and have no Domain. Session-bound synchronizer CSRF and exact Origin plus JSON content type protect mutations. Provider tokens never become application credentials, cookies, browser storage or retained database fields. PKCE verifiers are encrypted under the separate environment key; encrypted historical transaction revisions remain sensitive backup material even after terminal revisions clear the verifier. Login/prelogin issuance is capped at 10000 lifetime records,100 active login transactions; the fixture issuer caps pending tickets/codes at 100. At capacity, login explicitly refuses further work; there is no silent eviction of audit/history. No production abuse/rate-limit claim is made.

Idle expiry30 minutes, absolute8 hours, login transaction/recent sign-in 5 minutes, max5 retained active sessions/user, no remember-me. Equality expires. Idle activity writes are coalesced to at most once/minute; it never extends absolute expiry. Issuer `auth_time` pins recent authentication. Login/workspace change rotates verifiers; logout-all advances user epoch; membership/status changes atomically revise grants/epoch, revoke sessions and append security audit. Local logout leaves accepted writes/history and issuer sessions intact. Sign out locally then sign in again for a fresh recent-authentication window; no pretend MFA/step-up/recovery link is supplied.

Request identity is a server-projected Principal with a non-secret session/membership/version/epoch binding and a server-only current-authority guard. Requests, historical reads/tools, queued/awaited council work, idempotent replay, shared SQLite transaction entry/precommit and response release revalidate current authority. Revocation and commits serialize on the same lock, never across provider awaits. A revoked run terminalizes under the distinct system actor9000, with interrupted verification and no output release. New business audit uses additive schema 1.1 actor_context; legacy1.0 payloads, owners, approvals and demo actors100–103/200 remain unchanged. A legitimate accepted write may precede logout; a later401 does not undo it. Required audit failure rolls back acceptance. A failed volatile postcommit notification reports “Write committed” and accepted state remains inspectable/replayable.

## Windows fictional review

Run existing locked setup if needed. From `C:\DIS-OS`, build the frontend, then prepare an **unused** ignored fixture directory:

```powershell
npm --prefix frontend run build
backend\.venv\Scripts\python.exe -m dis_os.local_auth_fixture prepare --directory C:\DIS-OS\.cache\auth-review --app-port 18443 --issuer-port 18444
```

The command refuses an existing directory and preprovisions its environment key inside the newly owner-restricted fixture directory. Startup loads that explicit key without overwriting it; creation of a new store never converts an existing database. Keep config/key/database/certificates in the ignored directory. Open two new terminals without changing founder services:

```powershell
backend\.venv\Scripts\python.exe -m dis_os.local_auth_fixture issuer --config C:\DIS-OS\.cache\auth-review\config.json
backend\.venv\Scripts\python.exe -m dis_os.local_auth_fixture api --config C:\DIS-OS\.cache\auth-review\config.json
```

Each command runs in its own terminal. The URL is `https://127.0.0.1:18443/?view=cases`. Certificates expire after 7 days and are not installed in system trust. For an isolated browser that trusts only this generated key, run the review helper from `frontend`:

```powershell
node scripts/review-auth.mjs C:\DIS-OS\.cache\auth-review
```

This launches the existing project Chromium with a dedicated profile and an exception restricted to the generated certificate's SPKI fingerprint; it does not disable browser security globally or alter system trust. Close only those owned review terminals/browser when finished. Starting the API again with the same config retains accepted sessions/work/history. Never use real subjects or data. Fixture keys/config must not be reused as a real issuer.

Review: sign in as Fictional Steward; create a case and an explicitly synthetic source/excerpt/assumption; reload and inspect exact history; stop/restart **only this review API** and reopen. Sign out, sign in as Viewer and confirm writes/reviews are absent. Multiple Workspaces starts pending until an explicit allowed scope is chosen; switching clears protected drafts/content and rotates the cookie. Identity Manager starts without business access; inspect fixtures and explicitly revise another membership with a reason. The target's sessions are revoked; sign in again to see the server-derived role. Pending has no business membership. Try keyboard, narrow width and zoom; automated accessibility is separate from human screen-reader acceptance.

## Backup, quarantine and recovery

The founder's database/backup remain unverified and untouched. Preserve the pre-authentication recovery tag at 934cd0c. Do not use schema 1 reset/restore tools against schema 2. For a running **owned fictional auth** database, the online SQLite backup API produces a consistent new target, including WAL commits, with a10 second bound:

```powershell
backend\.venv\Scripts\python.exe -m dis_os.auth_operations backup --source C:\DIS-OS\.cache\auth-review\authenticated.sqlite3 --target C:\DIS-OS\.cache\auth-backups\snapshot.sqlite3
```

Targets must not exist. Database/key files, backups and journals stay ignored/private. Never copy an active SQLite file using ordinary file copy. Restore uses a backup in a **new** disposable path; create a separate config pointing to that path and a **new, absent environment-key path**. Opening a copied file fails its path/recovery-epoch binding and remains quarantined. Inspect/reconcile the complete fixture identity/status/membership/management allowlist against the separately preserved revocation/incident ledger before enabling it. Disabled users must explicitly remain `enabled:false`; absence of a later revocation in an old backup proves nothing. Then, offline with no owner process:

```powershell
backend\.venv\Scripts\python.exe -m dis_os.auth_operations reconcile --config C:\DIS-OS\.cache\auth-restored\config.json --confirm RECONCILE-FICTIONAL-AUTH --revocations-reviewed
```

This explicit operator attestation replaces current fixture grants with the reviewed allowlist, advances user/recovery epochs, revokes every restored session, consumes login/prelogin transactions and appends a restore event atomically. It never overwrites existing environment keys or original databases. A failure after creating the external key but before committing leaves quarantine intact; inspect the unused target and choose a fresh key path for an explicitly reviewed retry. Do not guess/remove a key to bypass quarantine. An OS owner restoring a stale file over the original path **and** retaining old secrets is outside the supported restore procedure and cannot be made safe by SQLite alone. No production revocation-ledger service, encrypted-at-rest database, multi-worker/HA storage, tamper-proof audit or future-schema migration is claimed.

## Browser recovery and remaining gates

No protected browser persistence is added. Identity/scope invalidation, denied reads, expiry, uncertain network state and late responses with the wrong generation/session withhold data/drafts/Advisor/history and the storage promise. Same-context422 preserves ordinary form drafts. Multi-tab notifications and BFCache refresh are hints; ordinary tab focus does not refetch or discard a validation draft; server checks remain authoritative. No background polling. A session-status refresh conservatively unmounts protected views while authority is unknown; unfinished drafts should be saved before an explicit account refresh/scope change. No production provider logout, disablement propagation, account recovery, MFA/assurance, hostile multi-user security, real-data admission, deployment, independent security audit, human screen-reader/fresh-machine/path-with-spaces environment acceptance or decision-accuracy claim follows from these tests. See the durable acceptance evidence for actual results versus unverified items.

Optional OIDC/network libraries are imported only for authenticated composition/login, not demo startup or ordinary session/history reads. Protected fixture preparation performs key/permission work before service launch. Configuration validation hides accidental unsupported credential values from error text. New authenticated native-zoom profiles also live in the private ignored fixture directory, never CI-uploaded test-results.

Required authorization checks and audit remain mandatory. Optional coalesced idle-activity recording is separate: a failed renewal never assumes a longer lifetime and marks X-DIS-OS-Session-Activity:not-confirmed rather than converting an already accepted business write into a false failure. If current authorization storage itself fails at response release, protected content is withheld with503; an already accepted mutation is explicitly identified by X-DIS-OS-Outcome:accepted_response_withheld and a safe message to inspect history before submitting again. No mandatory audit failure is swallowed. Browser503 handling clears protected ownership; ordinary422 still retains the draft.

## Authentication acceptance corrections — 1 December 2026

Management directory publication is owned by both the latest request and the exact current authentication snapshot, including after body parsing; unmount invalidates ownership. Newer denial cannot be cleared by older content. Explicit authorized retry recovers. Revocation events distinguish initiating actor/session from affected user/session; administrative actions name the manager, self-service names its session, automatic session-limit eviction uses null system actor/session with an explicit reason. Existing event rows are immutable; new optional affected fields do not rewrite historical attribution. Required audit failures still roll back the shared transaction. See the separately preserved review and fix evidence under `docs/testing/evidence/local-authentication/acceptance-fixes/`.
