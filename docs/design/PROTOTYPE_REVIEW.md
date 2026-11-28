# Decision journey prototype review guide

This is one isolated fictional workflow with two visual alternatives. It does not replace an existing route, default, API client or authorization system. All state lives in React memory in this tab and resets on reload/direction change. No backend requests or browser storage are used by the prototype.

## Open locally on Windows

From a PowerShell terminal with the documented Node24 environment, run:

```powershell
Set-Location C:\DIS-OS\frontend
$env:DIS_OS_WEB_PORT = '25173'
npm run dev
```

Use25173 only if free. Vite refuses port reuse. No API is needed for the prototype. This command does not restart an existing founder web/API process; if25173 is occupied, choose another free loopback port and update the URL. Normal existing application launch/defaults remain unchanged.

- A: <http://127.0.0.1:25173/prototype.html?direction=editorial>
- B: <http://127.0.0.1:25173/prototype.html?direction=analytical>

Final rendered alternatives: [A editorial overview](../testing/evidence/ui-prototype/screens/prototype-editorial-desktop.png) and [B analytical overview](../testing/evidence/ui-prototype/screens/prototype-analytical-desktop.png). The screenshots show the main focus outline after keyboard skip-link use. [320px A](../testing/evidence/ui-prototype/screens/prototype-editorial-320.png), [320px B](../testing/evidence/ui-prototype/screens/prototype-analytical-320.png) and [native200% evidence inspection](../testing/evidence/ui-prototype/screens/prototype-native-200.png) supplement the desktop pair.

The build also produces prototype.html alongside index.html; it is a separate module/CSS entry. The normal root entry does not import the prototype. No new dependency, font download, installer, skill or plugin is needed.

## Review the same task in both alternatives

1. Inspect current case/role, next action, unknown capacity/costs and contextual assumption. Both alternatives await your selection. A uses calmer serif headings/roomier green-neutral structure; B uses tighter sans hierarchy/slate-blue structure. Both remain light and restrained. A is provisional for the journey because caveats/trade-offs need space, not because founder approval is assumed.
2. Open Evidence. Inspect historical excerptv1 and its captured sourcev1; compare current excerptv3/sourcev2. Selectv1 explicitly and link it. Inspect the saved linked version; it remains historical and illustrative. Escape closes the native dialog and returns focus.
3. Compare both options. Notice qualitative judgment, unknown mitigation costs/probabilities, fixed simulated recommendation and dissent. No score, distribution or real confidence is supplied. Choose Your choice, select Expand the workshop despite the recommendation, and try a blank reason. Expect retained selection and a clear focused error. Enter a reason, move between stages, return and record the choice locally.
4. Review roadmap risks. The actual local choice and version are displayed. Note additional commitment, unknown owner acceptance/deadline/budget and hold criteria. Marking risks reviewed records local activity only. Separate confirmation/approval is unavailable here and remains necessary in the existing application. No action is executed.
5. Switch Viewer preview. Local permitted history remains readable; add/choose/review controls are absent. Switching roles clears unsaved fields and closes inspection. This is a UI demonstration, not backend authorization. Reload: links, choice and review state reset. Re-run with the other visual direction.
6. Use Tab/Enter/Space/Escape,320px width, reduced motion and native200% zoom. Check whether the current task and caveats stay understandable. Automated checks cannot establish your comprehension or human screen-reader acceptance.

## Founder decisions before broader rollout

- Choose A, B or specific adjustments after comparing the same overview/task. Neither is approved yet.
- Decide whether stage-based navigation and contextual inspection should replace or complement the current case page.
- Confirm everyday wording, placement of caveats/history and separation of administration with representative business users.
- Decide whether to retain custom/native components or authorize a separately bounded Astryx control pilot after the trade-off review. No library migration is included here.
- Separately authorize any integration with real case/API state. It must preserve server authorization, exact historical references, approval/version/idempotency and current-eligibility rules. No visual prototype can waive those requirements.

See [discovery](DISCOVERY.md), [foundation](../../DESIGN.md), [reference evaluation](REFERENCE_EVALUATION.md) and the durable UI-prototype evidence under docs/testing/evidence/ui-prototype/. Stop at this review gate. No full-app migration, infrastructure, providers, voice/research/graph/persistence/identity or Sprint5 is authorized.
