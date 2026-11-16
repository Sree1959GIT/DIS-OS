# Sprint 1 acceptance corrections — 16 November 2026

This is the durable evidence location defined in TEST_STRATEGY.md. Only fictional demo material is permitted. Recovery/source baseline: 004ff6c9c96d0dd6379262c1b7d8e563e058c20f. The founder's running services/data must remain untouched; browser checks own ports 18000/15173 and use fresh sessions.

Original automated acceptance found: a wording-only revision upgraded a saved excerpt v1 link to current v4; no UI control inspected the saved historical content; canonical retirement guidance displayed a premature-expiry message. The ignored original report/screenshots were inspected before edits. Three independent backend regressions reproduced these failures before correction. This is not founder manual acceptance.

Fixes: default-preserve API semantics; explicit audited link replacement; composite editor values; exact saved excerpt and captured-source inspection with complete access checks; independent expiry/retirement guidance. ADR 0004 records the intentional ClaimUpdate migration to projection 1.2 and process-lifetime limits. No decision-accuracy claim is made.

Final local full `scripts/check.ps1` exited **0**, with **114 backend**, **9 frontend unit**, **1 negative contract-drift** and **20 browser** tests passing. All format/lint/type/OpenAPI/generated-client/build/authorization gates passed; no required skips or automatic retries. See local-results.json for actual environment and observed final output. Native desktop zoom was verified at factor **2**, CSS viewport **640×450**, devicePixelRatio **2** and scrollWidth **640** in a physical **1280×900** window. The mobile project separately checked 320px reflow. Test timeouts/retry settings were unchanged; an initially overlong combined test was split into independent functional and native-zoom cases with all assertions retained.

The complete browser creation/revision flow and the separate native-zoom test both run on the real isolated API. The zoom test arranges fictional records through that API, then uses keyboard/browser controls for history and wording-only save/reload. The functional browser flow verifies exact historical text differs from current text; unchanged wording edits retain v1; explicit selection of v4 persists and records v1 → v4 in audit. Denied-history UI clears old data, supports retry, and shows no partial source/excerpt. Backend tests cover foreign scope, restricted current and historical ACLs, unknown/cross-case/raw targets, stale versions and prior links, intentional removal and bound audit deltas. All original synthetic/freshness safeguards remain.

| Screenshot                                                    | Observed evidence                                                                                         |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| original-version-editor.png / original-unintended-upgrade.png | Original reported defect, fictional cached captures preserved here                                        |
| history-preserved-v1-desktop.png                              | Wording-only revision v2 still links excerpt v1 after reload                                              |
| history-exact-desktop.png                                     | Historical excerpt v1 text, current excerpt v4, captured source v4 and current source v5                  |
| history-replacement-audit-desktop.png                         | Explicit v1 → v4 link replacement with reason, actor, timestamp and new claim version                     |
| history-narrow-mobile.png                                     | Read-only inspection at 320px without horizontal overflow                                                 |
| history-native-200-desktop.png / .json                        | True native zoom with visible keyboard focus; uncropped CDP viewport capture and measured factor/geometry |
| retirement-guidance-desktop.png                               | Expiry not yet due, independently permitted retirement and required reason                                |

Screenshots of exact history, preserved v1, native zoom and retirement were visually inspected. All data is fictional. These automated browser/axe/keyboard/zoom results do not establish human screen-reader or founder manual acceptance. Fresh-machine, path-with-spaces and human accessibility checks remain pending. No founder API restart or case modification occurred.

## Hosted verification

Application commit **f6f3f0dce4d3956a4c53e761268433f2e07a0146** passed [Windows](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43890409299/job/133379754166) and [Linux](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43890409299/job/133379753991) in [run 43890409299](https://github.com/Sree1959GIT/DIS-OS/actions/runs/43890409299). Each completed locked setup, every required gate and browser artifact upload: **114 backend, 9 frontend, 1 contract-drift and 20 browser** tests, including native zoom, with the final PASS line. Actual hosted logs show Node 24.22.2 and Python 3.14.10. No hosted failures or retries occurred. See ci-results.json for durable identifiers/results. The subsequent closing commit changes only this evidence/HANDOVER; its final CI result is reported at closure.
