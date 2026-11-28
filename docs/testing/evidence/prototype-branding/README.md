# Connected Perspectives prototype branding —28 November2026

Baseline `a8b69f20936c94dcbd1e3de095d5b811d5f2c097` matched clean main. The founder approved **B — Connected Perspectives** and the exact Home headline/supporting copy. This is the logo concept B within application Direction A; no alternative UI direction was selected. The supplied concept board was inspected before editing and retained separately under docs/design/brand/reference, never embedded into the application.

## Assets and scope

[Asset specification/masters](../../../design/brand/README.md) describes colour, monochrome, reversed and simplified favicon SVGs. [Manifest](asset-manifest.json) records canonical Git-LF byte counts/SHA256; normalize CRLF to LF when checking a Windows checkout. Three closed flat paths, no raster/font/external content/filters/gradients/scripts. The separate live Georgia/system-serif wordmark uses existing fonts. Prototype header/Home and prototype-only favicon use the identity; dark appearance uses reversed ivory, light uses forest/brass. The browser-tab icon has its own light/dark media treatment. Actual browser-tab chrome across browsers remains for founder visual review; the headless gallery verifies the SVG at favicon sizes.

The approved headline is **See the options. Choose with clarity.** Supporting copy is **Bring evidence, risks and next steps into one clear decision workspace.** Individual decision h1 questions, routes/state, evidence versions, roles, fixtures, algorithms, APIs and functional app remain intact. No dependency installed. Only the appearance preference remains persisted, with work/reset disclosures unchanged.

## Actual targeted checks

- Asset unit checks:3 passed (self-contained XML safety; common full-size geometry/separate favicon; internal3:1 ink/surface legibility target). The initial TypeScript check identified missing SVG module declarations; standard static URL asset handling resolved it without adding global types/dependencies.
- [Initial browser attempt](targeted.txt):6 passed/4 failed. New branding tests incorrectly expected a filename in image src; Vite legitimately inlined the small SVGs. Corrected tests parse actual SVG content and assert the correct palette, supporting external URLs and inline vectors.
- [Second targeted attempt](targeted-asset-content.txt):4 failed on a new test's programmatic focus after pointer interaction expecting keyboard-only focus-visible. The check now actually traverses Shift+Tab to Home, asserts focus/outline and activates Enter. Existing focus CSS was retained.
- [Final focused verification](targeted-keyboard.txt):**10 passed**, desktop/mobile. Home copy, decorative symbols/one accessible Home link, actual colour/reversed palettes, favicon loading, desktop/320px axe/overflow, keyboard focus/navigation/Back,16–96px vector ink/counter rendering and actual native200% Home branding plus existing exact-history/context keyboard checks pass. No assertion was disabled, timeout increased or retry added.

At320×844 the Review evidence action stays within the initial viewport; the vector and wordmark do not create an extra header row or horizontal overflow. Native200% reports zoom2,640 CSS-pixel viewport, DPR2 and scrollWidth640. These are automated browser/landmark/label/axe checks, not human screen-reader/comprehension or founder acceptance.

## Before and after

Before captures are preserved historical evidence of the pre-brand runtime represented by a8b69f2; they are explicitly **not newly rerun checks**. [Provenance](before/provenance.json) records source paths and hashes. After captures are newly produced by this branding task using fictional fixtures.

| View                          | Before                                  | After                                                                                                               |
| ----------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Home light                    | [Before](before/light-home-desktop.png) | [After](after/home-light-desktop.png)                                                                               |
| Home dark                     | [Before](before/dark-home-desktop.png)  | [After](after/home-dark-desktop.png)                                                                                |
| Home320px                     | —                                       | [Light](after/home-light-320.png), [Dark](after/home-dark-320.png)                                                  |
| Native200%                    | —                                       | [Light](after/home-light-native-200.png), [Dark](after/home-dark-native-200.png), [geometry](after/native-200.json) |
| Asset sizes16–96px / variants | —                                       | [Light](after/asset-sizes-light.png), [Dark](after/asset-sizes-dark.png)                                            |

Manual visual inspection of the rendered size sheet, dark desktop Home and light320px Home confirmed the three-part D, transparent counter, legible wordmark and compact headline/supporting line placement. This is engineering visual QA, not founder selection of the final refinements or a human usability study.

## Gates and remaining limits

The required full scripts/check.ps1 result is recorded at closure below; targeted results are not substituted for it or hosted CI. All existing tests/deadlines/workers/retries stay intact. Use isolated API18000/web15173 and owned browser profiles; founder services/data are not restarted/reset. Windows/Linux CI is followed after normal push; no unchanged-suite or failed-job retry merely for green.

The prior Windows council timing/context failures remain separately documented under ui-multiscreen/baseline-windows; later passes do not establish their root cause. Human screen-reader/comprehension, manual zoom, real device, fresh-machine/path-with-spaces remain unverified. No production identity/storage, live providers, research or real default-path release is enabled. Private research remains untracked. [Review guide](../../../design/PROTOTYPE_REVIEW.md): use a free25173 and open http://127.0.0.1:25173/prototype.html#/home. Stop at founder visual review; no functional-app branding integration or Sprint5.

## First full gate and bounded scan correction

[First complete transcript](first-full-gates.txt):363 backend,74 frontend units, contract/format/lint/type/build gates passed; browser result **122 passed/4 failed**, so the command returned1. Failures: retained evidence-history native200% desktop, retained council mobile, and the light/dark desktop six-case scan groups. All eight new branding tests passed. This is a failed whole-suite attempt, not a full-gate pass.

[Preserved operational traces/error contexts and timing extraction](first-full-failures/trace-timings.json) show both case groups reached all6 routes and12 scan equalities without assertion errors, yet exceeded the30s aggregate deadline; context close took10.2/16.4ms. The retained native-history/council tests also reported total deadlines without an assertion error or unfinished call in their operational event streams; their context closes completed (roughly8–518ms). A successful assertion stream alone does not establish reliability or exclude other causes. No resource-contention cause or causal link to branding is established. Root app JS/CSS asset names/bytes remain identical to baseline. Raw failure ZIPs are kept under .cache/branding-20261128/first-full-failures; durable operational streams, error contexts and the full transcript preserve the relevant evidence.

Correction is test-only: split independent prototype screens into contiguous groups of3/2/3/3. Every one of the11 screens/stages still receives both layout checks, axe, overflow, numeral and screenshot assertions in both themes and projects. Same30s default, workers2 and retries0; no assertion removed, no production behavior changed. The two retained functional-app scenarios are unchanged. A targeted check and then one complete required run follow this specific harness change; an unchanged suite is not repeated merely to obtain green. Current matrix becomes134 browser cases due to smaller test boundaries, not additional product features or a quality ranking.

## Final local gate

[Bounded group verification](bounded-groups.txt):16/16 passed. [Complete required run after the test-only change](full-gates-bounded.txt):**exit0 / PASS: all required DIS-OS gates completed.**363 backend,74 frontend unit,1 intentional contract-drift negative,134 browser tests; setup/format/lint/type/live OpenAPI/generated-client/build/authorization gates all ran without skips. All new branding checks and retained journeys passed. No test deadline/worker/retry was changed. The first failed full run and its two retained native/council timeouts remain preserved; their non-reproduction here is not root-cause resolution.

Actual environment: Node24.22.3, Python3.14.7, Playwright1.65.0, Windows kernel10.0.26300.0, Windows PowerShell5.1.26100.10068 for the full gate. Production build keeps functional app assets app-RRA4xTKb.js/app-BwzPKAnK.css and shared client-BaUToD7D.js identical to baseline. The separate prototype entry emits favicon-B1JUtGHM.svg (valid self-contained XML, three paths and retained colour-scheme rule), its own JS/CSS, and inline vector symbol data. No concept PNG ships in dist; no functional-app favicon link or asset import was added. No system tool/dependency changed.

New/changed design/review/asset/evidence documentation passed formatting and local-link checks. A bounded changed-file credential-pattern scan found no suspected values; private research remains untracked. The normal push's existing Windows/Linux matrix is followed to completion and reported with exact links in the final task response. Do not infer hosted success from local results. The final CI observation can be saved under .cache without an endless evidence-only commit chain; durable source assets, before/after screenshots, first failure and both local outcomes are already in the repository. Stop at founder visual review.

## Delivery metadata verification

The first post-push check exposed Windows line-ending capture differences in the optional asset manifest: original working-copy CRLF digests differed from Git's LF-normalized SVG blobs. The manifest now hashes canonical Git bytes and explicitly states the verification basis. [Independent verification receipt](manifest-verification.json) preserves original capture values and compares each delivered Git blob with normalized working-copy bytes. All four match; no vector geometry, application or test code changed. This is a metadata correction, not another full-suite retry. The previously passing local code gates remain applicable; final normal-push Windows/Linux CI is followed for the corrected metadata commit as well.
