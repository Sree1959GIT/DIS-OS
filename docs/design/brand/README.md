# DIS-OS — Connected Perspectives

Founder approval:28 November2026. Select **B — Connected Perspectives**, the three interlocking shapes forming a D, within the already selected **Direction A** application style. B is the logo concept label, not a switch back to the earlier analytical UI direction.

The supplied [concept board](reference/connected-perspectives-concept.png) is retained only for provenance/review. [Source metadata](reference/provenance.json) records its SHA256. The board is never imported into the prototype or embedded as a logo. Its old sample headline is superseded by the exact approved copy below. Private research remains untracked.

## Final vector assets

Masters live in [frontend/src/prototype/brand](../../../frontend/src/prototype/brand):

| Asset                                                                     | Intended surface        | Construction                                                                                             |
| ------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| [Colour](../../../frontend/src/prototype/brand/symbol-colour.svg)         | Warm light/white        | Brass upright `#9b762b`, upper forest `#194f40`, lower green `#2b6651`                                   |
| [Monochrome](../../../frontend/src/prototype/brand/symbol-monochrome.svg) | Single-ink light output | All three parts `#234d3c`                                                                                |
| [Reversed](../../../frontend/src/prototype/brand/symbol-reversed.svg)     | Dark green/charcoal     | All three parts warm ivory `#f4f0e6`; transparent seams retained                                         |
| [Favicon](../../../frontend/src/prototype/brand/favicon.svg)              | Browser tab,16–32px     | Optically simplified32-unit geometry with wider seams; colour in light browser appearance, ivory in dark |

The full mark is hand-refined flat Bézier geometry: three closed paths in a352×352 viewBox with a transparent counter and separating seams. The variants share identical contours; the favicon is separately simplified, not a shrunk concept board. No embedded image, font, external resource, script, filter, gradient, animation or opacity effect. Each SVG is under4KB. Assets are scalable implementation/export masters. Final contour and wordmark refinements await founder visual review.

Keep the **DIS-OS wordmark separate**, as live Georgia/system-serif text, falling back to Times New Roman/serif. No font is downloaded, embedded or redistributed. Installed font metrics may differ across systems; the symbol itself is font-independent. Avoid substituting guessed outlines for the concept board's generated lettering. Header wordmark is1.4rem desktop/1.25rem narrow; Home is1.75rem desktop/1.4rem narrow. Colours follow semantic ink, independent of the symbol palette.

Minimum full-symbol implementation size32px; header36px desktop/32px narrow, Home48px desktop/36px narrow. Use the simplified favicon at16/24/32px. Preserve at least one-quarter symbol-height clear space from unrelated content; the layout's gap/padding supplies this. Do not stretch, rotate, crop, add shadows or fill the transparent counter. Use reversed on dark surfaces, not the low-contrast forest version. Colour alone never means approval or factual authority. An internal3:1 ink-to-surface legibility target supplements rendered inspection; it is not a logo accessibility certification.

## Approved Home copy

**See the options. Choose with clarity.**

Bring evidence, risks and next steps into one clear decision workspace.

Only Home uses this headline/support. Every decision page keeps its actual question as h1. The brand lockup is compact; do not add a splash screen, oversized hero, extra metrics or a background concept-board image. Prototype/reset/no-API disclosures remain visible.

## Implementation and access

`BrandSymbol.tsx` selects colour or reversed from the effective prototype appearance. `img alt="" aria-hidden="true"` makes the symbol decorative beside the separate live wordmark. The header's single Home link keeps the accessible name **DIS-OS Home**. Do not add another "D logo" announcement. Focus remains on the whole link and Escape/route navigation semantics are preserved.

The favicon link exists only in prototype.html. Its media style follows the browser/OS tab appearance rather than forcing browser chrome to match an in-page Light/Dark override. The functional index.html, routes, APIs, authorization, fixtures and engines are untouched. No public/global favicon is replaced and no dependency is added.

Review [before/after evidence](../../testing/evidence/prototype-branding/README.md) and the [prototype guide](../PROTOTYPE_REVIEW.md). Stop at founder visual review. Human screen-reader/comprehension, manual zoom, real-device and fresh-machine/path-with-spaces checks remain separately unverified. Existing real-release/provider/persistence gates remain blocked.
