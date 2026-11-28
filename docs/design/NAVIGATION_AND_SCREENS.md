# Direction A multi-screen prototype

Direction A was selected by the founder in the 28 November 2026 request. This expands the isolated prototype, not the application's API-backed UI. The original A/B discovery and screenshots remain historical evidence under `docs/testing/evidence/ui-prototype/`.

## Navigation contract

All routes begin `/prototype.html`. Stable fictional fixture identifiers and enumerated stages/versions are the only URL state. Wording, reasons, evidence text, roles and preferences never enter URLs. Hash navigation supports refresh, direct links and browser Back/Forward without server route configuration. An unknown route shows an explicit recovery link rather than another case's content.

| Location        | Hash route                        | Purpose                                                             |
| --------------- | --------------------------------- | ------------------------------------------------------------------- |
| Home            | `#/home` (also empty hash)        | Resume two fictional cases, pending reviews, evidence next action   |
| Decisions       | `#/decisions`                     | Search/status filters, empty state and clear filters                |
| Open decision   | `#/decisions/meridian/overview`   | Actual decision question as main heading; six journey stages        |
| References      | `#/references`                    | Source/excerpt browsing and case filter                             |
| Exact reference | `#/references/meridian/1` or `/3` | Historical v1/source v1 versus current v3/source v2                 |
| Activity        | `#/activity`                      | Filter fixture review/run/evidence events and local choices/reviews |
| Settings        | `#/settings`                      | Working Light, Dark, System appearance only                         |

Replace `meridian` with `harbour` for the second connected fixture. Journey stage suffixes: `overview`, `evidence`, `analysis`, `compare`, `choice`, `roadmap`. Global navigation and decision stages are distinct named navigation landmarks. Logo/Home returns Home; All decisions exits the case. The active global location and stage use `aria-current`. Route changes close disclosures and focus main. The main heading remains the actual case question; the stage is the adjacent labelled overline and current navigation item.

## Connected state and exact references

One in-memory record per fixture owns the exact evidence link, choice draft, append-only local choice history and risk-review flag. Global References and Activity read the same records. Navigation, including Back/Forward, preserves these local records; opening another case never shares its draft/link/choice. Role-preview changes clear unsaved inputs and close protected disclosures. Reload resets every work record, role and filter. Only the non-sensitive appearance enum is persisted under `dis-os-prototype-appearance` in localStorage; storage failure falls back to tab-only appearance with a clear message. No API requests, backend writes, production permission guarantees or durable audit are present.

References preserve captured source versions and synthetic/unassessed/non-authoritative labels. Readability is never factual eligibility. The role preview demonstrates read-only controls, not server access enforcement. Fixture activity explicitly describes illustrative acknowledgements and pending separate approval; no local risk click invents approval. No forecasts or outcomes are invented. Analysis & council is a static simulated example with omissions and repeated-conclusion limits explicit; no provider, execution, time/cost accounting or verification is claimed. Existing evaluation/release administration remains outside this journey.

## Appearance and responsive access

Semantic CSS variables are shared by all screens and dialogs. System is the default, listens for OS changes, and explicit Light/Dark override it. System is itself a saved preference when selected. Colors always accompany status words. Green is not approval or truth. Native controls use the effective color scheme; focus and warning colors remain visible in both themes. Georgia headings/system sans text need no download.

Above 1100px a right contextual panel can be collapsed and reopened. Below that width a labelled native modal exposes the same context; critical synthetic/unknown/approval warnings remain in main. Global navigation becomes a labelled native drawer below 800px, while decision stages remain visible in two columns. Dialog Escape and close return focus to their launch control; following a route closes the drawer and focuses main. Reduced-motion media disables transitions/animation/smooth scrolling. Touch controls have a 44px minimum height. No hand-written focus trap or heavy effects.

See [review guide](PROTOTYPE_REVIEW.md) and [durable verification](../testing/evidence/ui-multiscreen/README.md). Human screen-reader/comprehension and founder manual zoom are distinct, unverified checks. Stop at this multi-screen review; integration/full migration requires a separate request.
