import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { nativeZoomWindow } from './native-zoom';

const headers = { Authorization: 'Bearer demo-analyst' };
const date = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString();
const local = (days: number) =>
  new Date(
    Date.now() + days * 86400000 - new Date().getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 16);
const region = (page: Page) =>
  page.getByRole('region', { name: 'Decision commitments', exact: true });
async function create(page: Page) {
  const response = await page.request.post('/api/cases', {
    headers,
    data: {
      title: `Stage 4A fictional ${test.info().project.name}`,
      question: 'Which fictional workshop option should be chosen?',
      options: ['Stay', 'Expand'],
      constraints: ['Synthetic demonstration only'],
    },
  });
  expect(response.status()).toBe(201);
  return response.json();
}
async function open(page: Page, id: string) {
  await page.goto(`/?view=cases&case=${id}`);
  await region(page)
    .getByText('Compare options and freeze commitments', { exact: true })
    .click();
  await expect(
    region(page).getByRole('button', {
      name: 'Retry / refresh commitment history',
    }),
  ).toBeVisible();
  return region(page);
}
async function apiRun(
  page: Page,
  id: string,
  evidence: object[] = [],
  calculations: object[] = [],
) {
  const base = `/api/cases/${id}/council`;
  const p = await page.request.post(`${base}/teams`, {
    headers,
    data: {
      expected_case_version: 1,
      evidence,
      calculations,
      reason: 'Explicit fictional context',
      adaptive: {
        depth: 'quick',
        rounds: 1,
        preparation_units: 4096,
        risk_units: 4096,
        verification_units: 4096,
      },
    },
  });
  expect(p.status()).toBe(201);
  const plan = await p.json();
  const start = await page.request.post(`${base}/teams/${plan.id}/runs`, {
    headers,
    data: {
      expected_team_version: 1,
      approved: true,
      idempotency_key: crypto.randomUUID(),
      reason: 'Approve the exact fictional plan',
    },
  });
  expect(start.status()).toBe(202);
  const idRun = (await start.json()).run.id;
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(`${base}/runs/${idRun}`, { headers })
          ).json()
        ).run.status,
    )
    .toBe('completed');
  return idRun as string;
}
async function compare(
  page: Page,
  run: string,
  numeric?: { id: string; index: number },
) {
  const p = region(page),
    form = p.getByRole('form', { name: 'Freeze option comparison' });
  await form
    .getByLabel('Execution-verified council snapshot')
    .selectOption(run);
  await form
    .getByRole('button', { name: /Load fictional comparison example/ })
    .click();
  await expect(
    form.getByRole('button', { name: 'Freeze comparison', exact: true }),
  ).toBeEnabled();
  await form
    .getByLabel('Original recommendation (user assessment)')
    .selectOption('Stay');
  await form
    .getByLabel('Recommendation rationale')
    .fill(
      'Fictional user preference for Stay, subject to capacity assumptions.',
    );
  if (numeric)
    for (const option of ['Stay', 'Expand']) {
      const group = form.getByRole('group', {
        name: `Option: ${option}`,
        exact: true,
      });
      await group
        .getByRole('combobox', { name: 'Exact saved metric', exact: true })
        .selectOption(`${numeric.id}:${numeric.index}`);
      await group
        .getByLabel('Why this model and metric apply (user assessment)')
        .fill('Explicit constant toy distribution; conditional scenario only.');
      await group
        .getByLabel('Quantitative applicability / missing inputs')
        .fill(
          'This metric describes the supplied toy model, not observed risk or confidence.',
        );
    }
  const acknowledgement = form.getByRole('checkbox', {
    name: 'I acknowledge these are fictional user assessments, not verified facts.',
  });
  await acknowledgement.focus();
  await page.keyboard.press('Space');
  await form
    .getByLabel('Comparison save reason')
    .fill('Freeze the explicitly reviewed fictional comparison');
  await form.getByLabel('Comparison save reason').press('Tab');
  await expect(
    form.getByRole('button', { name: 'Freeze comparison', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  const article = p.getByRole('article', { name: 'Saved commitment' });
  await expect(
    article.getByRole('heading', { name: 'Saved comparison · immutable v1' }),
  ).toBeVisible();
  await expect(
    article.getByRole('heading', { name: 'Saved comparison · immutable v1' }),
  ).toBeFocused();
  return article;
}
async function choose(page: Page) {
  const form = region(page).getByRole('form', {
    name: 'Record explicit user choice',
  });
  await expect(form.getByLabel('Your explicit option')).toHaveValue('');
  await form.getByLabel('Your explicit option').selectOption('Expand');
  await form
    .getByLabel('Why you chose this option')
    .fill('I deliberately prefer Expand despite the Stay recommendation.');
  await form.getByRole('button', { name: 'Record user selection' }).click();
  await expect(
    region(page).getByRole('heading', { name: 'Explicit user choice: Expand' }),
  ).toBeVisible();
}
async function forecast(page: Page, numeric?: { id: string; index: number }) {
  const form = region(page).getByRole('form', {
    name: 'Freeze forecast commitment',
  });
  if (numeric) {
    await form.getByLabel('Estimation status').selectOption('estimable');
    await form
      .getByRole('combobox', { name: 'Forecast method', exact: true })
      .selectOption('saved_calculation');
    await form
      .getByRole('combobox', { name: 'Exact saved metric', exact: true })
      .selectOption(`${numeric.id}:${numeric.index}`);
    await form
      .getByLabel('Why this model and metric apply (user assessment)')
      .fill(
        'Conditional constant toy model; not a measured business forecast.',
      );
    await form.getByLabel('Explicit baseline value').fill('10');
    await form.getByLabel('Baseline available as of (local)').fill(local(-1));
  } else {
    await expect(form.getByLabel('Estimation status')).toHaveValue(
      'not_estimable',
    );
    await form.getByLabel('Forecast horizon (calendar months)').fill('1');
    await form
      .getByLabel('Why the forecast is not estimable')
      .fill('No justified numerical capacity baseline has been supplied.');
    await form
      .getByLabel('Evidence-gathering plan')
      .fill('Gather an explicitly reviewed fictional capacity baseline.');
    await form
      .getByLabel('Evidence plan owner')
      .fill('Fictional workshop owner');
  }
  const fields: Record<string, string> = {
    'Metric definition / event': 'Fictional net workshop units',
    'Population / scope': 'Fictional workshop only',
    'Target window starts (local)': local(1),
    'Method / assumption version': 'manual-spec-v1',
    'Forecast assumption name': 'Toy capacity',
    'Forecast assumption value': numeric
      ? 'Constant 12 under supplied model'
      : 'Unknown, awaiting evidence',
    'Forecast assumption unit / basis': 'count / explicit assumption',
    'Forecast uncertainty / limits':
      'No real-world confidence or interval established.',
    'What would invalidate this forecast':
      'Changed workshop scope or capacity conditions',
    'Forecast review date/time (local)': local(4),
    'Forecast change triggers': 'Capacity evidence arrives',
    'Forecast commitment reason': 'Freeze this explicit fictional commitment',
  };
  for (const [label, value] of Object.entries(fields))
    await form.getByLabel(label, { exact: true }).fill(value);
  await form.getByRole('checkbox').check();
  await form
    .getByRole('button', { name: 'Freeze forecast', exact: true })
    .click();
  const article = region(page).getByRole('article', {
    name: 'Saved commitment',
  });
  await expect(
    article.getByRole('heading', { name: 'Saved forecast · immutable v1' }),
  ).toBeVisible();
  return article;
}

test('Standard rounds, corrected routing, explicit contrary choice and not-estimable commitment through the browser', async ({
  page,
}) => {
  const c = await create(page);
  await page.goto(`/?view=cases&case=${c.id}`);
  const council = page.getByRole('region', {
    name: 'Specialist council',
    exact: true,
  });
  await expect(council.getByLabel('Review depth')).toHaveValue('standard');
  await council
    .getByLabel('Business subject')
    .fill('Fictional workshop capacity');
  await council.getByLabel('Decision impact').selectOption('high');
  await council
    .getByLabel('Impact rationale')
    .fill('Explicit fictional business impact; not a measured risk score.');
  await council
    .getByLabel('Proposal / amendment reason')
    .fill('Review two explicit rounds before choosing');
  await council
    .getByRole('button', { name: 'Propose team', exact: true })
    .click();
  await expect(council.getByLabel('Approved work schedule')).toContainText(
    '2 actual rounds',
  );
  await expect(council.getByLabel('Approved work schedule')).toContainText(
    'provider cost estimate: unknown',
  );
  await council.getByLabel('Approved work schedule').screenshot({
    path: test.info().outputPath('stage4a-before-approval-schedule.png'),
  });
  const approved = council.getByLabel(
    'I approve this saved team, bounds and exact snapshot',
  );
  await approved.check();
  await council
    .getByLabel('Focus for Business Analyst')
    .fill('Review the explicit feasibility assumptions');
  await expect(approved).not.toBeChecked();
  await council
    .getByLabel('Team edit reason')
    .fill('Correct the focus before approval');
  await council
    .getByRole('button', { name: 'Save team changes', exact: true })
    .click();
  await expect(council.getByRole('heading', { name: /Team v2/ })).toBeVisible();
  await approved.check();
  await council
    .getByLabel('Execution reason', { exact: true })
    .fill('Approve this exact two-round configuration');
  await council
    .getByRole('button', { name: 'Approve and run simulated council' })
    .click();
  await expect(
    council.getByText('Run status: completed', { exact: true }),
  ).toBeVisible();
  await expect(
    council.getByText('Round 2 · original verification passed', {
      exact: true,
    }),
  ).toBeVisible();
  const runs = await (
    await page.request.get(`/api/cases/${c.id}/council/runs`, { headers })
  ).json();
  expect(runs[0].run.round_results).toHaveLength(2);
  const p = await open(page, c.id);
  await compare(page, runs[0].run.id);
  await choose(page);
  await expect(
    p.getByText(
      'This choice differs from the original recommendation; that is permitted.',
    ),
  ).toBeVisible();
  await forecast(page);
  await expect(
    p.getByText(/Not-estimable explanation: No justified/),
  ).toBeVisible();
  const history = await (
    await page.request.get(`/api/cases/${c.id}/commitments`, { headers })
  ).json();
  expect(history.map((h: { kind: string }) => h.kind)).toEqual([
    'comparison',
    'selection',
    'forecast',
  ]);
  await open(page, c.id);
  await p
    .getByRole('button', {
      name: new RegExp(`Inspect forecast · ${history[2].id}`),
    })
    .click();
  await expect(
    p.getByRole('heading', {
      name: 'Frozen forecast: Fictional net workshop units',
    }),
  ).toBeVisible();
  await page.getByLabel('Demo session').selectOption('viewer');
  const summary = p.getByText('Compare options and freeze commitments', {
    exact: true,
  });
  if (!(await p.getByRole('button', { name: /Inspect forecast/ }).isVisible()))
    await summary.click();
  await p.getByRole('button', { name: /Inspect forecast/ }).click();
  await expect(
    p.getByRole('button', { name: 'Freeze comparison', exact: true }),
  ).toHaveCount(0);
  await expect(
    p.getByRole('button', { name: 'Record user selection' }),
  ).toHaveCount(0);
  await expect(
    p.getByRole('button', { name: 'Freeze forecast', exact: true }),
  ).toHaveCount(0);
  await expect(
    p.getByText(
      'Read-only demo session. Comparison, selection and forecast controls are unavailable.',
    ),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    (await new AxeBuilder({ page }).include('.commitments').analyze())
      .violations,
  ).toEqual([]);
  await p.getByRole('article', { name: 'Saved commitment' }).screenshot({
    path: test.info().outputPath('stage4a-viewer-forecast-320.png'),
  });
});

test('exact saved numeric risk and forecast keep historical evidence, input and case versions after revisions', async ({
  page,
}) => {
  const c = await create(page),
    base = `/api/cases/${c.id}`;
  const source = await (
    await page.request.post(`${base}/sources`, {
      headers,
      data: {
        title: 'Fictional source v1',
        reference: 'synthetic:stage4a-fixture',
        kind: 'synthetic',
        consent_reference: 'Fictional source permission',
        review_at: date(2),
        expires_at: date(3),
      },
    })
  ).json();
  const excerpt = await (
    await page.request.post(`${base}/excerpts`, {
      headers,
      data: {
        title: 'Fictional excerpt',
        source_record: { record_id: source.record.id, version: 1 },
        excerpt: 'FICTIONAL ORIGINAL CAPTURED CONTENT',
        locator: 'p1',
      },
    })
  ).json();
  const context = { unit: 'count', horizon_months: 1 };
  const specification = {
    engine: 'monte_carlo',
    model: 'independent_sum',
    context,
    samples: 100,
    seed: 0,
    variables: [
      {
        name: 'Toy capacity',
        distribution: 'uniform',
        coefficient: '1',
        low: { value: '12', context },
        high: { value: '12', context },
      },
    ],
  };
  const inputData = {
    title: 'Constant toy model',
    assumption_statement:
      'Independent constant fictional capacity, not measured evidence',
    assumptions_acknowledged: true,
    specification,
    evidence: [{ record_id: excerpt.record.id, version: 1 }],
    access_class: 'internal',
  };
  const inputResponse = await page.request.post(`${base}/quantitative-inputs`, {
    headers,
    data: inputData,
  });
  expect(inputResponse.status()).toBe(201);
  const input = await inputResponse.json();
  const calculationResponse = await page.request.post(`${base}/calculations`, {
    headers,
    data: {
      input: { record_id: input.id, version: 1 },
      reason: 'Calculate supplied constant toy model',
    },
  });
  expect(calculationResponse.status()).toBe(201);
  const calc = await calculationResponse.json();
  const index = calc.output.metrics.findIndex(
    (m: { name: string }) => m.name === 'p50',
  );
  expect(index).toBeGreaterThanOrEqual(0);
  expect(calc.output.metrics[index].value).toBe('12.000000');
  const run = await apiRun(
    page,
    c.id,
    [{ record_id: excerpt.record.id, version: 1 }],
    [{ record_id: calc.id, version: 1 }],
  );
  const p = await open(page, c.id);
  await compare(page, run, { id: calc.id, index });
  await choose(page);
  await forecast(page, { id: calc.id, index });
  const history = await (
    await page.request.get(`${base}/commitments`, { headers })
  ).json();
  const forecastId = history[2].id;
  const before = await (
    await page.request.get(`${base}/commitments/${forecastId}`, { headers })
  ).json();
  expect(before.record.data.point).toBe('12.000000');
  expect(before.record.lineage.quantitative_inputs[0].version).toBe(1);
  expect(before.record.factual_support_eligible).toBe(false);
  const changed = await page.request.put(
    `${base}/memory/${excerpt.record.id}`,
    {
      headers,
      data: {
        expected_version: 1,
        reason: 'New fictional excerpt version',
        title: 'Fictional excerpt v2',
        excerpt: 'FICTIONAL NEW CONTENT',
        locator: 'p2',
      },
    },
  );
  expect(changed.status()).toBe(200);
  const revised = await page.request.put(
    `${base}/quantitative-inputs/${input.id}`,
    {
      headers,
      data: {
        ...inputData,
        evidence: [{ record_id: excerpt.record.id, version: 2 }],
        specification: {
          ...specification,
          variables: [
            {
              ...specification.variables[0],
              low: { value: '99', context },
              high: { value: '99', context },
            },
          ],
        },
        expected_version: 1,
        reason: 'Explicitly revise toy inputs and link',
      },
    },
  );
  expect(revised.status()).toBe(200);
  const rerun = await page.request.post(`${base}/calculations`, {
    headers,
    data: {
      input: { record_id: input.id, version: 2 },
      reason: 'New result, never replace prior result',
    },
  });
  expect(rerun.status()).toBe(201);
  const newCase = await page.request.put(base, {
    headers,
    data: {
      title: c.title,
      question: 'Changed fictional question',
      options: ['Different A', 'Different B'],
      constraints: c.constraints,
      expected_version: 1,
      reason: 'Case revision after original forecast',
    },
  });
  expect(newCase.status()).toBe(200);
  await open(page, c.id);
  await p
    .getByRole('button', {
      name: new RegExp(`Inspect forecast · ${forecastId}`),
    })
    .click();
  const article = p.getByRole('article', { name: 'Saved commitment' });
  await expect(article.getByText(/Point: 12.000000/)).toBeVisible();
  await article
    .getByText('Exact historical case, evidence and calculation lineage', {
      exact: true,
    })
    .click();
  await article
    .getByText('Historical excerpt Fictional excerpt v1', { exact: true })
    .click();
  await expect(
    article.getByText('FICTIONAL ORIGINAL CAPTURED CONTENT', { exact: true }),
  ).toBeVisible();
  await expect(
    article.getByText('FICTIONAL NEW CONTENT', { exact: true }),
  ).toHaveCount(0);
  await expect(
    article.getByText(/Captured source Fictional source v1 v1/),
  ).toBeVisible();
  const after = await (
    await page.request.get(`${base}/commitments/${forecastId}`, { headers })
  ).json();
  expect(after.record).toEqual(before.record);
  await article.screenshot({
    path: test.info().outputPath('stage4a-exact-historical-forecast.png'),
  });
});

test('history recovery and native 200% keyboard inspection do not retain denied content', async ({
  page,
}) => {
  const c = await create(page),
    run = await apiRun(page, c.id);
  const p = await open(page, c.id);
  await compare(page, run);
  const history = await (
    await page.request.get(`/api/cases/${c.id}/commitments`, { headers })
  ).json();
  const id = history[0].id;
  const url = page.url();
  await page.route(`**/api/cases/${c.id}/commitments`, (route) =>
    route.fulfill({
      status: 503,
      json: { detail: 'Temporary commitment outage' },
    }),
  );
  await p
    .getByRole('button', { name: 'Retry / refresh commitment history' })
    .click();
  await expect(p.getByRole('alert')).toContainText(
    'Temporary commitment outage',
  );
  await expect(
    p.getByRole('article', { name: 'Saved commitment' }),
  ).toHaveCount(0);
  await page.unroute(`**/api/cases/${c.id}/commitments`);
  await p
    .getByRole('button', { name: 'Retry / refresh commitment history' })
    .click();
  await expect(
    p.getByRole('heading', { name: 'Saved comparison · immutable v1' }),
  ).toBeVisible();
  await expect(p.getByRole('alert')).toHaveCount(0);
  await page.route(`**/api/cases/${c.id}/commitments/${id}`, (route) =>
    route.fulfill({
      status: 403,
      json: { detail: 'Current session access denied' },
    }),
  );
  await p
    .getByRole('button', { name: 'Retry / refresh commitment history' })
    .click();
  await expect(p.getByRole('alert')).toContainText(
    'Current session access denied',
  );
  await expect(
    p.getByText('Original recommendation: Stay', { exact: true }),
  ).toHaveCount(0);
  await page.unroute(`**/api/cases/${c.id}/commitments/${id}`);
  const zoom = await nativeZoomWindow(url);
  try {
    const q = region(zoom.page);
    await q
      .getByText('Compare options and freeze commitments', { exact: true })
      .click();
    const inspect = q.getByRole('button', {
      name: new RegExp(`Inspect comparison · ${id}`),
    });
    await inspect.focus();
    await zoom.page.keyboard.press('Enter');
    const exact = q.getByText(
      'Exact historical case, evidence and calculation lineage',
      { exact: true },
    );
    await exact.focus();
    await zoom.page.keyboard.press('Enter');
    await expect(q.getByText(/Captured options: Stay/)).toBeVisible();
    expect(
      await zoom.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const geometry = await zoom.page.evaluate(() => ({
      width: innerWidth,
      dpr: devicePixelRatio,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(geometry.width).toBe(640);
    expect(geometry.dpr).toBe(2);
    const session = await zoom.context.newCDPSession(zoom.page);
    const screenshot = await session.send('Page.captureScreenshot', {
      captureBeyondViewport: false,
      fromSurface: true,
    });
    await writeFile(
      test.info().outputPath('stage4a-native-200.png'),
      Buffer.from(screenshot.data, 'base64'),
    );
    await writeFile(
      test.info().outputPath('stage4a-native-200.json'),
      JSON.stringify(
        {
          factor: zoom.factor,
          geometry,
          acceptance:
            'Automated browser check, not human screen-reader acceptance',
        },
        null,
        2,
      ),
    );
  } finally {
    await zoom.context.close();
  }
});
