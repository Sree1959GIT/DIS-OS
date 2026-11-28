# ADR0015 Isolated decision journey design review

Status: provisional prototype implementation authorized28 November2026; founder design choice pending.

Preserve baseline4396176d7df0f3a27818be3a1e2f660a4770869b. Add a separate prototype.html React/TypeScript/Vite entry with its own custom CSS and fictional tab-local fixtures. Explicit Rollup multi-entry build includes both existing index.html and prototype.html. Existing root routes/defaults, application CSS/components, backend/API contracts and authorization are unchanged. No API client or persistence is imported into the prototype.

DESIGN.md provides manually mapped semantic CSS tokens using the Google Labs format as a reference. Two bounded alternatives render the same overview. Direction A is provisional for the journey; no founder approval is inferred. Retain native controls/custom CSS instead of installing Astryx or another styling system. Official repository research and uncertainty are documented in docs/design/REFERENCE_EVALUATION.md; private founder research remains ignored and local.

Demonstrate exact historical evidence inspection/linking, qualitative comparison, a separate reasoned user choice divergent from a visibly simulated recommendation, and roadmap risk review with approval explicitly unavailable. Numeric scores/distributions/probabilities are omitted because no quantitative illustration is required; do not manufacture model outputs. Role controls are labelled previews and cannot change backend permissions. The prototype resets on reload; role changes clear unsaved input.

Verification includes zero API requests, keyboard/native dialog focus return, validation/draft behavior, Viewer restrictions,320px, reduced motion, axe and native200% zoom, plus every mandatory existing gate before push. UI screenshots and inventory are durable. Existing Windows native-browser cleanup reliability remains separately UNVERIFIED; a successful test/CI run is not a causal resolution. No assertion, timeout, worker or retry is relaxed. Human comprehension/AT, founder design selection and real-release gates remain outstanding. Stop at prototype review; no broad migration or Sprint5.
