---
name: dis-os-sprint
description: Execute scoped DIS-OS sprint work, including sprint fixes and closure, using project governance, documented tests and HANDOVER. Use when asked to implement or continue a DIS-OS sprint; do not initiate a sprint from planning discussion alone.
---

# DIS-OS sprint

## Establish the authorized boundary

Before coding, read these from the DIS-OS project root:

- `AGENTS.md` and any applicable nested instructions.
- `docs/DIS_OS_REARCHITECTURE.md`.
- `docs/CODEX_SPRINT_PROMPTS.md` (requested sprint only).
- `docs/DIS_OS_CODEX_OPERATING_GUIDE.md`.
- `docs/planning/HANDOVER.md` (if present).
- The requested sprint prompt, supplied in the current conversation or the named project prompt file. Read only the requested sprint section when a file contains several sprints.

Resolve relative project paths from the repository root, not this skill directory. If a required input is missing, look in the named project locations and session context; ask for the missing path or text before dependent coding. Do not invent a sprint prompt. Reconcile the request with current handover status, prerequisites, founder feedback and explicit acceptance gates. Do not treat this skill's invocation as authorization to start a later sprint or as founder acceptance.

State the requested sprint, deliverables, exclusions and required checks. Implement only that scope. Fix defects within it with regression tests. If requirements conflict or a change would cross a sprint boundary, finish independent authorized work and request the needed clarification; do not silently expand the sprint.

## Preserve governance and reference boundaries

- This DIS-OS workspace is the only writable project. Founder-OS and BOLT are read-only references: no branches, edits, deletion, commits, pushes or wholesale copies; never use them as working directories.
- External research requires explicit user consent for the particular research run. Tool availability, a sprint number or a previous unrelated consent is not permission. Use authorized project materials and local fixtures while consent is absent. Reference-repository reads do not authorize broader web research.
- Follow the architecture and applicable evidence/domain policies. Keep tenant authorization server-side and storage interfaces tenant-scoped. Preserve lifecycle, authority, owner, freshness, role access, version and audit contracts; drafts and generated outputs cannot self-promote.
- Do not present unsupported claims, unlabelled assumptions or unlineaged numbers as facts. Do not claim generic decision accuracy or measured improvements without the specific evaluation evidence required by the architecture.
- Honor the requested sprint's exclusions and gates for models, retrieval, graph infrastructure, research, voice, autonomous agents and domain packs. Never enable deferred capabilities merely because a dependency or reference implementation exists.
- Keep secrets out of code, fixtures and logs; provider credentials stay server-side. Public demo identities are not production authentication.

## Verify, hand over and stop

Read `docs/testing/TEST_STRATEGY.md`, the sprint's test requirements and relevant setup/run instructions. Use the current documented checks rather than assuming old counts or commands remain valid. The foundation closure command is `scripts/check.ps1` from the project root; it covers format, lint, types, unit, API-contract, RBAC-negative, browser smoke and build checks. Partial or browser-omitting runs cannot establish full sprint closure; scripts/check.ps1 has no supported skip-gate mode. Run additional sprint-specific gates when documented.

Record actual commands, environment, results and any failing or unrun checks. Fix in-scope failures and rerun affected checks, then the required closure checks. If an external blocker prevents completion, report it accurately; never relabel a skipped check as passed. Do not claim remote CI success or founder acceptance from local results.

Update `docs/planning/HANDOVER.md` with completed work, test evidence, Windows acceptance steps and expected results, open risks/limitations, deferred work and acceptance status. Preserve earlier evidence and distinguish engineering completion from founder acceptance.

Finish with a concise outcome, changed-file summary, tests, open risks and HANDOVER location. Stop at the requested sprint boundary after handover. Do not start the next sprint, schedule follow-on work or perform an unrequested publication, merge or deployment.

This skill is instruction-only. Do not add executable helpers as part of using or maintaining it unless the user separately requests them.
