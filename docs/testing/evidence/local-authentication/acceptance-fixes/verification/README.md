# Authentication response ownership and revocation attribution

1 December 2026. Fix verification on the isolated authentication feature branch. The original independent review is preserved separately in `original-review/`; its paths into ignored prior review directories describe original supplemental artifacts. Only safe fictional screenshots/results are copied. No private certificates, cookies, profiles or databases are committed.

## Implementation

The actual ManagementControls uses ManagementLoader with monotonic request ownership and exact authentication snapshot ownership. Checks occur after fetch, after asynchronous JSON parsing and before errors/data are published. Unmount disposes ownership. A newer denial stays visible when an older success arrives; an authorized current request can recover. No polling or browser draft persistence was introduced.

SecurityEvent adds optional affected_user_id/affected_session_id. Actor/session identify the initiating server-verified manager or self-service session. Session-limit eviction uses a null system actor/session and explicit system reason. target_id/version still identify the affected session's exact revocation revision. Old immutable event rows are retained; legacy absent affected fields are not retrospectively inferred or rewritten. Restore reconciliation remains a separate system-attributed event. API inputs contain no actor override.

Required revocation/session/audit writes retain existing shared SQLite transactions. New regressions cover administrative membership removal, account disablement, self-service, system eviction and required eviction-audit rollback. Existing membership/logout/business fault coverage remains required.

## Actual process interruption

The fresh probe started an owned TLS API and disposable authenticated database, approved a timeout-simulated exact adaptive team and killed only its child tree while Risk had started. Restarting the same path retained one run and its idempotency reservation, marked run `failed` and verification `interrupted`, retained history, and withheld all outputs/Advisor. No work resumed automatically. Replay returned the original run and no second run appeared. Both starts reached health inside five seconds (1587.31/1582.51ms).

The probe initially expected an `interrupted` run-status enum; the implemented/documented model uses `failed` run plus `interrupted` verification. Preserve its raw results alongside the read-only inspection correcting that review expectation. This was an expectation error, not a production status change. Accepted writes remain. No founder services/data were used.

## Checks and remaining limits

Results will be finalized after the single full required gate. Initial unprivileged checks encountered fixture/cache permissions and are not passes; elevated targeted backend checks passed46 and loader/auth-state unit checks passed12. An initial browser invocation served stale pre-fix dist assets; after building the frontend, targeted checks use current compiled code. Strict Python typing passes from the documented backend working directory; an initial root-directory invocation missed its existing configuration.

No assertion, timeout, workers or retries were weakened. Retained historical Windows startup/context-close uncertainty remains separate from current results. No real provider, MFA/recovery, human screen-reader, fresh-machine/path-with-spaces or production readiness is established. Real default-path release remains blocked.

## Final local gate result

The corrected final `./scripts/check.ps1` invocation exited0 with `PASS: all required DIS-OS gates completed.` Python format/lint/strict types passed (84 files); backend437 passed in251.27s; live OpenAPI, generated TypeScript and deliberate contract-drift negative passed; frontend format/lint/types passed; frontend91 unit tests passed; Vite build passed; desktop/mobile Chromium156 passed in8.9minutes, no skipped tests or retries. See `full-gate-final.txt`. Actual environment: Windows, PowerShell7.6.9, Python3.14.7, process-local Node24.22.3. No installations or system-tool changes.

The earlier partial full invocation was deliberately stopped before browser work after inspection found that appending boilerplate could exceed a valid500-character manager reason. It was not a suite pass. The fix preserves the exact input reason, both maximum-length administrative regressions passed, and the one corrected final full gate above ran afterward. This was a justified changed-code verification, not an unchanged-suite rerun to obtain green. The targeted built attempt also exposed an overly strict business-session-header check for the separate management API; removing that assumption retained the actual request/authentication ownership controls and restored legitimate recovery. Preserve targeted attempts1/2 plus the final pass separately.

No retained startup/context-close reliability failure recurred in this final gate. This establishes one successful run, not the historical cause or a reliability guarantee. Hosted CI is inspected only once after normal feature push; no waiting/retries, PR creation or merge. Current hosted status is reported separately from local results in the completion message.
