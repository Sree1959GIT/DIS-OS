# Isolated UI prototype acceptance evidence

Baseline4396176d7df0f3a27818be3a1e2f660a4770869b,28 November2026. Founder design selection and broader integration remain pending. One fictional journey is demonstrated; no full-app redesign or release approval is claimed.

## Discovery and scope

[Current UI inventory](../../../design/DISCOVERY.md) records fresh fictional source-app screens across cases, evidence, calculations, council, comparison/choice, roadmaps/outcomes and evaluation. Disposable API/web26344/26343 and fresh browsers preserved founder services/data. Saved-history captures supplement the form inventory. The first history probe incorrectly sought a calculation UUID instead of its accessible Open calculation control; that cache-only selector was corrected without inferring an app defect. Snapshot dates use the disclosed fictional fixture clock.

DESIGN.md maps semantic tokens to plain CSS. Four requested official repositories were evaluated; private research remained local and uncommitted. No third-party installer/tool was run. ADR0015 records the isolated HTML/module/CSS entry. Existing routes/defaults, app components/CSS, API/backend behavior and dependencies remain unchanged. No API requests or browser persistence are used by the prototype.

## Targeted observations and corrections

Initial focused run:2 journey passes,2 layout/axe failures because the prototype boundary banner lacked a landmark. It now has a named region; unchanged focused assertions then passed4 tests. The final targeted run with dialog/roadmap axe coverage and improved screenshot framing passed4 tests in20.4s.

Visual inspection subsequently found wrapping stage numbers at320px and a clipped Playwright full-page screenshot at native zoom. Numbers now cannot shrink/wrap, with a single-line geometry regression. CDP viewport capture replaces only the native screenshot mechanism, matching existing acceptance tests; native zoom/layout assertions remain. These final frontend changes occurred while the full gate was still in unchanged backend tests, before frontend gates began. The final complete run verifies final source and supersedes intermediate captures.

The browser checks exact synthetic excerptv1/v3 and captured sourcev1/v2 inspection/linking; keyboard skip-link, dialog Escape/focus return; explicit divergent choice/reason; retained invalid draft and stage navigation; local choice history; roadmap risks with approval unavailable; Viewer restrictions; role draft clearing; reload reset; zero API requests. Axe scans both320px overview alternatives, dialog and roadmap review. Reduced-motion media, narrow overflow and actual native factor2/640 CSS pixels are checked. Automation does not establish human screen-reader/comprehension or founder acceptance.

## Full gates and environment

scripts/check.ps1 runs without skips on isolated18000/15173 with reuse disabled. Final transcript, actual environment/counts, bundle measurements, screenshots and hashes are recorded alongside this file after completion. No package-lock, runtime dependency or system-wide installation changes. Existing Windows native-browser cleanup reliability remains UNVERIFIED; a passing run does not establish its cause/resolution. No retries, timeout/worker changes or weakened assertions.

## Founder review and remaining gates

[Launch and review guide](../../../design/PROTOTYPE_REVIEW.md) includes both alternatives. Select direction/navigation/wording and component strategy before broader rollout. A is provisional. Human AT/comprehension, founder manual zoom, fresh-machine/path-with-spaces, real provider/outcome evidence and real default-path release remain unverified/blocked. No full UI migration, infrastructure, live providers/research, voice/graph/persistence/production identity or Sprint5 work.

## Actual final local result

The complete scripts/check.ps1 returned exit0 and PASS: all required DIS-OS gates completed. Actual counts:363 backend,69 frontend unit,1 intentional contract-drift negative and106 desktop/mobile browser tests. Every format/lint/type/setup/live OpenAPI/generated client/build/API/authorization/browser gate passed; no required gate was skipped. New prototype scenarios account for4 browser passes. Final source and unchanged existing application were covered in this one complete run. See full-gates.txt, results.json and environment.json. Hosted CI is followed for the normal closing commit; exact final links/status are reported in the task response, not inferred from local results.

Final screenshots: [A editorial](screens/prototype-editorial-desktop.png), [B analytical](screens/prototype-analytical-desktop.png), [A320px](screens/prototype-editorial-320.png), [B320px](screens/prototype-analytical-320.png), [native200%](screens/prototype-native-200.png), [divergent-choice roadmap](screens/prototype-roadmap.png). Mobile-project captures use the mobile- prefix. Overview captures show the visible main focus outline after skip-link use. The320px stage grid intentionally keeps every stage visible at a vertical-space cost; founder review should assess whether a compact selector is preferable before integration. This is a design trade-off, not evidence of human comprehension. Native zoom was exercised on provisional direction A; both alternatives were inspected at desktop/320px with axe. The original clipped intermediate native capture is superseded by the CDP viewport screenshot and exact factor2/width640/dpr2/scrollWidth640 JSON.

Current production build measurements are in bundle-measurements.json. Prototype-only JS is19260 bytes and CSS12513 bytes; both entries also need the222440-byte shared React client chunk on a cold load. Gzip values are recorded separately, not presented as total runtime/memory cost. Existing index.html does not load prototype assets. No Astryx bundle or controlled baseline delta was measured.
