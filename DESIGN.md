---
version: alpha
name: DIS-OS Direction A Prototype
description: Founder-selected editorial foundation, isolated to prototype.html
colors:
  surface: "#faf9f6"
  panel: "#ffffff"
  navigation: "#f0f1eb"
  ink: "#233b36"
  muted: "#53675f"
  accent: "#244f42"
  on-accent: "#ffffff"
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
    fontSize: 2rem
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: -0.02em
rounded:
  panel: 8px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
motion:
  none:
    duration: 0ms
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.panel}"
    height: 44px
  callout:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
---

## Overview

The founder selected Direction A in the 28 November 2026 multi-screen request. Keep its calm green-neutral editorial character. Use the actual question as the case heading, compact introductory areas and ordinary tabular numerals; no oversized numeric dashboards. Earlier A/B evidence remains historical, not an unresolved selection.

This foundation applies only to the separate React/Vite `prototype.html` entry. The existing app, API contracts, server authorization and defaults remain intact. No new dependency, kit, skill, font download, SDK or installer. The isolated prototype uses connected fictional fixtures, no API requests and no backend writes. Full migration is unapproved.

Format reference: [Google Labs DESIGN.md](https://github.com/google-labs-code/design.md/blob/main/README.md), reviewed in the prior authorized research on 28 November 2026. YAML is manually mapped to CSS; no CLI/exporter or claimed schema certification. See [reference evaluation](docs/design/REFERENCE_EVALUATION.md) for the original component trade-offs. Native/custom components remain selected for this task.

## Approved identity — Connected Perspectives

The founder approved logo **B — Connected Perspectives**: a brass upright and two interlocking green shapes forming a D. This is the logo concept label within the already selected Direction A, not a change to the analytical UI alternative. [Final asset specification](docs/design/brand/README.md) separates flat vector masters from the supplied concept board retained for provenance. The board's earlier sample wording is superseded.

Prototype header uses a compact symbol plus separate live **DIS-OS** Georgia/system-serif wordmark, an accessible Home link named **DIS-OS Home**. Decorative symbol images have empty alt/aria-hidden, avoiding redundant announcements. Home uses **“See the options. Choose with clarity.”** with **“Bring evidence, risks and next steps into one clear decision workspace.”** The actual case question remains every decision page's h1. No oversized hero/splash screen or font download.

Full-colour, single-ink and reversed masters share three closed flat paths with transparent seams/counter. Use forest/brass on light surfaces and ivory reversed on dark, retaining Direction A semantic status colours. Header symbols are36px/32px narrow; Home48px/36px narrow. The optically simplified16–32px favicon follows browser/OS tab appearance and is linked only from prototype.html. App appearance remains Light/Dark/System. Functional app routes/assets/backend/fixtures/algorithms are unchanged. No new runtime dependencies.

## Colors

Semantic variables in [prototype.css](frontend/src/prototype/prototype.css) map colors one-to-one to `--surface`, `--panel`, `--navigation`, `--ink`, `--muted`, `--accent`, `--on-accent`, `--accent-soft`, `--border`, `--warning`, `--warning-soft`, `--focus`, `--error`. Light values are above. Dark overrides live on `.journey[data-theme='dark']`:

| Token        | Dark      |
| ------------ | --------- |
| surface      | `#17201d` |
| panel        | `#202c27` |
| navigation   | `#1b2621` |
| ink          | `#e7eee8` |
| muted        | `#b2c3b7` |
| accent       | `#a8d4b8` |
| on-accent    | `#173122` |
| accent-soft  | `#2b4033` |
| border       | `#52695b` |
| warning      | `#f3d79f` |
| warning-soft | `#3d3424` |
| focus        | `#f5ca80` |
| error        | `#ffb4a7` |

System is the default unless a valid Light/Dark/System preference exists. An OS media listener updates System immediately; explicit themes override it. Native controls/dialogs use the effective color scheme. Persist only the appearance enum; no work/drafts/identity in storage. Storage denial leaves a functional tab-only preference and an explanation. Invalid stored values safely fall back to System.

Accent means action/location, never approval, factual truth or eligibility. Pair all status colors with words. Warnings/errors and focus are distinct in both themes. No chart, score heatmap or fabricated numerical confidence is introduced; comparison tables/definition lists retain readable ink/muted/borders in both themes. Automated axe checks cover recorded screens/states, not every future integration component.

## Typography

System sans body and tabular numerals, Georgia headings only. `--body-size` is 15px and `--heading-size` is `clamp(1.5rem,2vw,2rem)`. The maximum is smaller than the original exploratory hero. Main case heading is the actual question on every stage; current stage is the adjacent overline/navigation. h2 is 1.4rem; compact metadata remains 0.85–0.9rem. No remote fonts or tiny essential warnings.

## Layout

Global navigation is Home, Decisions, References, Activity, Settings. It is distinct from Overview, Evidence, Analysis & council, Compare, Your choice, Roadmap & outcomes within a case. Named landmarks, current-location semantics and a clear return to Decisions preserve orientation. [Route/screen contract](docs/design/NAVIGATION_AND_SCREENS.md) defines stable fictional IDs and exact-version paths; no sensitive wording enters URLs. Hash routes support static hosting, refresh and Back/Forward without a router dependency.

Desktop case grid: 210px stages, flexible main, 260px context; collapsed context releases its column. At 1100px and below, context becomes a native modal disclosure. At 800px and below, global navigation uses a native drawer and visible case stages form two columns. Main content retains all critical synthetic/unknown/approval warnings when context is closed. No horizontal page overflow at 320px; long words wrap, stage numerals stay single-line. Global pages use a readable maximum width. Appearance, warnings and controls share the same variables everywhere.

`spacing.xs/sm/md/lg/xl` map to `--space-xs/sm/md/lg/xl`, radius to `--radius`. Navigation/filter/context state is tab-local. Shared per-case React records preserve drafts and exact links across global/stage navigation; role-preview changes clear unsaved inputs/disclosures. Reload resets all work except appearance.

## Elevation & Depth

One-pixel borders and calm tinted surfaces, no heavy effects. Native modal backdrop separates exact-version inspection/context/navigation from main. Modals scroll within the viewport; no hand-written trap. Use actual native 200% browser zoom rather than CSS scale. No fixed-height clipped task panels.

## Shapes

8px panels; 44px minimum controls/navigation/radio-row heights. Restrained rectangular shapes, explicit status wording. Touch readability is exercised at 320px, while real-device usability remains unverified.

## Motion & Micro-interaction

No decorative animation, autoplay or fabricated processing. Route changes focus main, skip-link focuses main without changing the route. Dialog Escape/Close returns focus; following a route closes the drawer and focuses main. Reduced motion disables transitions/animations/smooth scrolling. Context collapse preserves the warning in main.

## Voice & Content Strategy

Use explicit actions: Link selected version, Record prototype choice, Mark risks reviewed in prototype. Errors retain the mounted draft and focus its correction. Recommendation/dissent are fixed simulated examples, separate from the user's reasoned choice. No computed winner, probabilities, real confidence, forecasts or outcomes are invented. Analysis & council explicitly omits live execution/verification and explains repeated simulated conclusions.

Vocabulary: **Historical** is an exact saved older version; **Current** is not automatic eligibility; **Synthetic/unassessed** is factually ineligible; **Local choice/review** is not backend approval; **Viewer preview** is a UI demonstration, not authentication. Activity fixture acknowledgements and pending approval remain illustrative. No working account/membership/provider/admin configuration is invented. Evaluation/release stays outside the everyday journey.

## Components

Native labelled inputs/selects/radios/textarea, buttons, links, details and dialog, with custom semantic CSS. Shared fixtures connect Home, case work, References and Activity. Exact source versions remain inspectable after linking older excerpts; navigation never silently advances a link. No real authority, persistence or production permission is claimed.

## Do's and Don'ts

- Preserve case/role/current stage, draft versus recorded state and the obvious next action.
- Keep evidence, assumptions, simulated judgment, unknowns, dissent and choice distinct.
- Retain keyboard/focus/contrast and meaningful landmarks in both themes.
- Persist appearance alone and explain restart/reset boundaries.
- Keep private research ignored and existing application behavior isolated.
- Treat browser/axe/zoom evidence separately from human screen-reader/comprehension and founder review.
- Stop at multi-screen review; no full UI migration, infrastructure or Sprint5.

# Functional intent-led advisor amendment —4 December2026

The functional application now adds an unsaved conversation entry and a case-level guided journey. [Intent-led advisor review guide](docs/design/INTENT_LED_ADVISOR.md) records routes, retention, exact context, existing governed forms and limits. It selectively reuses the approved Connected Perspectives vector identity and Direction A character; the separate prototype and its theme/navigation contracts below remain unchanged. No live model, provider branch integration or broad UI migration is included.
