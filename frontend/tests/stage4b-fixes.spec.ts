import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import {
  completePlan,
  date,
  get,
  inspectPlan,
  local,
  openReview,
  post,
  ref,
  seed,
  selectAnchor,
  workflowBody,
} from './stage4b-fixtures';

test('4B corrections preserve chronology, paused choice and original approval history', async ({
  page,
}) => {
  const x = await seed(page),
    data = completePlan();
  const first = data.milestones![0];
  first.start_at = date(-0.01);
  first.deadline = date(0.01);
  data.milestones = [
    first,
    {
      ...first,
      key: 'shipment',
      dependencies: ['pilot'],
      start_at: date(0.02),
      deadline: date(0.8),
    },
  ];
  const plan = (
    await post(
      page,
      x.base + '/roadmaps',
      await workflowBody(page, x.base, { selection: ref(x.selection), data }),
    )
  ).record;
  const url = x.base + '/roadmaps/' + plan.id + '/actions';
  const co = (
    await post(
      page,
      url,
      await workflowBody(page, x.base, {
        action: 'confirm',
        risk_hash: plan.risk_hash,
        acknowledged_risks: true,
        confirmed_option: x.selection.option,
      }),
    )
  ).record;
  const approval = (
    await post(
      page,
      url,
      await workflowBody(page, x.base, {
        action: 'approve',
        risk_hash: plan.risk_hash,
        confirmation: ref(co),
      }),
    )
  ).record;
  const instant = date(0.1);
  await post(page, '/api/__test__/clock/' + x.c.id, { instant }, 200);
  const p = await openReview(page, x.c.id);
  await inspectPlan(p, plan.id);
  async function fill(key: string, when: string) {
    const f = p.getByRole('form', { name: 'Milestone check-in', exact: true });
    await f.getByLabel('Approved milestone').selectOption(key);
    await f.getByLabel('Progress status').selectOption('completed');
    await f.getByLabel('Explicit check-in decision').selectOption('proceed');
    await f.getByLabel('Measured acceptance value').fill('1');
    await f.getByLabel('Check-in event time (local)').fill(local(when));
    await f
      .getByLabel('Check-in data available at (local)')
      .fill(local(instant));
    await f.getByLabel('Progress note').fill('Fictional completion');
    await f
      .getByLabel('Warning indicators observed (or explicit none)')
      .fill('Late pilot');
    await f
      .getByLabel('Implementation deviations (or explicit none)', {
        exact: true,
      })
      .fill('None');
    await f.getByLabel('Check-in reason').fill('Explicit manual progress');
    return f;
  }
  let f = await fill('pilot', date(0.08));
  await f.getByRole('button').press('Enter');
  await expect(p.getByText(/Milestone pilot: completed/)).toBeVisible();
  f = await fill('shipment', date(0.05));
  await f.getByRole('button').press('Enter');
  await expect(p.getByRole('alert')).toContainText(
    'Completion cannot precede prerequisite',
  );
  await expect(f.getByLabel('Progress note')).toHaveValue(
    'Fictional completion',
  );
  await p.getByRole('alert').scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath('4b-chronology-rejected.png'),
  });
  await f.getByLabel('Check-in event time (local)').fill(local(date(0.09)));
  await f.getByRole('button').press('Enter');
  await expect(p.getByText(/Milestone shipment: completed/)).toBeVisible();
  const reconsider = p.getByRole('form', {
    name: 'Request decision reconsideration',
  });
  await reconsider
    .getByLabel('Reconsideration reason')
    .fill('Pause fictional plan');
  await reconsider.getByRole('button').click();
  await selectAnchor(p, x.selection.id);
  await expect(
    p.getByRole('form', { name: 'Draft SMART roadmap' }),
  ).toHaveCount(0);
  await expect(p.getByText(/Planning paused/)).toBeVisible();
  await p
    .getByRole('button', { name: 'Inspect existing roadmap', exact: true })
    .press('Enter');
  await expect(
    p.getByText('Current roadmap status: reconsideration requested.', {
      exact: true,
    }),
  ).toBeVisible();
  await p
    .getByRole('button', {
      name: new RegExp('Inspect roadmap action · ' + approval.id),
    })
    .click();
  await expect(
    p.getByText(/Historical status for this immutable revision: approved/),
  ).toBeVisible();
  await expect(p.getByText(/Currently approved: no/)).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await p
    .getByText(/Historical status for this immutable revision/)
    .scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath('4b-history-paused-320.png'),
  });
  const fcast = x.forecasts[0],
    early = instant;
  await post(
    page,
    x.base + '/observations',
    await workflowBody(page, x.base, {
      data: {
        forecast: ref(fcast),
        state: 'not_yet_due',
        metric: fcast.data.metric,
        population: fcast.data.population,
        context: fcast.data.context,
        target_start: fcast.data.target_start,
        target_end: fcast.target_end,
        event_time: early,
        available_at: instant,
        value: null,
        source_reference: 'synthetic:fixture',
        explanation: 'Window open',
        external_changes: 'None',
        implementation_deviations: 'None',
        acknowledged_illustrative: true,
      },
    }),
  );
  await post(
    page,
    '/api/__test__/clock/' + x.c.id,
    {
      instant: new Date(Date.parse(fcast.target_end) + 86400000).toISOString(),
    },
    200,
  );
  await p
    .getByRole('button', { name: 'Retry / refresh roadmap and outcomes' })
    .click();
  const title = p.getByRole('heading', {
    name: /Accepted pilot reports · overdue missing/,
  });
  await expect(title).toBeVisible();
  await title.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath('4b-overdue-heading.png'),
  });
  const review = await get(page, x.base + '/review');
  expect(review.outcomes.scored).toBe(0);
  const original = (await get(page, x.base + '/review/records/' + approval.id))
    .record;
  expect(original).toEqual(approval);
  await writeFile(
    test.info().outputPath('4b-fix-proof.json'),
    JSON.stringify(
      {
        case: x.c.id,
        plan: ref(plan),
        approval: ref(approval),
        immutable_approval: true,
        chronology_422_retained: true,
        paused_form_absent: true,
        overdue: review.outcomes.rows[0].state,
      },
      null,
      2,
    ),
  );
  await page.getByLabel('Demo session').selectOption('viewer');
  await expect(p.locator('form')).toHaveCount(0);
});
