# ADR0016: connected Direction A prototype, isolated routes and appearance

- Date: 28 November 2026
- Status: accepted for this isolated prototype by founder request; full migration remains unapproved
- Scope: separate prototype.html entry only

## Decision

Supersede ADR0015's provisional A/B selection for current prototype work: the founder selected Direction A. Keep its green-neutral editorial character, reduce heading scale and use the actual decision question as the case heading. Retain React/native controls/custom semantic CSS and the existing locked dependencies. No new kit, library, fonts, skills or installer.

Use explicit hash routes for global screens, stable fixture cases, journey stages and exact excerpt versions. Browser history and static Vite hosting need no router package or API route changes. Unknown paths fail visibly. Keep one tab-local case record per fixture shared by all screens; only the Light/Dark/System enum persists. System listens to OS changes. Context and mobile navigation use native dialog focus/escape semantics; critical warnings remain in main.

## Consequences

The prototype can demonstrate a coherent journey and inspect exact fictional versions without backend writes. Reload resets all work; it is not persistence or an authorization implementation. Static simulated council output is not live capability, extra judgment, or factual verification. No evaluation/release controls move into the everyday journey. Integration will require a separately approved preservation of the real server's scoping, immutable history, idempotency and current-eligibility boundaries.

Historical A/B evidence and unresolved Windows council timing/context-closure failures remain separate from this work. Automated keyboard/axe/native-zoom coverage cannot establish human screen-reader/comprehension acceptance. No production behavior or retained test deadline/retry is changed to accommodate the prototype.
