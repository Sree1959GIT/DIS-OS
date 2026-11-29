# DIS-OS Codex Operating Guide

Local persistence amendment (29 November 2026): ADR0017 authorizes standard-library SQLite for fictional local development. Follow [storage operations](architecture/LOCAL_STORAGE.md), use temporary databases/isolated services, and preserve founder processes. Earlier process-local-only instructions describe the retained memory adapter. The normal launcher selects SQLite; raw composition defaults to memory. Do not migrate or erase a running in-memory session. Persistence does not authorize real data, deployment, production identity or live providers.

Use this guide before the first DIS-OS prompt and before each later sprint. It is deliberately conservative: connect only what the current sprint needs, keep permanent project rules in AGENTS.md, and add a custom skill only after the workflow is proven.

## 1. Before Sprint 0

### Project materials

Place these files in the DIS-OS repository root or its docs/planning folder:

- DIS_OS_REARCHITECTURE.md
- CODEX_SPRINT_PROMPTS.md
- This operating guide

Then start a new Codex chat in the DIS-OS folder.

### Connect only these initially

| Capability                  | Action                                                                        | Reason                                                  |
| --------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------- |
| GitHub                      | Connect the new DIS-OS repository only; grant normal development access there | Source control and CI                                   |
| Founder-OS GitHub           | Read-only reference access only                                               | Architecture reference; Claude’s work remains untouched |
| Web research                | Leave available but require in-prompt consent for every live research run     | Needed later; not in Sprint 0                           |
| All other external services | Do not connect yet                                                            | Avoid unnecessary data access and context/tool overhead |

Do not connect Gmail, Calendar, Slack, Google Drive, Notion, Figma, database services, cloud providers, or automation services before a named sprint needs them.

### Enable or install

1. Keep the built-in OpenAI documentation workflow available.
2. Keep the built-in skill creator available; use it only after Sprint 0 to create a repository-local dis-os-sprint skill.
3. Install the Codex Security plugin only before the first architecture/security review; use it for authorized repository scans.
4. Do not install broad agent, research, or automation plugins merely because they are available.

Skills are intended for repeated workflows and load progressively, so a small focused skill set is more efficient than a large permanent catalog.

### First chat model setting

Select **GPT-6.1 Sol / High**.

Then paste the Sprint 0 prompt from CODEX_SPRINT_PROMPTS.md.

## 2. Required project controls

Sprint 0 must create:

- Root AGENTS.md
- docs/planning/HANDOVER.md
- docs/architecture/ and adr/
- docs/governance/
- docs/testing/
- evals/
- .agents/skills/ only after Sprint 0

AGENTS.md must state:

- DIS-OS is the only writable repository.
- Founder-OS and BOLT are read-only references.
- No secrets in code, tests, fixtures or logs.
- No client-side provider credentials.
- Tests and lint are mandatory before a sprint closes.
- A defect requires a regression test.
- The system may not present unsupported claims, unlabelled assumptions or unlineaged numbers as facts.
- Legal/Career packs, voice and live research remain deferred unless their explicit gate is passed.

## 3. Create the project-local skill after Sprint 0

In a new Codex session, choose **GPT-6.1 Sol / Medium** and use:

    $skill-creator Create a repository-local skill named dis-os-sprint for this project. It must trigger for DIS-OS sprint work, read AGENTS.md, HANDOVER.md, DIS_OS_REARCHITECTURE.md and the requested sprint prompt before coding, enforce the sprint boundary, run documented tests, update HANDOVER, report open risks, and stop at the sprint boundary. It must not modify Founder-OS or BOLT, use external research without explicit user consent, or claim generic decision accuracy. Keep it instruction-only; do not add scripts yet.

Review the generated SKILL.md before accepting it. Keep it in .agents/skills/dis-os-sprint/.

Do not create extra custom skills until repeated work proves a need. After Sprint 2, a second small dis-os-evals skill may be useful for running the fixed evaluation harness and producing a consistent report.

## 4. Sprint-by-sprint model, effort, skills and connectors

| Sprint                             | Main model / effort    | Use only for focused review                                 | Skills to invoke                                      | Connectors permitted                                                                             |
| ---------------------------------- | ---------------------- | ----------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Setup / Sprint 0                   | GPT-6.1 Sol / High     | Astra / High for threat-model review only                   | OpenAI Docs; after completion, dis-os-sprint          | DIS-OS GitHub only                                                                               |
| Sprint 1: cases/evidence           | GPT-6.1 Sol / High     | Astra / High for RBAC/privacy review only                   | dis-os-sprint                                         | DIS-OS GitHub; source-doc connector only if canonical pilot data actually lives there, read-only |
| Sprint 2: quantitative lineage     | GPT-6.1 Sol / High     | Astra / High for mathematical/model-card review only        | dis-os-sprint; dis-os-evals if created                | DIS-OS GitHub only                                                                               |
| Sprint 3: council/verifier         | GPT-6.1 Sol / High     | Astra / High for final verifier/adversarial review          | dis-os-sprint; dis-os-evals                           | DIS-OS GitHub; no live research connection needed                                                |
| Sprint 4: calibration/release gate | GPT-6 Astra / High     | Astra / Max for one defined security/calibration audit only | dis-os-sprint; dis-os-evals; authorized security scan | DIS-OS GitHub; no new business-data connector without approval                                   |
| Sprint 5: voice/research           | GPT-6.1 Sol / High     | Astra / High for consent/privacy and safety review          | dis-os-sprint; dis-os-evals                           | Approved web research only; no unrestricted automation connector                                 |
| Small bug fix/test/fixture         | GPT-6 Luna / High      | Sol / Medium if scope expands                               | dis-os-sprint                                         | Only connectors already required by the defect                                                   |
| Visual review/copy/screenshots     | GPT-6.1 Terra / Medium | Sol / Medium if code changes are required                   | dis-os-sprint                                         | Figma only when an approved design source exists                                                 |

Do not use Ultra for routine sprint execution. Ultra is appropriate only for a clearly separable, one-off review, such as independent security, test-gap and architecture-consistency reviews. Most work should remain single-agent to preserve a coherent project state.

## 5. Exact session start sequence

Before each /goal:

1. Open a new Codex chat in the DIS-OS repository.
2. Select the table’s model and effort.
3. Confirm that the previous sprint’s gate is accepted in HANDOVER.
4. Invoke $dis-os-sprint after the custom skill exists.
5. Paste exactly one sprint prompt from CODEX_SPRINT_PROMPTS.md.
6. Add one concise founder note only if there is new feedback.
7. Let Codex finish the sprint, run checks, update HANDOVER and stop.
8. Paste the final summary, changed-file list, test summary and HANDOVER here for review before starting the next sprint.

## 6. Token-efficiency rules

For the approved Sprint4 amendment, read [ADR0009](../adr/0009-adaptive-review-and-longitudinal-decision-contracts.md) and the revised Sprint4 prompt. The documentation checkpoint does not authorize application work or establish founder acceptance. A later implementation request must specify the authorized substantial stages (4A adaptive comparison/commitments;4B roadmap/outcomes;4C evaluation/release). Stage gates are independently reviewable; completing a stage is not full Sprint4 or default-path acceptance. Missing provider/human/longitudinal evidence stays unverified. Do not replace the original evaluation requirements with fixture success or start Sprint5 automatically.

- One sprint per chat; do not paste the full project history repeatedly.
- Put durable facts in docs and short rules in AGENTS.md.
- Keep skills narrowly described so only relevant instructions load.
- Do not connect external systems until needed by a tested feature.
- Prefer deterministic local fixtures and fake adapters in tests.
- Use Luna only for bounded repetitive work; it is not the default architecture or security reviewer.
- Escalate from Sol only when there is a specific reason: cross-cutting design, quantitative/model risk, security/privacy concern, conflicting requirements or failed review.
- Do not use Max or Ultra as a substitute for clear scope and tests.

## 7. Connector expansion gates

| Connector                          | Earliest point                | Gate                                                                                               |
| ---------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------- |
| Google Drive / SharePoint / Notion | Sprint 1 pilot only           | Named source owner, tenant mapping, read-only access, authority/freshness metadata                 |
| Figma                              | When a reviewed design exists | UI acceptance criteria and least-privilege connection                                              |
| Web research                       | Sprint 5                      | User consent, source allow-list, budget, timestamps, citation capture and draft-only memory status |
| Slack / Gmail / Calendar           | Not in first release          | Separate product decision, privacy review, retention policy and authorization design               |
| N8N / automation                   | Not in first release          | It may never bypass the DIS-OS API, verifier, audit trail or consent model                         |

## 8. Official reference points

Use the model picker beneath the Codex composer to select the model and reasoning effort. Higher effort uses more time and tokens; Ultra is intended for work that can be divided into meaningful parallel parts. GPT-6.1 Sol is the sustained coding default, Astra is for the hardest judgment-heavy work, Terra is for visual/writing work, and Luna is for focused repeatable work.

Skills package repeatable workflows; project-local skills belong in .agents/skills, while external systems should be added through MCP/connectors only when the workflow truly needs them.

Official sources:

- https://learn.chatgpt.com/docs/models
- https://learn.chatgpt.com/docs/customization/overview
- https://learn.chatgpt.com/docs/plugins
