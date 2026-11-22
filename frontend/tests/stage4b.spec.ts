import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { nativeZoomWindow } from './native-zoom';
import {
  date,
  fillCompletePlan,
  fillObservation,
  get,
  headers,
  inspectPlan,
  local,
  openReview,
  post,
  ref,
  seed,
  seedApproved,
  selectAnchor,
} from './stage4b-fixtures';

test('selection to honest draft, retained422, confirmed SMART approval, milestone and not-due outcome', async ({
  page,
}) => {
  const fixture = await seed(page);
  const p = await openReview(page, fixture.c.id);
  await selectAnchor(p, fixture.selection.id);
  const initial = p.getByRole('form', {
    name: 'Draft SMART roadmap',
    exact: true,
  });
  await initial
    .getByLabel('Roadmap title', { exact: true })
    .fill('Honest incomplete draft');
  await initial.getByLabel('Roadmap review date (local)').fill(local(date(5)));
  await initial
    .getByLabel('Roadmap save reason')
    .fill('Capture unknowns without invented details');
  await initial.getByRole('checkbox').check();
  await initial.getByRole('button', { name: 'Save roadmap draft' }).click();
  await expect(p.getByText(/Add at least one SMART milestone/)).toBeVisible();
  await expect(
    p.getByRole('button', { name: 'Confirm exact roadmap and risks' }),
  ).toBeDisabled();
  await p
    .getByRole('button', { name: 'Amend roadmap as a new revision' })
    .click();
  const form = p.getByRole('form', { name: 'Amend roadmap', exact: true });
  await fillCompletePlan(form);
  await form.getByLabel('Roadmap review date (local)').fill(local(date(-1)));
  const before = await form
    .locator('input,textarea,select')
    .evaluateAll((nodes) =>
      nodes.map((node) => ({
        value: (node as HTMLInputElement).value,
        checked: node instanceof HTMLInputElement ? node.checked : null,
      })),
    );
  const same = await form.elementHandle();
  await form.getByRole('button', { name: 'Save amended draft' }).focus();
  await page.keyboard.press('Enter');
  await expect(p.getByRole('alert')).toContainText('Roadmap review');
  await expect(p.getByRole('alert')).toBeFocused();
  await expect(form).toBeVisible();
  expect(await form.evaluate((element, old) => element === old, same)).toBe(
    true,
  );
  expect(
    await form.locator('input,textarea,select').evaluateAll((nodes) =>
      nodes.map((node) => ({
        value: (node as HTMLInputElement).value,
        checked: node instanceof HTMLInputElement ? node.checked : null,
      })),
    ),
  ).toEqual(before);
  await form.getByLabel('Roadmap review date (local)').fill(local(date(5)));
  await form.getByRole('button', { name: 'Save amended draft' }).click();
  const confirmation = p.getByRole('form', {
    name: 'Confirm roadmap risks and chosen option',
  });
  const checks = confirmation.getByRole('checkbox');
  await expect(checks).toHaveCount(2);
  await expect(checks.nth(0)).not.toBeChecked();
  await expect(checks.nth(1)).not.toBeChecked();
  await expect(
    p.getByRole('form', { name: 'Approve confirmed roadmap' }),
  ).toHaveCount(0);
  await checks.nth(0).check();
  await checks.nth(1).check();
  await confirmation
    .getByLabel('Risk confirmation reason')
    .fill('Accept exact revised risks and keep Expand');
  await confirmation
    .getByRole('button', { name: 'Confirm exact roadmap and risks' })
    .click();
  const approval = p.getByRole('form', { name: 'Approve confirmed roadmap' });
  await approval
    .getByLabel('Roadmap approval reason')
    .fill('Separately approve the exact confirmed plan');
  await approval
    .getByRole('button', { name: 'Approve this confirmed roadmap' })
    .click();
  await expect(
    p.getByText('Current roadmap status: approved.', { exact: true }),
  ).toBeVisible();
  // datetime-local uses whole seconds; a fast run can still be within the
  // plan's creation second. Synchronize to a valid server-observed boundary,
  // rather than backdating a check-in by truncating subsecond precision.
  const current = await get(page, fixture.base + '/review');
  const savedPlan = current.history.findLast(
    (record: { kind: string }) => record.kind === 'roadmap',
  );
  expect(savedPlan).toBeTruthy();
  const checkinInstant =
    Math.floor(Date.parse(savedPlan.created_at) / 1000) * 1000 + 1000;
  await expect
    .poll(async () =>
      Date.parse((await get(page, fixture.base + '/review')).checked_at),
    )
    .toBeGreaterThanOrEqual(checkinInstant);
  const checkinTime = new Date(checkinInstant).toISOString();
  const checkin = p.getByRole('form', {
    name: 'Milestone check-in',
    exact: true,
  });
  await checkin.getByLabel('Approved milestone').selectOption('pilot');
  await checkin
    .getByRole('combobox', { name: 'Progress status', exact: true })
    .selectOption('completed');
  await checkin.getByLabel('Explicit check-in decision').selectOption('hold');
  await checkin.getByLabel('Measured acceptance value').fill('1');
  await checkin
    .getByLabel('Check-in event time (local)')
    .fill(local(checkinTime));
  await checkin
    .getByLabel('Check-in data available at (local)')
    .fill(local(checkinTime));
  await checkin
    .getByLabel('Progress note')
    .fill('One fictional checklist-approved report');
  await checkin
    .getByLabel('Warning indicators observed (or explicit none)')
    .fill('No warning asserted');
  await checkin
    .getByLabel('Implementation deviations (or explicit none)', { exact: true })
    .fill('None asserted');
  await checkin
    .getByLabel('Check-in reason')
    .fill('Explicit manual progress recording; hold for user review');
  const acceptedCheckin = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname.startsWith(
        fixture.base + '/roadmaps/',
      ) &&
      new URL(response.url()).pathname.endsWith('/check-ins'),
  );
  await checkin
    .getByRole('button', { name: 'Save milestone check-in' })
    .click();
  const accepted = await acceptedCheckin;
  expect(accepted.status(), await accepted.text()).toBe(201);
  const savedCheckin = await accepted.json();
  expect(
    Date.parse(savedCheckin.record.data.event_time),
  ).toBeGreaterThanOrEqual(Date.parse(savedPlan.created_at));
  await expect(p.getByText(/explicit decision hold/)).toBeVisible();
  await selectAnchor(p, fixture.forecasts[0].id);
  const outcome = p.getByRole('form', { name: 'Append forecast observation' });
  await fillObservation(outcome, {
    state: 'not_yet_due',
    event: date(0),
    available: date(0),
  });
  await outcome
    .getByRole('button', { name: 'Append observation', exact: true })
    .click();
  await expect(
    p.getByText(/State not yet due; value not observed/),
  ).toBeVisible();
  await expect(
    p.getByText(/No supported matched pairs: scoring abstains/),
  ).toBeVisible();
  const view = await get(page, fixture.base + '/review');
  expect(
    view.history.filter((r: { kind: string }) => r.kind === 'roadmap'),
  ).toHaveLength(2);
  await page.screenshot({
    path: test.info().outputPath('4b-complete-journey.png'),
  });
  await writeFile(
    test.info().outputPath('4b-journey-proof.json'),
    JSON.stringify(
      {
        case_id: fixture.c.id,
        selection: ref(fixture.selection),
        recommendation: fixture.comparison.data.recommended_option,
        actual_choice: fixture.selection.option,
        draft_retained_after422: true,
        same_form_instance: true,
        all_fields_equal_after422: true,
        checkin_plan_created_at: savedPlan.created_at,
        checkin_event_time: savedCheckin.record.data.event_time,
        checkin_entry_time: savedCheckin.record.freshness.created_at,
        accepted_checkin: ref(savedCheckin.record),
        whole_second_boundary_observed_on_server: true,
        roadmap_records: 2,
        history: view.history,
        outcomes: view.outcomes,
      },
      null,
      2,
    ),
  );
});

test('frozen binary forecasts resolve through explicit corrections and Viewer history', async ({
  page,
}) => {
  const fixture = await seed(page, { binary: true, two: true });
  const end = fixture.forecasts[0].target_end;
  await post(
    page,
    `/api/__test__/clock/${fixture.c.id}`,
    { instant: new Date(Date.parse(end) + 2 * 86400000).toISOString() },
    200,
  );
  const p = await openReview(page, fixture.c.id);
  await selectAnchor(p, fixture.forecasts[0].id);
  let form = p.getByRole('form', { name: 'Append forecast observation' });
  await fillObservation(form, {
    state: 'observed',
    value: '0',
    event: end,
    available: new Date(Date.parse(end) + 86400000).toISOString(),
  });
  const firstResponse = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname === fixture.base + '/observations' &&
      r.request().method() === 'POST',
  );
  await form
    .getByRole('button', { name: 'Append observation', exact: true })
    .click();
  const first = (await (await firstResponse).json()).record;
  await expect(p.getByText(/Brier=0.640000/)).toBeVisible();
  form = p.getByRole('form', { name: 'Append forecast observation' });
  await fillObservation(form, {
    state: 'observed',
    value: '1',
    event: end,
    available: new Date(Date.parse(end) + 86400000).toISOString(),
  });
  await form
    .getByRole('checkbox', { name: /Explicitly supersede latest observation/ })
    .check();
  await form
    .getByLabel('Observation / correction reason')
    .fill('Correct the explicitly identified latest entry');
  await form
    .getByRole('button', { name: 'Append correction / update', exact: true })
    .click();
  await expect(p.getByText(/Brier=0.040000/)).toBeVisible();
  await selectAnchor(p, fixture.forecasts[1].id);
  form = p.getByRole('form', { name: 'Append forecast observation' });
  await fillObservation(form, {
    state: 'observed',
    value: '0',
    event: fixture.forecasts[1].target_end,
    available: new Date(Date.parse(end) + 86400000).toISOString(),
  });
  await form
    .getByRole('button', { name: 'Append observation', exact: true })
    .click();
  await expect(p.getByText(/Brier=0.065000/)).toBeVisible();
  await expect(p.getByText(/n=2; denominator=2/)).toBeVisible();
  const old = await get(page, fixture.base + `/review/records/${first.id}`);
  expect(old.record).toEqual(first);
  for (const f of fixture.forecasts)
    expect(
      (await get(page, fixture.base + `/commitments/${f.id}`)).record,
    ).toEqual(f);
  const viewer = await openReview(page, fixture.c.id, 'viewer');
  await expect(viewer.getByText(/Read-only viewer session/)).toBeVisible();
  await viewer
    .getByRole('button', {
      name: new RegExp(`Inspect outcome observation · ${first.id}`),
    })
    .click();
  await expect(viewer.getByText(/State observed; value 0/)).toBeVisible();
  await expect(viewer.getByText(/Brier=0.065000/)).toBeVisible();
  await expect(viewer.locator('form')).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const violations = await new AxeBuilder({ page })
    .include('.review-workspace')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  expect(violations.violations).toEqual([]);
  await viewer.getByText(/State observed; value 0/).scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath('4b-viewer-original-correction-320.png'),
  });
  const review = await get(page, fixture.base + '/review');
  await writeFile(
    test.info().outputPath('4b-score-proof.json'),
    JSON.stringify(
      {
        fixture_clock_advanced: true,
        not_real_longitudinal_evidence: true,
        independent_oracle: '(.2^2+.3^2)/2=.065',
        original_observation_preserved: old.record,
        forecasts_unchanged: true,
        review: review.outcomes,
      },
      null,
      2,
    ),
  );
});

test('reconsideration pauses planning and a new browser choice clears old current approval', async ({
  page,
}) => {
  const fixture = await seed(page),
    plan = await seedApproved(page, fixture);
  const p = await openReview(page, fixture.c.id);
  await inspectPlan(p, plan.id);
  await expect(
    p.getByText('Current roadmap status: approved.', { exact: true }),
  ).toBeVisible();
  const reconsider = p.getByRole('form', {
    name: 'Request decision reconsideration',
  });
  await reconsider
    .getByLabel('Reconsideration reason')
    .fill('Pause and reconsider the chosen option');
  await reconsider
    .getByRole('button', { name: 'Pause planning for reconsideration' })
    .click();
  await expect(
    p.getByText('Current roadmap status: reconsideration requested.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(p.getByRole('form', { name: 'Milestone check-in' })).toHaveCount(
    0,
  );
  const commitments = page.getByRole('region', {
    name: 'Decision commitments',
    exact: true,
  });
  await commitments
    .getByText('Compare options and freeze commitments', { exact: true })
    .click();
  await commitments
    .getByRole('button', {
      name: new RegExp(`Inspect comparison · ${fixture.comparison.id}`),
    })
    .click();
  const choice = commitments.getByRole('form', {
    name: 'Record explicit user choice',
  });
  await choice.getByLabel('Your explicit option').selectOption('Stay');
  await choice
    .getByLabel('Why you chose this option')
    .fill('A separate explicit reconsidered selection');
  await choice.getByRole('button', { name: 'Record user selection' }).click();
  await expect(
    p.getByText('Current roadmap status: stale.', { exact: true }),
  ).toBeVisible();
  await expect(p.getByText(/Currently approved: no/)).toBeVisible();
  const selections = (await get(page, fixture.base + '/commitments')).filter(
    (r: { kind: string }) => r.kind === 'selection',
  );
  expect(selections).toHaveLength(2);
  expect(
    (await get(page, fixture.base + `/commitments/${fixture.selection.id}`))
      .record,
  ).toEqual(fixture.selection);
  await selectAnchor(p, selections[1].id);
  await expect(p.getByText(/Explicit chosen option: Stay/)).toBeVisible();
  await expect(
    p.getByRole('form', { name: 'Draft SMART roadmap' }),
  ).toBeVisible();
  await expect(
    p.getByRole('form', { name: 'Approve confirmed roadmap' }),
  ).toHaveCount(0);
  await page.screenshot({
    path: test.info().outputPath('4b-reconsidered-choice.png'),
  });
});

test('ordinary validation drafts clear on denial and obsolete allowed responses cannot restore them', async ({
  page,
}) => {
  const fixture = await seed(page),
    plan = await seedApproved(page, fixture);
  const p = await openReview(page, fixture.c.id);
  await inspectPlan(p, plan.id);
  await p
    .getByRole('button', { name: 'Amend roadmap as a new revision' })
    .click();
  const form = p.getByRole('form', { name: 'Amend roadmap' }),
    marker = 'PRIVATE_UNSAVED_4B_DRAFT';
  await form.getByLabel('Roadmap title', { exact: true }).fill(marker);
  await form.getByLabel('Roadmap review date (local)').fill(local(date(-1)));
  await form
    .getByLabel('Roadmap save reason')
    .fill('Invalid date while testing current access');
  await form.getByRole('checkbox').check();
  const path = fixture.base + '/review';
  await page.evaluate((path) => {
    const original = window.fetch;
    window.fetch = (input, init) =>
      String(input).includes(path)
        ? original(input, { ...init, signal: undefined })
        : original(input, init);
  }, path);
  let arrived!: () => void,
    release!: () => void,
    delivered = false;
  const entered = new Promise<void>((r) => (arrived = r)),
    gate = new Promise<void>((r) => (release = r));
  await page.route(`**${path}*`, async (route) => {
    if (new URL(route.request().url()).searchParams.has('record_id')) {
      const response = await route.fetch();
      arrived();
      await gate;
      await route.fulfill({ response });
      delivered = true;
    } else
      await route.fulfill({
        status: 403,
        json: { detail: 'Current workflow access revoked' },
      });
  });
  await form.getByRole('button', { name: 'Save amended draft' }).click();
  await entered;
  await expect(
    p.getByRole('article', { name: 'Saved Stage 4B record' }),
  ).toBeHidden();
  await p
    .getByRole('button', { name: 'Retry / refresh roadmap and outcomes' })
    .click();
  await expect(p.getByRole('alert')).toContainText('access revoked');
  release();
  await expect.poll(() => delivered).toBe(true);
  await expect(p.getByText(marker, { exact: true })).toHaveCount(0);
  await expect(p.locator('form')).toHaveCount(0);
  await page.unroute(`**${path}*`);
  await p
    .getByRole('button', { name: 'Retry / refresh roadmap and outcomes' })
    .click();
  await expect(p.getByRole('alert')).toHaveCount(0);
  await inspectPlan(p, plan.id);
  await p
    .getByRole('button', { name: 'Amend roadmap as a new revision' })
    .click();
  await expect(
    p
      .getByRole('form', { name: 'Amend roadmap' })
      .getByLabel('Roadmap title', { exact: true }),
  ).toHaveValue(plan.data.title);
  expect(
    await page.evaluate(() =>
      Object.values(localStorage)
        .concat(Object.values(sessionStorage))
        .join(' '),
    ),
  ).not.toContain(marker);
});

test('forecast wording revision preserves exact historical calculation after newer input exists', async ({
  page,
}) => {
  const fixture = await seed(page, { calculation: true }),
    original = fixture.forecasts[0];
  const spec = {
    ...fixture.specification,
    variables: fixture.specification.variables.map((v) => ({
      ...v,
      low: { ...v.low, value: '99' },
      high: { ...v.high, value: '99' },
    })),
  };
  const input = await page.request.put(
    fixture.base + `/quantitative-inputs/${fixture.input.id}`,
    {
      headers,
      data: {
        title: fixture.input.data.title,
        assumption_statement: 'Explicit newer99 toy',
        assumptions_acknowledged: true,
        evidence: [],
        specification: spec,
        expected_version: 1,
        reason: 'New input does not rewrite past forecasts',
      },
    },
  );
  expect(input.status(), await input.text()).toBe(200);
  expect((await input.json()).version).toBe(2);
  const p = await openReview(page, fixture.c.id);
  await selectAnchor(p, original.id);
  await p
    .getByRole('button', { name: 'Revise forecast as a new commitment' })
    .click();
  const form = p.getByRole('form', {
    name: 'Revise forecast as a new commitment',
  });
  await form
    .getByLabel('Revised uncertainty')
    .fill('Reworded uncertainty with the exact saved metric');
  await form
    .getByLabel('Revised target window starts (local)')
    .fill(local(date(2)));
  await form
    .getByLabel('Revised forecast review date (local)')
    .fill(local(date(6)));
  await form
    .getByLabel('Forecast revision reason')
    .fill('New issuance; keep exact historical input and calculation');
  await form.getByRole('checkbox').check();
  await form.getByRole('button', { name: 'Issue forecast revision' }).click();
  await expect(
    p.getByText(new RegExp(`New revision of ${original.id}`)),
  ).toBeVisible();
  const list = await get(page, fixture.base + '/commitments');
  const newest = list
    .filter((r: { kind: string }) => r.kind === 'forecast')
    .at(-1);
  const fresh = (await get(page, fixture.base + `/commitments/${newest.id}`))
    .record;
  expect(fresh.previous_forecast).toEqual(ref(original));
  expect(fresh.data.calculation).toEqual(original.data.calculation);
  expect(fresh.lineage).toEqual(original.lineage);
  expect(fresh.lineage.quantitative_inputs[0].version).toBe(1);
  expect(new Date(fresh.issued_at).getTime()).toBeGreaterThan(
    new Date(original.issued_at).getTime(),
  );
  expect(
    (await get(page, fixture.base + `/commitments/${original.id}`)).record,
  ).toEqual(original);
  await p
    .getByText(
      'Exact historical decision, case, evidence and calculation lineage',
      { exact: true },
    )
    .click();
  await page.screenshot({
    path: test.info().outputPath('4b-exact-forecast-revision.png'),
  });
  await writeFile(
    test.info().outputPath('4b-forecast-revision-proof.json'),
    JSON.stringify(
      {
        current_input_version: 2,
        original_forecast_unchanged: true,
        original: ref(original),
        revision: ref(fresh),
        exact_calculation: fresh.data.calculation,
        exact_lineage: fresh.lineage,
      },
      null,
      2,
    ),
  );
});

test('SMART history supports keyboard,320px,axe and native200% without claiming human acceptance', async ({
  page,
}) => {
  const fixture = await seed(page),
    plan = await seedApproved(page, fixture);
  const p = await openReview(page, fixture.c.id);
  const button = p.getByRole('button', {
    name: new RegExp(`Inspect roadmap · ${plan.id}`),
  });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(
    p.getByRole('heading', { name: 'Roadmap / outcome history', exact: true }),
  ).toBeFocused();
  await p
    .getByText('Milestone pilot · One accepted pilot report', { exact: true })
    .focus();
  await page.keyboard.press('Enter');
  await expect(p.getByText('Fictional Ada', { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const axe = await new AxeBuilder({ page })
    .include('.review-workspace')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  expect(axe.violations).toEqual([]);
  await p
    .getByText('Current roadmap status: approved.', { exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath('4b-roadmap-320.png') });
  const zoom = await nativeZoomWindow(page.url());
  try {
    const q = zoom.page.getByRole('region', {
      name: 'Confirmed roadmaps and outcome review',
      exact: true,
    });
    await q
      .getByText('Plan the chosen option and review outcomes', { exact: true })
      .click();
    const inspect = q.getByRole('button', {
      name: new RegExp(`Inspect roadmap · ${plan.id}`),
    });
    await inspect.focus();
    await zoom.page.keyboard.press('Enter');
    const disclosure = q.getByText(
      'Milestone pilot · One accepted pilot report',
      { exact: true },
    );
    await disclosure.focus();
    await zoom.page.keyboard.press('Enter');
    await expect(q.getByText('Fictional Ada', { exact: true })).toBeVisible();
    const geometry = await zoom.page.evaluate(() => ({
      width: innerWidth,
      dpr: devicePixelRatio,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width);
    const session = await zoom.context.newCDPSession(zoom.page);
    const image = await session.send('Page.captureScreenshot', {
      captureBeyondViewport: false,
      fromSurface: true,
    });
    await writeFile(
      test.info().outputPath('4b-native-200.png'),
      Buffer.from(image.data, 'base64'),
    );
    await writeFile(
      test.info().outputPath('4b-native-200.json'),
      JSON.stringify(
        {
          factor: zoom.factor,
          geometry,
          acceptance:
            'Automated browser/axe/keyboard checks, not human screen-reader or manual acceptance',
        },
        null,
        2,
      ),
    );
  } finally {
    await zoom.context.close();
  }
});
