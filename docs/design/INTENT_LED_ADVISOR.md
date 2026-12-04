# Intent-led advisor — founder review

The new primary first stage is the [advisor conversation and planning-only proposal](ADVISOR_CONVERSATION.md) at `/?view=conversation`. The structured intake and downstream journey described below remain available as the earlier implementation. **Start with your decision** now opens the conversation; it does not execute a team.

The new primary first stage is the [advisor conversation and planning-only proposal](ADVISOR_CONVERSATION.md) at `/?view=conversation`. The structured intake and downstream journey described below remain available as the earlier implementation. **Start with your decision** now opens the conversation; it does not execute a team.

The product helps people make consequential decisions by understanding intent, proposing appropriate analysis, comparing options and supporting the user's own decision. Business is the first supported domain. Future career, education, legal and personal workflows need their own evidence and professional-review gates; none is activated here.

## Entry and retention

Open `http://127.0.0.1:<your-web-port>/?view=advisor` in the functional application, or select **Start with your decision** in its navigation. The isolated prototype remains separate. Authenticated-mode sign-in also offers an exploration link.

“What decision are you facing?” accepts the user's words. A small set of questions asks for the outcome, alternatives, constraints, timing, uncertainty and explicit assumptions. Leave unknowns blank. The correctable summary repeats user input without interpretation or inferred professional judgment. **Try the fictional office decision** supplies the authored design-studio fixture; review every field before saving.

Before saving, users choose whether to retain optional context; otherwise only the question/options are sent. Nothing in exploration is sent to an API or persisted in browser storage. Refresh loses this draft. Saving requires existing workspace access (offline authenticated session in authenticated mode; explicit fictional identity in demo mode). If sign-in is needed, use the separate-tab workspace link, return and reload account status to preserve the exploration tab. Signing in by navigating that tab would discard it. Accepted saves may remain after a lost response: inspect Decision cases before retrying.

## One connected case journey

| Step                    | Working behavior and explicit boundary                                                                                                                                                                                                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Understand              | Actual question is the main heading. Goal, options, timing, constraints, assumptions and unknowns are labelled user context. The full workspace corrects them with reason/version checks and provides audit inspection.                                                                                                                                       |
| Evidence & assumptions  | Reuses the functional manual-source/excerpt/claim workflow and exact-version inspection. No URL fetching. Intake assumptions are not automatically converted into factual claims or selected citations. Sources show ownership, references, lifecycle, authority, dates and eligibility.                                                                      |
| Analysis & perspectives | Explains relevant roles, context access and missing inputs. Existing registry/routing characteristics, Standard default, actual schedule, optional applicability and exact snapshots remain visible/correctable. Proposing does not execute. Explicit saved-team/input approval precedes simulated work. Cancel and amended reruns retain existing semantics. |
| Quantitative work       | Existing weighted comparison, trees/EMV, seeded Monte Carlo and Bayesian engines accept explicit inputs and preserve lineage. No probability, cost, distribution or prior is invented from a narrative. Run a separate changed-input scenario to examine sensitivity.                                                                                         |
| Compare & choose        | A deterministic discussion guide organizes user context and questions by option, with evidence, assumptions, calculations, uncertainties and dissent clearly separated. It is not council output or expertise. Existing all-option comparison freezes user judgments and references; explicit selection is separate and may disagree with the recommendation. |
| Roadmap & review        | Requires a saved selection. Existing SMART drafts, owners, resources, dependencies, warnings, review dates, separate risk confirmation/approval, check-ins, forecasts, outcomes/corrections and historical scores remain governed. Nothing executes externally.                                                                                               |

Stage links retain case context, support refresh/deep links/Back/Forward and use only opaque IDs/stage numbers. Changing stages keeps mounted drafts; refreshing, changing role/scope or losing current access clears/withholds protected data. Save forms before leaving the case. The full Decision cases view remains available; evaluation/release administration stays outside the everyday journey.

## Fictional acceptance steps

Use your already configured Node24 environment and this feature checkout. Do not stop existing services or point these commands at the founder store. If either isolated port is in use, choose another matching API/web pair rather than terminating its owner. These commands are for an explicit local_demo review, not authenticated production access.

Separate PowerShell API terminal:

```powershell
Set-Location C:\DIS-OS\backend
$env:DIS_OS_MODE = 'local_demo'
$env:DIS_OS_STORAGE = 'sqlite'
$env:DIS_OS_DATA_PATH = 'C:\DIS-OS\data\intent-advisor-founder-review.sqlite3'
$env:DIS_OS_WEB_ORIGIN = 'http://127.0.0.1:15193'
.\.venv\Scripts\python.exe -m uvicorn dis_os.api:create_app --factory --host 127.0.0.1 --port 18020
```

Separate PowerShell web terminal (Node24):

```powershell
Set-Location C:\DIS-OS\frontend
$env:DIS_OS_API_PORT = '18020'
$env:DIS_OS_WEB_PORT = '15193'
npm run dev
```

Then open `http://127.0.0.1:15193/?view=advisor`. No review services are left running automatically by this milestone. SQLite retains accepted fictional work at that separate path; do not delete/reset it to repeat a review. Memory mode is also supported and accurately warns that work resets on API restart. Authenticated review uses the existing separate offline issuer/schema2 instructions, never this demo file or automatic conversion.

1. Open advisor without signing in. Choose the fictional office example; correct the goal, review the summary and retention choice. Confirm no analysis runs before approval. Save and open the case journey using a permitted identity.
2. Inspect Evidence & assumptions. Optionally add a manual synthetic source/excerpt and explicitly labelled assumption; inspect the exact version/source/dates. Do not assert factual eligibility.
3. Open Analysis & perspectives. Standard is initially selected. Review unknown routing assumptions, allowed context and schedule. For the compact example choose Quick explicitly; propose, inspect exact captured intent, then separately approve the saved team. Observe simulated progress, verification/release status and history. No provider call occurs.
4. In Compare & choose, inspect the option questions. Open the existing comparison form, select the completed snapshot and explicitly enter or load/review labelled fictional assessments. Freeze them. Select an option different from the recorded recommendation with a reason. Verify neither changed the other.
5. Open Roadmap & review, select that exact choice and save an honest incomplete draft or supply all required SMART information. Missing owners/resources/criteria block approval. Confirm exact risks, then approve separately. Record fictional check-ins/outcomes through existing controls only with valid dates/units; inspect historical records on reopening.
6. Refresh, deep-link and use Back/Forward. Check exact question/intent versions and the saved choice. As Viewer inspect permitted history while write/run/choice/review controls are absent. Check keyboard, 320px and native 200% zoom.

## Design and limits

Retains Direction A green-neutral surfaces, system typography and the approved Connected Perspectives SVG/wordmark. Compact task heading, clear next steps, named landmarks, native controls, visible focus and wrapping navigation take priority over a landing-page redesign. The functional advisor uses the existing light functional theme; the prototype's Light/Dark/System preference remains isolated, unchanged.

No live model, research, professional review, credentials, external account provider, production deployment, voice, automatic promotion, model-quality/accuracy claim or other domain pack. Shared simulated roles may repeat default conclusions; additional rounds demonstrate orchestration rather than added judgment. Human comprehension and screen-reader acceptance cannot be inferred from browser/axe results. Actual verification and screenshots are [separately recorded](../testing/evidence/intent-advisor/README.md).
