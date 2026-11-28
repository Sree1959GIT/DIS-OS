---
version: alpha
name: DIS-OS Decision Workspace Prototype
description: Provisional founder-review foundation, scoped to prototype.html only
colors:
  surface: "#faf9f6"
  panel: "#ffffff"
  navigation: "#f0f1eb"
  ink: "#233b36"
  muted: "#53675f"
  accent: "#244f42"
  accent-soft: "#e7eee7"
  border: "#cbd4cc"
  warning: "#6c4b16"
  warning-soft: "#f6efdf"
  focus: "#865500"
  error: "#9f3028"
typography:
  body:
    fontFamily: Segoe UI, system-ui, sans-serif
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: tabular-nums
  heading:
    fontFamily: Georgia, Times New Roman, serif
    fontSize: 2.65rem
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: -0.025em
rounded:
  panel: 8px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
motion:
  none:
    duration: 0ms
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.panel}"
    rounded: "{rounded.panel}"
    height: 44px
  callout:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
---

## Overview

Help a business user understand the current decision, the missing information and the next deliberate action. Direction A is a calm editorial workspace; direction B is a denser analytical alternative. Both await founder selection. A is provisional for the journey because evidence caveats and divergent choices need readable space. Neither is a full application redesign or an approved default.

The current React19/TypeScript/Vite application and its custom CSS remain. This foundation applies only to the separate prototype entry. Follow the existing governance and server authorization contracts when considering any later integration. The prototype itself has no API client, backend writes or persistence.

Format reference: [Google Labs DESIGN.md](https://github.com/google-labs-code/design.md/blob/main/README.md), reviewed28 November2026. Its format combines YAML tokens with rationale and ordered sections. This document is manually mapped to CSS; no Google CLI, exporter or validation package was installed or executed. Tool/schema conformance beyond the documented structure is unverified.

## Colors

Use ink for text, accent for an explicit action/current stage, muted for secondary text, border for separation, and warning for unknowns/consequential caveats. White is the on-accent text color. A green-tinted surface never means factual truth, canonical authority or approval. Always pair color with explicit wording. Avoid score heatmaps without a justified quantitative model.

The prototype implements the token map in [prototype.css](frontend/src/prototype/prototype.css). `colors.surface/panel/navigation/ink/muted/accent/accent-soft/border/warning/warning-soft/focus/error` map one-to-one to `--surface/--panel/--navigation/--ink/--muted/--accent/--accent-soft/--border/--warning/--warning-soft/--focus/--error` on `.journey`. Values above are normative for A. No Tailwind or token generator is involved.

Direction B overrides only `.journey-analytical`: surface `#f5f7fa`, navigation `#eaf0f5`, ink `#203246`, muted `#4d6074`, accent `#24496e`, accent-soft `#e1ebf5`, border `#bdcbd8`. Remaining semantic colors retain their meanings. Both alternatives are light; dark mode is not an acceptance criterion or a quality claim. Axe contrast checks cover the rendered states recorded in evidence; a complete future component/state contrast matrix remains necessary before rollout.

## Typography

Body text and numerals use the installed system sans stack, with tabular numerals throughout `.journey`. No remote fonts/downloads. A uses Georgia for headings only; numbers, controls and metadata remain sans. B uses Segoe UI/system sans for headings and14px body. A body is15px, line-height1.55. No essential content is tiny decorative type; metadata is generally12px, compact overline labels are supplementary, not the only statement of a warning/action.

`typography.body.fontSize` maps to `--body-size`; `typography.heading.fontFamily` to `--heading-font`; the responsive heading maps to `--heading-size` (`clamp(1.9rem,2.5vw,2.65rem)` for A). B uses `clamp(1.65rem,2.2vw,2.15rem)`. These are explicit responsive adaptations of the maximum token, not a claimed automatic export. B changes `--body-size` to14px and `--heading-font` to the system sans stack. Never style simulation percentiles as measured confidence.

## Layout

`spacing.xs/sm/md/lg/xl` map directly to `--space-xs/sm/md/lg/xl`. B changes `--space-xl` to28px; same stage structure, less vertical spacing. Desktop grid:228px case/stage navigation, flexible task,286px contextual inspector. At1150px the context becomes a two-column section after the task. At760px all major regions stack; stage controls wrap into two columns. No essential context depends on hover or drag. Avoid fixed-height task panels or clipped caveats. All grid children allow shrinking and text wraps.

One prominent next action per overview. Separate everyday case/evidence/choice work from evaluation/release administration. In the prototype administration is a clearly explained boundary with an explicit link back to the existing app, never an invented settings screen. The prototype's stage state is tab-local; reload and switching visual direction reset it. Stage navigation preserves unsaved local choice wording; role preview change clears unsaved inputs. No localStorage/sessionStorage or unload persistence is added.

## Elevation & Depth

Use one-pixel borders and tinted section backgrounds. No layered card stacks, gradients or decorative shadows. The native modal backdrop separates exact-version inspection from the task; it is a disclosure, not evidence promotion. Keep content and controls visible at320 CSS pixels and actual native200% zoom; do not substitute CSS scaling for browser zoom.

## Shapes

`rounded.panel` maps to `--radius` (8px A,4px B). Rectangular controls and restrained rounded panels provide consistency. Do not encode lifecycle solely through shape. Primary controls have minimum44px height; compact metadata/context controls remain at least36px. All remain above WCAG minimum target size in this preview; future touch testing remains required.

## Motion & Micro-interaction

No decorative animation or loading simulation. Native dialog open/close, focus return and immediate local status messages are the meaningful feedback. Reduced motion disables animations/transitions and smooth scrolling explicitly. No autoplay, animated confidence, forced motion or fabricated processing progress.

## Voice & Content Strategy

Use specific actions: Review evidence, Link selected version, Record prototype choice, Mark risks reviewed in prototype. Avoid implementation-stage labels in the everyday task. State unknown costs, dates and probabilities as unknown. Explain a refusal and its correction next to the form; preserve the mounted draft on local validation failure.

Status vocabulary is semantic: **Unsaved local draft** means entered fields are not recorded; **Local fixture only** means no backend record; **Historical** means the exact saved version differs from current; **Synthetic/unassessed** means factual support is ineligible; **Risk review noted** is not confirmation or approval. **Simulated recommendation** is a fixed example, not independent judgment. Never label this fixture verified, approved, production-authenticated or accurate. Authority eligibility stays separate from a readable metadata record.

## Components

The preview owns small stage/navigation, option-assessment, exact-version dialog, choice form/history and risk-review surfaces. Use native buttons, links, labelled selects/radios/textarea, details and dialog. Role preview is illustrative; it cannot confer backend permissions. The main skip link and stage-change heading focus support keyboard navigation. Dialog Escape closes and returns focus. Do not implement hand-rolled keyboard traps.

See [component evaluation](docs/design/REFERENCE_EVALUATION.md) for the official repository review and migration trade-offs. Retain custom CSS/native elements for this prototype. Do not install Astryx or copy its generated templates/AGENTS instructions. If founder later chooses a library pilot, evaluate one complex control in isolation with pinned dependencies, measured bundles and authorization-preserving integration before any broader rollout.

## Do's and Don'ts

- Keep the current case, role preview, saved/draft state, missing information and next action explicit.
- Keep recommendation, user choice, dissent, assumption and factual evidence distinct.
- Preserve exact version references and historical content; never silently advance a link.
- Use no invented probabilities, scores, approval events, real-world confidence or quantitative illustration in this prototype.
- Preserve the existing application routes/defaults and backend security; scope all new styling to the separate entry.
- Treat automated keyboard/axe/zoom results as engineering evidence; human screen-reader/comprehension and founder design selection remain outstanding.
