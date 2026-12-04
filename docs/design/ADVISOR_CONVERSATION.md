# Advisor conversation — founder review

4 December 2026. Feature: `feature/intent-led-advisor-mvp`. Review pending.

Open `http://127.0.0.1:<your-isolated-web-port>/?view=conversation`, or **Start with your decision**. The earlier `/?view=advisor` case journey remains available; this new first stage stops at the proposed team. It creates no decision case, council run, comparison, choice or roadmap.

## What works, and what it means

This is a text conversation with explicitly labelled **deterministic, answer-dependent rules**, not a live model or semantic understanding. A vague question prompts clarification. You select impact; missing goal, relevant resource constraints, uncertainty and timing guide subsequent questions. You can leave information unknown and correct the reflected understanding. No alternatives are required or invented.

Anonymous exploration makes no protected-context request and remembers no profile. Unsaved text lives only in the page; refresh discards it. Supply details in the conversation, or explicitly enter workspace access. Authenticated mode uses the existing offline issuer/session/membership controls under **Account and workspace access**; it does not fall back to demo. Demo mode explicitly identifies its fictional role selector as demo access, not sign-in.

If you need to sign in while retaining anonymous exploration, open `/?view=cases` in a separate tab, complete the existing fictional sign-in there, return and use **Reload account status** under the conversation's account controls. A same-tab sign-in redirect discards unsaved exploration, as does refresh. This milestone verifies an already signed-in returning user; it does not claim persistent anonymous-to-account history or a new account recovery flow.

Returning users see authorized prior decisions and saved plan conversations. Suggestions use labelled word matching, not semantic retrieval. No name/email matching or implicit profile access. Inspect a decision, choose individual fields and exact source/excerpt references, review dates/authority/currentness and optionally add a qualification. Confirm currentness before use. Excluding context removes derived values, while separately entered answers remain. A user qualification is not a source edit or factual certification. All included sources are planning references; synthetic or ineligible material never becomes factual support.

Simple reversible clarification may stay one-to-one. Complex impact, requested roles or **More perspectives** proposes a specialist room. Risk, Verifier and Advisor cannot be removed from an expanded team. Fewer perspectives reduces optional coverage. Particular roles and assigned questions are editable; updating recomputes the exact server-validated proposal. Roles have registry domains and no granted tools. The proposal lists reasons, contributions, omissions, unknown inputs and existing whole-run ceilings. Provider estimates and executable schedule are unknown; no work or allocation is spent.

The first saved artifact is an immutable, versioned **advisor plan**, shared under existing workspace/role rules, not a private profile. Save with a reason, then separately approve the exact saved team and scope. Approval is planning-only and has no execution route. Edits invalidate the displayed approval; a saved revision is unapproved. Earlier approvals remain historical. Reopen through saved conversations or its opaque plan URL after workspace access; inspect original v1. Historical references are reauthorized on every read. Reopening does not certify currentness; preview again before a new approval/edit. Scope/session changes and access failure withhold protected text, snapshots, proposals and history. Cancellation stops waiting; it does not undo an accepted save. A lost response requires reopening history before retrying.

## Two fictional walkthroughs

1. Select **Try a simple fictional decision**, **Small and reversible**, enter a goal and confirm the summary. Review the one-to-one suggestion; correct wording if needed. Choose workspace access, **Update team proposal**, save with a reason, then check exact planning approval and give its reason. Nothing executes. Edit the assigned question, update and save: the revision is unapproved. Refresh, enter workspace access again in demo mode, and inspect the saved plan and original v1.
2. Select **Try a complex fictional decision**, **Costs, people or lasting risks**. Supply a goal, protect fictional capacity and leave unavailable numbers unknown. In an authenticated returning workspace, explicitly select a relevant saved decision's goal/constraints, inspect sources, qualify and confirm currentness. Check the reflected understanding. Compare fewer/more perspectives, add an optional role and edit its question. Mandatory safeguards stay. Update, review unknowns/context/limits, save and explicitly approve only this plan.

For a separate demo review, use the existing documented API/web run commands with unused isolated ports and a new disposable SQLite path (or memory mode). Never restart an existing founder service, reuse its store or change modes on its running process. For authenticated review use the existing `LOCAL_AUTHENTICATION.md` fictional issuer workflow and a fresh store/profile. Do not configure providers or credentials. A persistent store retains plans across restart; memory mode resets. There is no automatic migration of founder data.

Example separate PowerShell API terminal, only if18021/15194 are unused (otherwise choose a matching unused pair):

```powershell
Set-Location C:\DIS-OS\backend
$env:DIS_OS_MODE = 'local_demo'
$env:DIS_OS_STORAGE = 'sqlite'
$reviewStore = 'C:\DIS-OS\data\advisor-conversation-' + [guid]::NewGuid().ToString() + '.sqlite3'
$env:DIS_OS_DATA_PATH = $reviewStore
$env:DIS_OS_WEB_ORIGIN = 'http://127.0.0.1:15194'
.\.venv\Scripts\python.exe -m uvicorn dis_os.api:create_app --factory --host 127.0.0.1 --port 18021
```

Separate Node24 PowerShell web terminal:

```powershell
Set-Location C:\DIS-OS\frontend
$env:DIS_OS_API_PORT = '18021'
$env:DIS_OS_WEB_PORT = '15194'
npm run dev
```

Review URL: `http://127.0.0.1:15194/?view=conversation`. Keep the generated database path for reopening this fictional review; never reset an existing store. These are founder-run steps, not services left running by this delivery. They do not configure authenticated mode or providers.

## Voice and acceptance limits

Voice is **not implemented**. Browser capture/recognition feature detection is not proof of private local transcription. No configured, approved transcription service/model or verified local speech path exists here. No microphone request, audio transmission, external speech call or model download is made. Text remains fully available and correctable. A later voice task needs explicit privacy/provider approval, bounded transcription, transcript review and tested start/stop/error behavior.

The owned test Chromium exposes on-device APIs, but its read-only English-US site availability check returned **downloadable**, not ready-to-use. No installation or recognizer start was attempted. Availability can be masked for privacy, so this is not proof of global pack absence. The precise blocker is an approved, established site/language-pack and privacy-tested transcription path; there is no automatic remote fallback. [Primary API explanation](https://github.com/WebAudio/web-speech-api/blob/main/explainers/on-device-speech-recognition.md) and [actual observations](../testing/evidence/advisor-conversation/supplemental-visual-voice.json).

Browser checks cover keyboard, 320px, native 200% zoom, axe and an actual offline authenticated returning user. They do not establish human comprehension or screen-reader acceptance. Fresh-machine, path-with-spaces, human screen-reader and manual environment acceptance remain outstanding. Screenshots and actual results: [conversation evidence](../testing/evidence/advisor-conversation/README.md).

The smallest next milestone is independent/founder acceptance of this first stage, followed by a separately approved bridge from a reviewed plan to an exact executable simulated schedule. It must obtain fresh input/currentness and execution approval. No bridge or team execution is part of this delivery.
