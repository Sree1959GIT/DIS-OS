import { expect, test, type Page, type Locator } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { nativeZoomWindow } from './native-zoom';

const headers = { Authorization: 'Bearer demo-analyst' };
const local = (days: number) =>
  new Date(
    Date.now() + days * 86400000 - new Date().getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 16);
const iso = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString();
const labels = (count: number) =>
  Array.from(
    { length: count },
    (_, i) => `Fictional alternative ${String(i + 1).padStart(2, '0')}`,
  );
async function fill(form: Locator, fields: Record<string, string>) {
  for (const [name, value] of Object.entries(fields))
    await form.locator(`[name="${name}"]`).fill(value);
}
async function post(page: Page, path: string, data: unknown, status = 201) {
  const response = await page.request.post('/api/cases' + path, {
    headers,
    data,
  });
  expect(response.status(), await response.text()).toBe(status);
  return response.json();
}
async function open(page: Page, id: string, role = 'analyst') {
  await page.goto(`/?view=cases&case=${id}`);
  await page.getByLabel('Demo session').selectOption(role);
  await expect(
    page.getByRole('region', { name: 'Current case', exact: true }),
  ).toBeVisible();
}
async function commitments(page: Page) {
  const p = page.getByRole('region', {
    name: 'Decision commitments',
    exact: true,
  });
  await p
    .getByText('Compare options and freeze commitments', { exact: true })
    .click();
  return p;
}
async function submitCreatedCase(page: Page, form: Locator): Promise<string> {
  // Current case is also a visible empty-state region. It cannot establish
  // that an asynchronous create has completed or published its case URL.
  const saved = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/cases' &&
      response.request().method() === 'POST',
  );
  await form.getByRole('button', { name: 'Create case', exact: true }).click();
  const response = await saved;
  expect(response.status(), await response.text()).toBe(201);
  const created = await response.json();
  expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
  await expect(page).toHaveURL(
    (url) => url.searchParams.get('case') === created.id,
  );
  await expect(
    page
      .getByRole('region', { name: 'Current case', exact: true })
      .getByRole('heading', { name: created.title, exact: true }),
  ).toBeVisible();
  return created.id;
}
async function createBrowserCase(page: Page, options: string[]) {
  await page.goto('/?view=cases');
  await page.getByLabel('Demo session').selectOption('analyst');
  await page.getByText('Create a decision case', { exact: true }).click();
  const form = page.getByRole('form', { name: 'Create case', exact: true });
  await fill(form, {
    title: `Fictional ${options.length}-option case ${Date.now()}`,
    question: 'Which fictional alternative fits the explicit assumptions?',
    options: options.join('\n'),
    constraints: 'Fictional capacity only',
  });
  return submitCreatedCase(page, form);
}

for (const count of [20, 21, 30])
  test(`all ${count} options complete browser comparison and explicit selection with immutable editing`, async ({
    page,
  }) => {
    const options = labels(count),
      id = await createBrowserCase(page, options);
    const council = page.getByRole('region', {
      name: 'Specialist council',
      exact: true,
    });
    await expect(
      council.getByRole('combobox', { name: 'Review depth', exact: true }),
    ).toHaveValue('standard');
    await expect(
      council
        .getByText(/Standard and Deep demonstrate bounded orchestration/)
        .first(),
    ).toBeVisible();
    const proposal = council.locator('form').first();
    await proposal
      .getByRole('combobox', { name: 'Review depth', exact: true })
      .selectOption('quick');
    await proposal
      .getByLabel('Proposal / amendment reason')
      .fill('Explicit one-round fictional capacity review');
    await proposal
      .getByRole('button', { name: 'Propose team', exact: true })
      .click();
    await council
      .getByRole('checkbox', {
        name: 'I approve this saved team, bounds and exact snapshot',
      })
      .check();
    await council
      .getByLabel('Execution reason')
      .fill('Approve every original option and exact bounds');
    // Await the actual terminal polling response before asserting its rendering.
    // A visible run article alone can still contain an earlier running snapshot.
    const terminal = page.waitForResponse(async (response) => {
      if (
        response.request().method() !== 'GET' ||
        !new URL(response.url()).pathname.startsWith(
          `/api/cases/${id}/council/runs/`,
        ) ||
        response.status() !== 200
      )
        return false;
      const body = await response.json();
      return !['queued', 'running'].includes(body.run.status);
    });
    await council
      .getByRole('button', {
        name: 'Approve and run simulated council',
        exact: true,
      })
      .click();
    await terminal;
    await expect(
      council.getByText('Run status: completed', { exact: true }),
    ).toBeVisible();
    const runs = await (
      await page.request.get(`/api/cases/${id}/council/runs`, { headers })
    ).json();
    const p = await commitments(page),
      form = p.getByRole('form', { name: 'Freeze option comparison' });
    await form
      .getByLabel('Execution-verified council snapshot')
      .selectOption(runs[0].run.id);
    await expect(
      form.getByRole('button', { name: 'Freeze comparison', exact: true }),
    ).toBeEnabled();
    await form
      .getByRole('button', {
        name: 'Load fictional comparison example (replaces unsaved fields)',
      })
      .click();
    await expect(form.getByRole('group', { name: /^Option:/ })).toHaveCount(
      count,
    );
    await form
      .getByLabel('Original recommendation (user assessment)')
      .selectOption(options[0]);
    await form
      .getByLabel('Comparison save reason')
      .fill('Explicitly freeze every accepted option');
    await form.getByRole('checkbox').check();
    await form
      .getByRole('button', { name: 'Freeze comparison', exact: true })
      .focus();
    await page.keyboard.press('Enter');
    const selection = p.getByRole('form', {
      name: 'Record explicit user choice',
    });
    await selection
      .getByLabel('Your explicit option')
      .selectOption(options[count - 1]);
    await selection
      .getByLabel('Why you chose this option')
      .fill('I intentionally choose the last alternative');
    const selected = page.waitForResponse(async (response) => {
      if (
        response.request().method() !== 'GET' ||
        !new URL(response.url()).pathname.startsWith(
          `/api/cases/${id}/commitments/`,
        ) ||
        response.status() !== 200
      )
        return false;
      const body = await response.json();
      return body.record?.kind === 'selection';
    });
    await selection
      .getByRole('button', { name: 'Record user selection' })
      .click();
    await selected;
    await expect(
      p.getByRole('heading', {
        name: `Explicit user choice: ${options[count - 1]}`,
      }),
    ).toBeVisible();
    const history = await (
      await page.request.get(`/api/cases/${id}/commitments`, { headers })
    ).json();
    const selectionId = history.find(
      (h: { kind: string }) => h.kind === 'selection',
    ).id;
    const before = await (
      await page.request.get(`/api/cases/${id}/commitments/${selectionId}`, {
        headers,
      })
    ).json();
    expect(
      before.comparison.data.options.map((o: { option: string }) => o.option),
    ).toEqual(options);
    await page
      .getByText('Edit question, options and constraints', { exact: true })
      .click();
    const edit = page.getByRole('form', { name: 'Edit case', exact: true });
    await edit
      .getByLabel('Options (one per line)')
      .fill([...options].reverse().join('\n'));
    await edit
      .getByLabel('Change reason')
      .fill('Explicit case reordering; history stays original');
    await edit.getByRole('button', { name: 'Save case changes' }).click();
    await expect(
      page
        .getByRole('region', { name: 'Current case', exact: true })
        .getByText('CURRENT CASE · VERSION 2', { exact: true })
        .first(),
    ).toBeVisible();
    const after = await (
      await page.request.get(`/api/cases/${id}/commitments/${selectionId}`, {
        headers,
      })
    ).json();
    expect(after.record).toEqual(before.record);
    expect(after.comparison.snapshot.case.options).toEqual(options);
    const inspect = p.getByRole('button', {
      name: new RegExp(`Inspect selection · ${selectionId}`),
    });
    await inspect.focus();
    await page.keyboard.press('Enter');
    await expect(
      p.getByRole('heading', {
        name: `Explicit user choice: ${options[count - 1]}`,
      }),
    ).toBeVisible();
    await p
      .getByRole('heading', { name: 'Saved selection · immutable v1' })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: test.info().outputPath(`fix-options-${count}.png`),
    });
    await writeFile(
      test.info().outputPath(`fix-options-${count}.json`),
      JSON.stringify(
        {
          count,
          case_id: id,
          selected: after.record.option,
          original_case_version: after.comparison.lineage.case.version,
          exact_options: after.comparison.snapshot.case.options,
          history_unchanged: true,
        },
        null,
        2,
      ),
    );
  });

test('intake and editing reject over-limit and normalized duplicates with usable correction', async ({
  page,
}) => {
  await page.goto('/?view=cases');
  await page.getByLabel('Demo session').selectOption('analyst');
  await page.getByText('Create a decision case', { exact: true }).click();
  const form = page.getByRole('form', { name: 'Create case', exact: true });
  await fill(form, {
    title: 'Fictional option validation',
    question: 'Which option?',
    options: labels(31).join('\n'),
  });
  await form.getByRole('button', { name: 'Create case', exact: true }).click();
  await expect(form.getByRole('alert')).toContainText('30');
  await form.getByLabel('Options (one per line)').fill('Plan A\nＰｌａｎ　Ａ');
  await form.getByRole('button', { name: 'Create case', exact: true }).click();
  await expect(form.getByRole('alert')).toContainText('NFKC');
  await expect(form.getByRole('alert')).toContainText('positions 1 and 2');
  await form
    .getByLabel('Options (one per line)')
    .fill('Plan A\nDifferent alternative');
  const id = await submitCreatedCase(page, form);
  await page
    .getByText('Edit question, options and constraints', { exact: true })
    .click();
  const edit = page.getByRole('form', { name: 'Edit case', exact: true });
  await edit.getByLabel('Change reason').fill('Explicit correction');
  await edit.getByLabel('Options (one per line)').fill('Café\nCafe\u0301');
  await edit.getByRole('button', { name: 'Save case changes' }).click();
  await expect(edit.getByRole('alert')).toContainText('NFKC');
  await edit.getByLabel('Options (one per line)').fill(labels(31).join('\n'));
  await edit.getByRole('button', { name: 'Save case changes' }).click();
  await expect(edit.getByRole('alert')).toContainText('30');
  expect(
    (await (await page.request.get(`/api/cases/${id}`, { headers })).json())
      .case.version,
  ).toBe(1);
  await edit.getByLabel('Options (one per line)').fill(labels(30).join('\n'));
  await edit.getByRole('button', { name: 'Save case changes' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/cases/${id}`, { headers })).json())
          .case.version,
    )
    .toBe(2);
  expect(
    (await (await page.request.get(`/api/cases/${id}`, { headers })).json())
      .case.options,
  ).toEqual(labels(30));
});

async function seedForecast(page: Page) {
  await page.goto('/?view=cases');
  const c = await post(page, '', {
    title: `Fictional draft scope ${Date.now()}`,
    question: 'Which fictional capacity option?',
    options: ['Stay', 'Expand'],
    constraints: ['Toy model only'],
  });
  const base = `/${c.id}`;
  const source = (
    await post(page, base + '/sources', {
      title: 'Synthetic draft source',
      reference: 'synthetic:draft-review',
      kind: 'synthetic',
      consent_reference: 'Fictional only',
      review_at: iso(7),
      expires_at: iso(14),
    })
  ).record;
  const excerpt = (
    await post(page, base + '/excerpts', {
      title: 'Draft excerpt',
      source_record: { record_id: source.id, version: 1 },
      excerpt: 'FICTIONAL EXACT CAPTURED DRAFT SOURCE',
      locator: 'section1',
    })
  ).record;
  const context = { unit: 'count', horizon_months: 2 };
  const input = await post(page, base + '/quantitative-inputs', {
    title: 'Constant toy25',
    assumption_statement: 'Explicit fictional constant25, not a measurement',
    assumptions_acknowledged: true,
    evidence: [{ record_id: excerpt.id, version: 1 }],
    specification: {
      engine: 'monte_carlo',
      model: 'independent_sum',
      context,
      variables: [
        {
          name: 'Toy25',
          distribution: 'uniform',
          low: { value: '25', context },
          high: { value: '25', context },
          coefficient: '1',
        },
      ],
      samples: 100,
      seed: 63,
    },
  });
  const calc = await post(page, base + '/calculations', {
    input: { record_id: input.id, version: 1 },
    reason: 'Independent constant25 oracle',
  });
  const index = calc.output.metrics.findIndex(
    (m: { name: string }) => m.name === 'p50',
  );
  expect(calc.output.metrics[index].value).toBe('25.000000');
  const plan = await post(page, base + '/council/teams', {
    expected_case_version: 1,
    reason: 'Approve exact fixture lineage',
    evidence: [{ record_id: excerpt.id, version: 1 }],
    calculations: [{ record_id: calc.id, version: 1 }],
    adaptive: {
      depth: 'quick',
      rounds: 1,
      preparation_units: 4096,
      risk_units: 4096,
      verification_units: 4096,
    },
  });
  const initial = await post(
    page,
    base + `/council/teams/${plan.id}/runs`,
    {
      expected_team_version: 1,
      approved: true,
      idempotency_key: crypto.randomUUID(),
      reason: 'Explicit simulated fixture approval',
    },
    202,
  );
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(
              '/api/cases' + base + `/council/runs/${initial.run.id}`,
              { headers },
            )
          ).json()
        ).run.status,
    )
    .toBe('completed');
  const option = (name: string) => ({
    option: name,
    feasibility: 'unknown',
    feasibility_reason: 'Need capacity evidence',
    resources: 'Unknown capacity',
    dependencies: 'Supplier response',
    qualitative_risks: 'Explicit hypothetical risk',
    quantitative_limitations: 'No measured probability',
    mitigation: 'Review assumptions',
    mitigation_cost: {
      status: 'not_estimable',
      explanation: 'No quote supplied',
    },
    residual_risks: 'Unknown delivery risk',
    missing_information: 'Supplier data',
  });
  const comparison = await post(page, base + '/comparisons', {
    expected_case_version: 1,
    council_run_id: initial.run.id,
    idempotency_key: crypto.randomUUID(),
    reason: 'Freeze complete fictional comparison',
    data: {
      objective: 'Toy capacity',
      options: ['Stay', 'Expand'].map(option),
      recommended_option: 'Stay',
      recommendation_reason: 'Explicit user preference',
      dissent: 'Expand may be preferable',
      uncertainty: 'No measured confidence',
      leading_indicators: ['Supplier response'],
      review_at: iso(5),
      change_triggers: ['Capacity changes'],
      assumptions: [
        { name: 'Capacity', value: 'Unknown', unit: 'qualitative' },
      ],
      acknowledged_illustrative: true,
    },
  });
  const selected = await post(
    page,
    base + `/comparisons/${comparison.summary.id}/selections`,
    {
      expected_case_version: 1,
      expected_comparison_version: 1,
      option: 'Expand',
      reason: 'Explicit contrary user choice',
      idempotency_key: crypto.randomUUID(),
    },
  );
  return { c, selection: selected.summary.id, calc: calc.id, index };
}
async function forecastForm(
  page: Page,
  fixture: Awaited<ReturnType<typeof seedForecast>>,
) {
  await open(page, fixture.c.id);
  const p = await commitments(page);
  await p
    .getByRole('button', {
      name: new RegExp(`Inspect selection · ${fixture.selection}`),
    })
    .click();
  const form = p.getByRole('form', { name: 'Freeze forecast commitment' });
  await form.getByLabel('Estimation status').selectOption('estimable');
  await form
    .getByRole('combobox', { name: 'Forecast method', exact: true })
    .selectOption('saved_calculation');
  await form
    .getByRole('combobox', { name: 'Exact saved metric', exact: true })
    .selectOption(`${fixture.calc}:${fixture.index}`);
  await fill(form, {
    'forecast-metric': 'Toy usable units',
    'forecast-population': 'Fictional draft population',
    'forecast-baseline': '10',
    'forecast-baseline-date': local(2),
    'forecast-start': local(1),
    'forecast-method-version': 'explicit-toy-v1',
    'forecast-assumption-name': 'Capacity',
    'forecast-assumption-value': 'Explicit constant25',
    'forecast-assumption-unit': 'count',
    'forecast-uncertainty': 'No measured confidence',
    'forecast-invalidation': 'Changed population',
    'forecast-review': local(3),
    'forecast-triggers': 'Supplier evidence',
    'forecast-reason': 'Explicit forecast commitment',
    'forecast-calculation-applicability':
      'Constant toy model only; no real-world confidence',
  });
  await form.getByRole('checkbox').check();
  return { p, form };
}
test('future baseline422 retains the entire mounted draft and exact metric; corrected submission succeeds', async ({
  page,
}) => {
  const fixture = await seedForecast(page);
  const { p, form } = await forecastForm(page, fixture);
  const before = await form.evaluate((el) =>
    Array.from(new FormData(el as HTMLFormElement).entries()),
  );
  const original = await form.elementHandle();
  await form
    .getByRole('button', { name: 'Freeze forecast', exact: true })
    .focus();
  await page.keyboard.press('Enter');
  await expect(p.getByRole('alert')).toContainText(
    'Baseline must be available',
  );
  await expect(form).toBeVisible();
  expect(await form.evaluate((el, old) => el === old, original)).toBe(true);
  expect(
    await form.evaluate((el) =>
      Array.from(new FormData(el as HTMLFormElement).entries()),
    ),
  ).toEqual(before);
  await expect(form.getByLabel('Estimation status')).toHaveValue('estimable');
  await expect(
    form.getByRole('combobox', { name: 'Forecast method', exact: true }),
  ).toHaveValue('saved_calculation');
  await expect(form.getByRole('checkbox')).toBeChecked();
  await expect(p.getByRole('alert')).toBeFocused();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await p.getByRole('alert').scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath('fix-retained-forecast-320.png'),
  });
  await form.getByLabel('Baseline available as of (local)').fill(local(-1));
  await form
    .getByRole('button', { name: 'Freeze forecast', exact: true })
    .focus();
  await page.keyboard.press('Enter');
  await expect(
    p.getByRole('heading', { name: 'Saved forecast · immutable v1' }),
  ).toBeVisible();
  await expect(p.getByRole('alert')).toHaveCount(0);
  await expect(p.getByText(/Point: 25.000000; baseline 10/)).toBeVisible();
  const history = await (
    await page.request.get(`/api/cases/${fixture.c.id}/commitments`, {
      headers,
    })
  ).json();
  expect(
    history.filter((h: { kind: string }) => h.kind === 'forecast'),
  ).toHaveLength(1);
  const forecast = history.find((h: { kind: string }) => h.kind === 'forecast');
  const saved = await (
    await page.request.get(
      `/api/cases/${fixture.c.id}/commitments/${forecast.id}`,
      { headers },
    )
  ).json();
  expect(saved.record.data.calculation.calculation.record_id).toBe(
    fixture.calc,
  );
  expect(saved.record.data.population).toBe('Fictional draft population');
  expect(saved.record.data.point).toBe('25.000000');
  await writeFile(
    test.info().outputPath('fix-retained-draft.json'),
    JSON.stringify(
      {
        same_mounted_form: true,
        all_fields_retained: true,
        selected_metric: fixture.calc,
        forecast: saved.record.id,
        point: saved.record.data.point,
        evidence: saved.comparison.lineage.evidence,
      },
      null,
      2,
    ),
  );
  const zoom = await nativeZoomWindow(page.url());
  try {
    const q = await commitments(zoom.page);
    await q
      .getByRole('button', {
        name: new RegExp(`Inspect forecast · ${forecast.id}`),
      })
      .focus();
    await zoom.page.keyboard.press('Enter');
    await q
      .getByText('Exact historical case, evidence and calculation lineage', {
        exact: true,
      })
      .focus();
    await zoom.page.keyboard.press('Enter');
    expect(
      await zoom.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const session = await zoom.context.newCDPSession(zoom.page);
    const image = await session.send('Page.captureScreenshot', {
      captureBeyondViewport: false,
      fromSurface: true,
    });
    await writeFile(
      test.info().outputPath('fix-forecast-native-200.png'),
      Buffer.from(image.data, 'base64'),
    );
    await writeFile(
      test.info().outputPath('fix-forecast-native-200.json'),
      JSON.stringify(
        {
          factor: zoom.factor,
          geometry: await zoom.page.evaluate(() => ({
            width: innerWidth,
            dpr: devicePixelRatio,
            scrollWidth: document.documentElement.scrollWidth,
          })),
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

for (const change of ['denial', 'role', 'case'] as const)
  test(`forecast validation clears protected draft on ${change} and ignores obsolete responses`, async ({
    page,
  }) => {
    const fixture = await seedForecast(page);
    const other =
      change === 'case'
        ? await post(page, '', {
            title: `Other fictional scope ${Date.now()}`,
            question: 'Different scope?',
            options: ['A', 'B'],
          })
        : null;
    const { p, form } = await forecastForm(page, fixture);
    const marker = 'OLD_PRIVATE_DRAFT_MARKER';
    await form.locator('[name="forecast-population"]').fill(marker);
    const path = `/api/cases/${fixture.c.id}/commitments/${fixture.selection}`;
    const pattern = `**${path}`;
    let entered!: () => void, release!: () => void;
    const arrived = new Promise<void>((r) => (entered = r)),
      gate = new Promise<void>((r) => (release = r));
    let delivered = false;
    await page.evaluate((path) => {
      const original = window.fetch;
      window.fetch = (input, init) =>
        String(input).endsWith(path)
          ? original(input, { ...init, signal: undefined })
          : original(input, init);
    }, path);
    await page.route(pattern, async (route) => {
      if (change === 'denial') {
        await route.fulfill({
          status: 403,
          json: { detail: 'Access revoked during validation' },
        });
        return;
      }
      const response = await route.fetch();
      entered();
      await gate;
      await route.fulfill({ response });
      delivered = true;
    });
    await form
      .getByRole('button', { name: 'Freeze forecast', exact: true })
      .click();
    if (change === 'denial') {
      await expect(p.getByRole('alert')).toContainText('Access revoked');
      await expect(form).toHaveCount(0);
    } else {
      await arrived;
      await expect(
        p.getByRole('article', { name: 'Saved commitment' }),
      ).toBeHidden();
      if (change === 'role')
        await page.getByLabel('Demo session').selectOption('viewer');
      else
        await page
          .getByRole('region', { name: 'Case list', exact: true })
          .getByRole('button', { name: other.title, exact: true })
          .click();
      release();
      await expect.poll(() => delivered).toBe(true);
      await expect(
        page.getByRole('form', { name: 'Freeze forecast commitment' }),
      ).toHaveCount(0);
    }
    await page.unroute(pattern);
    await open(page, fixture.c.id);
    const current = await commitments(page);
    await current
      .getByRole('button', {
        name: new RegExp(`Inspect selection · ${fixture.selection}`),
      })
      .click();
    const fresh = current.getByRole('form', {
      name: 'Freeze forecast commitment',
    });
    await expect(fresh.getByLabel('Metric definition / event')).toHaveValue('');
    await expect(fresh.getByLabel('Estimation status')).toHaveValue(
      'not_estimable',
    );
    expect(
      await page.evaluate(() =>
        Object.values(localStorage)
          .concat(Object.values(sessionStorage))
          .join(' '),
      ),
    ).not.toContain(marker);
  });
