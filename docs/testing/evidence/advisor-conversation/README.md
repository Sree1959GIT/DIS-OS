# Conversation-first planning verification — 4 December 2026

Branch: `feature/intent-led-advisor-mvp`; starting checkpoint04c90b5dbdecb210203fdc76056e612d65c6b9f6. This is implementation verification, not independent or human acceptance. No proposed team or provider executed. Existing legacy tests continue to exercise earlier simulated workflows.

## Coverage

- Backend `test_advisor_planning.py`:13 offline tests. Simple first artifact/no Case or run; multi-role preferences/mandatory negatives; exact preview and approval digest; stale versions; immutable prior approval; tenant/workspace/Viewer/Auditor denials; unknown/forged identity/tools and advisor text; hostile user text; explicit unknowns; selected fields; exact excerpt/source versions; revoked-parent withholding of history/list/replay; memory and SQLite required-audit atomicity; restart/replay; concurrent identical and competing revisions.
- Frontend new unit files:6 tests. Specificity/continuity without invented options; complex-vs-simple/context-dependent prompts; explicit unknowns/context removal; bounded turns/labelled word matching; anonymous correction/no server preview; cancelled late preview withholding; explicit clearing and ownership of derived context after corrections.
- `conversation.spec.ts`: actual browser anonymous clarification → first saved plan → exact approval → changed question/unapproved revision → refresh/reopen → Viewer original-history inspection, with zero Case/run POSTs. Complex role coverage/preferences and mandatory controls, assigned question, save, axe/320px. Keyboard skip link/target and native200% interaction. Delayed actual authorized preview after role change cannot restore protected content; legitimate recovery.
- `authentication.spec.ts` new focused journey: disposable offline TLS issuer/API and fictional Steward; authorized existing decision, selected goal/constraints, currentness and separate qualification; follow-ups adapt to reviewed context; save/refresh/exact reference; exclude; logout clears protected content and browser GET returns401. Existing protocol/security tests remain unchanged.

## Attempts and corrections

Sandbox-only probes encountered cache/temp EPERM and a disposable pytest-temp permission error (12 passed/1 setup error). Repeated with normal authorized local filesystem access;13 backend and5 frontend tests passed. A new unit mock initially had incomplete RunLimits fields; corrected its typed fixture; no production limit changed.

Targeted browser attempt1:4 passed/4 failed. Anonymous and keyboard/native zoom passed on desktop/mobile. Signed-in TLS fixture served the previous frontend build, so new route was absent; complex “fewer” test started at the minimum4 roles. Rebuilt the actual fixture frontend and made the test compare explicitly more6→fewer4. Attempt2:2 passed/2 failed; complex desktop/mobile passed, signed-in test reloaded before confirming save. Added an assertion for committed saved state before refresh. Attempt3:4 passed/2 failed; saved-history and role-race journeys passed; signed-in flow completed through logout but final Node HTTP helper lacked the fixture TLS pin. Used browser fetch over the existing pinned connection instead, retaining the401 denial assertion. Full outputs/traces remain in ignored `.cache/advisor-conversation/targeted-attempt-*`; no credentials, profiles, databases or signing keys are published.

Final targeted and complete-gate results, screenshots and exact hosted snapshot are appended at delivery. No unchanged full-suite repeat is used to obtain green. Independent acceptance remains pending.

## Correction found during final inspection

The first complete gate passed:460 backend (248.84s),100 frontend unit (8.71s),11 harness,1 contract-drift and178 browser checks (8.5min), plus required static/build/schema gates. It predates the final context-correction regression and is not represented as verification of that later code.

A new focused regression then reproduced a real defect: clearing a reviewed saved assumption let it reappear through fallback, and the correction form copied unedited derived fields into raw user understanding. The initial regression failed on the old assumption remaining visible ([before](correction-before.txt)). An intermediate fix exposed the separate mistake of treating completed prompts as explicit unknown declarations, which removed an unchanged derived goal ([intermediate](correction-intermediate.txt)). The final correction tracks explicit clears separately, preserves them across saved reopen, canonically serializes unknown fields and changes raw user fields only when the user actually edits them. Unchanged goal/constraints stay exact context references and disappear when excluded.

Final targeted evidence:6 unit tests passed ([after](correction-after.txt)); both desktop/mobile authenticated browser checks passed ([browser](correction-browser.txt),10.0s/11.1s). They prove the saved summary clears assumptions while retaining the original source-context assumption, then preview again after reopen to prove the clear persists. Excluding context still removes the unchanged derived goal. A new full gate is required because this is changed application/test code, not an unchanged repeat for green. Its result is separately recorded below.

## Limits

Deterministic planning is not model judgment, professional advice, factual truth or measured decision improvement. Planning approval does not execute or promote evidence. Context suggestions use simple word matching and display selected supplied records only. No general document search, live retrieval or voice transcription exists. Browser capabilities are observed without microphone permission or audio capture; flags cannot establish private/local transcription. Screenshots/axe/keyboard tests are automated evidence, not human screen-reader/comprehension acceptance. Founder data/services/provider allocations and main/provider/recovery refs are preserved.

## Final corrected-tree gate

`scripts/check.ps1` completed successfully once after the explicit-clear/context-ownership correction. [Complete output](final-full-gate.txt):460 backend tests in223.64s;101 frontend unit tests in7.35s;11 harness tests;1 deliberate contract-drift rejection test;178 desktop/mobile browser tests in8.3min. PowerShell setup regression, Ruff format/lint, mypy, frontend format/lint/types, OpenAPI/client drift and build all passed. No required gate skipped, no retries, no worker/deadline changes. The earlier [pre-correction gate](pre-correction-full-gate.txt) remains distinct.

Environment actually used: Windows; PowerShell7.6.9, Python3.14.7, Node24.22.3 (existing process-local tool path), npm11.6.2, Playwright1.65.0, TypeScript5.9.3 and Vitest4.1.12. This does not establish fresh-machine or path-with-spaces acceptance. Historical startup/context-close failures did not recur in these two full runs; their causes remain unresolved. Non-reproduction is not a reliability guarantee.

Tracked text-output copies normalize line endings, trailing line whitespace and excess blank EOF lines only; statuses, assertions and non-whitespace content are unchanged. Original outputs remain separately under ignored `.cache/advisor-conversation/`. [Raw/copy hashes](text-output-hashes.json) record that distinction.

Safe fictional screenshots (hashes/dimensions in [manifest](screenshots.json)): [simple desktop](simple-plan-desktop.png), [simple mobile](simple-plan-mobile.png), [multi-role desktop](complex-plan-desktop.png), [320px](complex-plan-320.png), [signed-in reviewed context](signed-in-context.png), [native200% viewport](conversation-native-200-viewport.png).

Visual inspection found that the initial [native full-page capture](conversation-native-200.png) is clipped. It is retained as an artifact limitation, not passed off as an unclipped view or a demonstrated interaction defect. One supplemental owned-service visual probe was declared/run:1 passed in11.2s ([output](supplemental-visual.txt)). Its viewport image was visually inspected; native zoom2, innerWidth640, innerHeight450 and scrollWidth640. It preserved normal deadlines/retries and changed no application or required harness code. No further full suite was run for artifact collection.

## Actual voice assessment

The full browser tests recorded [capabilities](voice-capabilities.json) without invoking speech/capture/install. A separate read-only `SpeechRecognition.available({langs:['en-US'],processLocally:true})` check in the supplemental owned Chromium profile returned **downloadable**, not available ([observation](supplemental-visual-voice.json)). No microphone permission, recognizer start, installation, model download or transcription occurred. Page-level external requests were blocked; none were encountered. This is a site/profile observation, not a guarantee about globally installed packs or the founder's browser.

The [primary Web Speech explainer](https://github.com/WebAudio/web-speech-api/blob/main/explainers/on-device-speech-recognition.md) describes explicit local processing, an installation step that may download models, and privacy-preserving availability masking. Therefore the observed status does not prove global pack absence. No approved ready-to-use transcription path is established; separate pack/site setup, explicit consent, no remote fallback, privacy and recognition/error-quality verification are needed before adding voice. Voice remains blocked; text is complete.

Hosted CI is inspected once after the feature push and reported separately in the delivery snapshot; this committed evidence asserts no hosted conclusion. Founder/independent acceptance remains pending. Main7e19dcdd7297ae916a8df14535fe13517ff12b36, Groq876d553580d76c126074248d8d5e4f6dfcb77fa1, Ollama bfdebce1cb67c66655ea96ee653bcff951ed99aa and recovery target934cd0cb266fc020e1be067f98963d5f7dedbea2 were verified unchanged before delivery. No inference allocation was read or spent.
