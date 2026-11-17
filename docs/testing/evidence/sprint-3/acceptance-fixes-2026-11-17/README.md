# Sprint 3 acceptance corrections — 17 November 2026

New verification of the four confirmed findings against baseline `9a40af4d4e3e6f67d232a039d9f0dada66cc6fe1`. The [original independent review](../independent-review-2026-11-17/README.md) remains separate, unchanged, with source/repository-LF checksums.

## Local gates

The complete `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check.ps1` finished with exit0 and `PASS: all required DIS-OS gates completed.` See [full transcript](full-gates.txt) and [results/environment](local-results.json).

| Gate                                         | Observed result                      |
| -------------------------------------------- | ------------------------------------ |
| PowerShell boundary/native invocation        | PASS                                 |
| Python format, lint and strict types         | PASS                                 |
| Backend unit/API/authorization/history/audit | 225 passed                           |
| OpenAPI and generated frontend drift         | PASS                                 |
| Temporary incompatible-schema negative       | 1 passed; intended state restored    |
| Frontend format, lint and strict types       | PASS                                 |
| Frontend unit                                | 22 passed                            |
| Production asset build                       | PASS                                 |
| Desktop/mobile browser                       | 54 passed; zero retries, two workers |

Eleven new backend regressions cover recursive provider/tool projections and domain leakage, scoped reference denial, queued dispatch revocation, execution phases, cancellation, partial failure, legacy false passes and eligibility changing during Advisor execution. Nine hook unit tests cover fail-closed selected views, absent eligibility fields, access loss and deliberately ignored aborts. Eight new desktop/mobile browser cases cover refresh/reopen, Advisor as well as quotations, denied/late responses, outage/retry, truthful timeout/partial status, keyboard,320px and native200% zoom. Existing council browser checks remain passing.

The first complete attempt found formatting in the new browser test; Prettier corrected it and all gates were rerun. After adding capacity-wait reauthorization and its regression, all gates were rerun again for the final counts above. No required gate, assertion, timeout or retry policy was weakened/skipped. Existing locked installations were reused with process-local Node24; no system installation or provider SDK was added.

## Separate actual adapter/browser recheck

[Observed results](actual-verification.json), [console output](verification-output.txt), [isolated adapter](review_server.py) and [browser/API runner](verify_fixes.cjs) retain the independent recheck method. Isolated ports18231/15231, independent browser profiles, fictional records, test-only clock and ACL controls were used. Only owned review servers were stopped. Founder services/data were not restarted or reset.

The adapter creates a positive non-demo-metadata eligibility fixture directly for testing, never through shipped promotion APIs. An independent provider with normal simulation selectors returns its exact quotation. A formerly released quotation and Advisor disappear after actual policy expiry/ACL revocation; the original run/report remain unchanged. Captured numerical provider requests exclude nested evidence while full authorized user lineage remains. Separate frontend transport fixtures model eligible responses to exercise display/races; they do not establish factual authority. All data are fictional.

| Actual observation                                                                   | Screenshot                                                   |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| Historical pass retained; current stale quotation and Advisor withheld               | [Withheld content](verified-stale-content-withheld.png)      |
| ACL revocation removes selected history and analysis                                 | [Denied history](verified-revocation-no-history-content.png) |
| Successful retry removes obsolete outage alert                                       | [Recovered history](verified-recovery-alert-cleared.png)     |
| Timeout before verification: not started, no report/output, started Risk interrupted | [Truthful timeout](verified-timeout-not-a-pass.png)          |
| Narrow status inspection, scroll width320                                            | [320px](verified-status-320.png)                             |

Final gate screenshots include [current withholding](fix-stale-current-withheld-desktop.png), [late allowed response rejected](fix-late-allowed-response-withheld-desktop.png), [recovered outage](fix-retry-late-outage-cleared-desktop.png), [timeout](fix-timeout-truthful-status-desktop.png), [partial verified run](fix-partial-verification-passed-desktop.png) and [keyboard/native200% zoom](fix-status-native-200-desktop.png), plus corresponding mobile captures listed in local-results.json.

## Limits and founder acceptance

Verification establishes exact supported quotations, current eligibility, explicit labels and saved metric checks. It is not semantic truth, decision accuracy or independent expert consensus. Provider filtering uses typed projection plus recursive domain tags, not semantic classification/DLP of free text. Full lineage remains in authorized user history; references do not grant specialist tools.

Public demo identity, loopback-only in-memory storage/audit and restart reset remain. No live provider was configured/called; budgets are simulated. Actual tokenization/billing limits and remote cancellation remain unverified. Browser/axe checks are automated acceptance, not human screen-reader testing. Human screen-reader, founder manual zoom/accessibility, fresh-machine and path-with-spaces checks remain outstanding. Windows rechecks are in [HANDOVER](../../../../planning/HANDOVER.md). Optional focus changes and Sprint4 are excluded.

The native200% full-page capture is cropped in Chromium and does not show every section. The browser asserted the council verification heading and keyboard activation at native zoom, but this image is not complete visual/manual zoom sign-off. Element-level status captures and the separate320px image remain readable.

## Observed hosted CI

Implementation commit **25944cd2178a10755761eee84c9ba72a64a11fef** passed [run44084170494](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44084170494). Both [Windows](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44084170494/job/134042125580) and [Linux](https://github.com/Sree1959GIT/DIS-OS/actions/runs/44084170494/job/134042125022) completed successfully, including locked setup, all mandatory gates and artifact upload. Each reported225 backend,22 frontend,1 contract-drift and54 browser tests, ending with the required PASS line. Hosted Node was24.22.2. [Job steps and selected observed logs](ci-results.json) are retained separately from local results. The conditional Linux OS-library installation is inapplicable on Windows, not a skipped validation gate.

This closing documentation adds no application changes. Its final commit/run is reported after following that push to completion. Hosted setup does not complete founder fresh-machine or path-with-spaces acceptance.
