# Before/after browser coverage mapping

Recorded before test edits, baseline cfdbc4303aab4521921d996daf0ef2f77027b7ad, clean tree. Actual prior phase endpoints: council team31.6s at Viewer/history before native zoom; cancellation31.7s at final amended completion; evidence30s at final Viewer current-link inspection after audit. These are whole-test deadlines, not proven slow single actions.

| Original scenario                                                     | New boundary                                                                                                                                                 | Dependencies retained                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Council team/history/Viewer/axe/zoom                                  | Browser core team edit→approval→completed history; separate Viewer history/320px/axe/native zoom                                                             | Core reloads and keyboard-inspects its own completed run. Viewer uses a new real completed API run, pins its exact run ID, then browser history and read-only checks.                                                                                                                                                                   |
| Injection→cancel→amend                                                | Browser verifier rejection; browser cancellation→explicitly approved amended rerun                                                                           | Cancellation uses a real blocked predecessor as API prerequisite, inspects it, then browser proposes/cancels/amends; original3-record and previous-run linkage retained. No instant-success fixture.                                                                                                                                    |
| Manual setup→wording→v1 inspection/denial→v4 replacement→audit→Viewer | Browser manual source/lifecycle/excerpt setup; browser wording/replacement→audit→Viewer exact-v4; separate Viewer historical-v1/keyboard/denial/recovery/axe | Edit test seeds unrelated source setup through real APIs, retains its own v1→v4 explicit replacement, audit and exact current inspection. Historical Viewer test seeds saved v1 with current excerptv4/sourcev5 and inspects original content/current provenance through browser. Existing standalone native history remains unchanged. |

Default30s test, existing assertion deadlines,120-key traversal bound,2 workers,0 retries retained. No production behavior/dependency change. Per-phase wall-clock durations will be attached by each test even on failure; setup is timed separately. All source records are fictional and scope-specific. No suites skipped.

## Exact assertion mapping

Pre-edit AST capture contained67 assertion expression statements and3 enclosing test-call containers (the raw capture retains those containers for transparency). All67 assertions match after editing with whitespace normalized; none were removed or weakened. Shared helper assertions remain and real API prerequisite checks add coverage. The entries below map each exact original assertion to its new containing test and source line. Original loop assertions still iterate the same lifecycle targets. Native geometry/screenshot output moves with its corresponding inspection phase.

### council-2 — original line102

After: `frontend/tests/council.spec.ts:168`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(
  run.getByText("Run status: completed", { exact: true }),
).toBeVisible();
```

### council-3 — original line105

After: `frontend/tests/council.spec.ts:171`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(
  p.getByRole("button", { name: /Inspect completed run/ }),
).toBeVisible();
```

### council-4 — original line108

After: `frontend/tests/council.spec.ts:174`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(
  p.getByRole("button", { name: "Save team changes", exact: true }),
).toHaveCount(0);
```

### council-5 — original line111

After: `frontend/tests/council.spec.ts:177`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(
  p.getByRole("button", {
    name: "Approve and run simulated council",
    exact: true,
  }),
).toHaveCount(0);
```

### council-6 — original line117

After: `frontend/tests/council.spec.ts:183`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(
  run.getByRole("heading", {
    name: "Execution verification: passed at execution time",
  }),
).toBeVisible();
```

### council-7 — original line122

After: `frontend/tests/council.spec.ts:188`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(
  run
    .getByText(
      "No supported factual claims. Synthetic material cannot establish facts.",
      { exact: true },
    )
    .last(),
).toBeVisible();
```

### council-8 — original line131

After: `frontend/tests/council.spec.ts:197`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(
  run.getByText(/Risk assessment begins before peer conclusions/),
).toBeVisible();
```

### council-9 — original line135

After: `frontend/tests/council.spec.ts:238`, **Viewer exact council history, narrow axe and native zoom accessibility**.

```ts
expect(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
).toBe(true);
```

### council-10 — original line145

After: `frontend/tests/council.spec.ts:248`, **Viewer exact council history, narrow axe and native zoom accessibility**.

```ts
expect(axe.violations).toEqual([]);
```

### council-11 — original line151

After: `frontend/tests/council.spec.ts:205`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(inspect).toBeFocused();
```

### council-12 — original line153

After: `frontend/tests/council.spec.ts:207`, **core team editing, explicit approval, completion and exact completed history**.

```ts
await expect(
  p.getByText("Run status: completed", { exact: true }),
).toBeVisible();
```

### council-13 — original line159

After: `frontend/tests/council.spec.ts:227`, **Viewer exact council history, narrow axe and native zoom accessibility**.

```ts
await expect(
  p.getByRole("button", { name: "Propose team", exact: true }),
).toHaveCount(0);
```

### council-14 — original line162

After: `frontend/tests/council.spec.ts:230`, **Viewer exact council history, narrow axe and native zoom accessibility**.

```ts
await expect(
  p.getByRole("button", { name: "Save team changes", exact: true }),
).toHaveCount(0);
```

### council-15 — original line165

After: `frontend/tests/council.spec.ts:233`, **Viewer exact council history, narrow axe and native zoom accessibility**.

```ts
await expect(
  p.getByText("Run status: completed", { exact: true }),
).toBeVisible();
```

### council-16 — original line175

After: `frontend/tests/council.spec.ts:257`, **Viewer exact council history, narrow axe and native zoom accessibility**.

```ts
expect(
  await zoom.page.evaluate(
    () => document.documentElement.scrollWidth <= innerWidth,
  ),
).toBe(true);
```

### council-17 — original line182

After: `frontend/tests/council.spec.ts:264`, **Viewer exact council history, narrow axe and native zoom accessibility**.

```ts
await expect(
  q.getByText(/Risk assessment begins before peer conclusions/),
).toBeVisible();
```

### council-19 — original line223

After: `frontend/tests/council.spec.ts:306`, **verifier rejects injected specialist output and withholds Advisor**.

```ts
await expect(
  run.getByText("Run status: blocked", { exact: true }),
).toBeVisible();
```

### council-20 — original line226

After: `frontend/tests/council.spec.ts:309`, **verifier rejects injected specialist output and withholds Advisor**.

```ts
await expect(run.getByText(/invalid_contract/)).toBeVisible();
```

### council-21 — original line227

After: `frontend/tests/council.spec.ts:310`, **verifier rejects injected specialist output and withholds Advisor**.

```ts
await expect(
  run.getByText(
    "Advisor output unavailable until all mandatory verification boundaries pass.",
    { exact: true },
  ),
).toBeVisible();
```

### council-22 — original line248

After: `frontend/tests/council.spec.ts:349`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
expect(beforeProgress).not.toBeNull();
```

### council-23 — original line270

After: `frontend/tests/council.spec.ts:371`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
expect(duringCheck).not.toBeNull();
```

### council-24 — original line271

After: `frontend/tests/council.spec.ts:372`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
expect(Math.abs(duringCheck!.y - beforeProgress!.y)).toBeLessThanOrEqual(1);
```

### council-25 — original line272

After: `frontend/tests/council.spec.ts:373`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
await expect(p.getByRole("heading", { name: /Team v/ })).not.toBeVisible();
```

### council-26 — original line295

After: `frontend/tests/council.spec.ts:396`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
expect(afterProgress).not.toBeNull();
```

### council-27 — original line296

After: `frontend/tests/council.spec.ts:397`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
expect(Math.abs(afterProgress!.y - beforeProgress!.y)).toBeLessThanOrEqual(1);
```

### council-28 — original line299

After: `frontend/tests/council.spec.ts:400`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
await expect(
  run.getByText("Run status: cancelled", { exact: true }),
).toBeVisible();
```

### council-29 — original line323

After: `frontend/tests/council.spec.ts:425`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
await expect(
  run.getByText("Run status: completed", { exact: true }),
).toBeVisible();
```

### council-30 — original line326

After: `frontend/tests/council.spec.ts:428`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
await expect(p.getByRole("button", { name: /Inspect .* run/ })).toHaveCount(3);
```

### council-31 — original line329

After: `frontend/tests/council.spec.ts:431`, **pointer cancellation remains stable and explicitly approved amendment links to its predecessor**.

```ts
await expect(run.getByText(/previous run [0-9a-f-]{36}/)).toBeVisible();
```

### evidence-2 — original line296

After: `frontend/tests/evidence-history.spec.ts:307`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(
  page.getByRole("heading", { name: title, exact: true }),
).toBeVisible();
```

### evidence-3 — original line315

After: `frontend/tests/evidence-history.spec.ts:326`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(sourceForm.getByRole("status")).toHaveText(
  "Saved. The current version is shown below.",
);
```

### evidence-4 — original line331

After: `frontend/tests/evidence-history.spec.ts:342`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(source.getByText(new RegExp(`source · ${target}`))).toBeVisible();
```

### evidence-5 — original line335

After: `frontend/tests/evidence-history.spec.ts:346`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(
  source.getByText("Expiry: not yet due.", { exact: true }),
).toBeVisible();
```

### evidence-6 — original line338

After: `frontend/tests/evidence-history.spec.ts:349`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(
  source.getByText(
    "Retirement is available; enter a review reason to retire this record",
  ),
).toBeVisible();
```

### evidence-7 — original line343

After: `frontend/tests/evidence-history.spec.ts:354`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(source.getByText("Expiry date has not been reached")).toHaveCount(
  0,
);
```

### evidence-8 — original line391

After: `frontend/tests/evidence-history.spec.ts:402`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(
  excerpt.getByText("excerpt · draft · v2", { exact: true }),
).toBeVisible();
```

### evidence-9 — original line402

After: `frontend/tests/evidence-history.spec.ts:413`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(
  excerpt.getByText(new RegExp(`excerpt · ${target}`)),
).toBeVisible();
```

### evidence-10 — original line406

After: `frontend/tests/evidence-history.spec.ts:417`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(
  excerpt.getByText("excerpt · validated · v4", { exact: true }),
).toBeVisible();
```

### evidence-11 — original line418

After: `frontend/tests/evidence-history.spec.ts:429`, **manual synthetic source review, excerpt revisions and captured-source retirement**.

```ts
await expect(
  source.getByText("source · retired · v5", { exact: true }),
).toBeVisible();
```

### evidence-12 — original line433

After: `frontend/tests/evidence-history.spec.ts:167`, **shared helper**.

```ts
await expect(picker.locator("option:checked")).toHaveText(
  "Retained studio passage · v1 · historical saved link",
);
```

### evidence-13 — original line444

After: `frontend/tests/evidence-history.spec.ts:469`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
expect((await wordingRequest).postDataJSON().evidence_change).toBeNull();
```

### evidence-14 — original line445

After: `frontend/tests/evidence-history.spec.ts:470`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(
  claim.getByText("Retained studio passage · linked version 1", {
    exact: true,
  }),
).toBeVisible();
```

### evidence-15 — original line452

After: `frontend/tests/evidence-history.spec.ts:477`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(
  claim.getByText("Retained studio passage · linked version 1", {
    exact: true,
  }),
).toBeVisible();
```

### evidence-16 — original line470

After: `frontend/tests/evidence-history.spec.ts:121`, **shared helper**.

```ts
await expect(history).toBeFocused();
```

### evidence-17 — original line471

After: `frontend/tests/evidence-history.spec.ts:576`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
await expect(
  history.getByRole("heading", {
    name: "Historical excerpt · linked v1",
    exact: true,
  }),
).toBeVisible();
```

### evidence-18 — original line477

After: `frontend/tests/evidence-history.spec.ts:122`, **shared helper**.

```ts
await expect(history).toContainText(
  "Original fictional excerpt captured at v1.",
);
```

### evidence-19 — original line480

After: `frontend/tests/evidence-history.spec.ts:585`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
await expect(history).not.toContainText(
  "Revised fictional excerpt visible only in later versions.",
);
```

### evidence-20 — original line483

After: `frontend/tests/evidence-history.spec.ts:588`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
await expect(history).toContainText("synthetic:acceptance/retained-source");
```

### evidence-21 — original line484

After: `frontend/tests/evidence-history.spec.ts:125`, **shared helper**.

```ts
await expect(history).toContainText("Historical; current source version 5");
```

### evidence-22 — original line485

After: `frontend/tests/evidence-history.spec.ts:590`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
await expect(
  history.getByRole("button", { name: "Apply lifecycle action" }),
).toHaveCount(0);
```

### evidence-23 — original line488

After: `frontend/tests/evidence-history.spec.ts:593`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
expect(
  (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
  ).violations,
).toEqual([]);
```

### evidence-24 — original line503

After: `frontend/tests/evidence-history.spec.ts:160`, **shared helper**.

```ts
await expect(inspect).toBeFocused();
```

### evidence-25 — original line513

After: `frontend/tests/evidence-history.spec.ts:618`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
await expect(history.getByRole("alert")).toContainText(
  "Linked evidence not found",
);
```

### evidence-26 — original line516

After: `frontend/tests/evidence-history.spec.ts:621`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
await expect(history).not.toContainText("Original fictional excerpt");
```

### evidence-27 — original line517

After: `frontend/tests/evidence-history.spec.ts:622`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
await expect(history).not.toContainText("synthetic:acceptance");
```

### evidence-28 — original line522

After: `frontend/tests/evidence-history.spec.ts:582`, **Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry**.

```ts
await expect(history).toContainText(
  "Original fictional excerpt captured at v1.",
);
```

### evidence-29 — original line530

After: `frontend/tests/evidence-history.spec.ts:458`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(picker.locator("option:checked")).toHaveText(
  "Retained studio passage · v1 · historical saved link",
);
```

### evidence-30 — original line538

After: `frontend/tests/evidence-history.spec.ts:492`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(
  claim.getByText("Retained studio passage · linked version 4", {
    exact: true,
  }),
).toBeVisible();
```

### evidence-31 — original line545

After: `frontend/tests/evidence-history.spec.ts:499`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(
  claim.getByText("Retained studio passage · linked version 4", {
    exact: true,
  }),
).toBeVisible();
```

### evidence-32 — original line554

After: `frontend/tests/evidence-history.spec.ts:508`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(event).toContainText("claim updated");
```

### evidence-33 — original line555

After: `frontend/tests/evidence-history.spec.ts:509`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(event).toContainText("Evidence links changed from");
```

### evidence-34 — original line556

After: `frontend/tests/evidence-history.spec.ts:510`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(event).toContainText(" v1 to ");
```

### evidence-35 — original line557

After: `frontend/tests/evidence-history.spec.ts:511`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(event).toContainText(" v4.");
```

### evidence-36 — original line562

After: `frontend/tests/evidence-history.spec.ts:517`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(
  claim.getByText("Revise claim or assumption", { exact: true }),
).toHaveCount(0);
```

### evidence-37 — original line575

After: `frontend/tests/evidence-history.spec.ts:530`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(current).toContainText(
  "Revised fictional excerpt visible only in later versions.",
);
```

### evidence-38 — original line578

After: `frontend/tests/evidence-history.spec.ts:533`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
await expect(current).toContainText("synthetic / synthetic_demo");
```

### evidence-39 — original line580

After: `frontend/tests/evidence-history.spec.ts:535`, **browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection**.

```ts
expect(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
).toBe(true);
```
