import { expect, test, type Page, type Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { nativeZoomWindow } from './native-zoom';
import { local, date, post } from './stage4b-fixtures';
const ref = (v: { summary: { id: string } }) => ({
  record_id: v.summary.id,
  version: 1,
});

test('4C withheld release cursor recovers without disclosing its content', async ({
  page,
}) => {
  const c = await seed(page),
    x = await fixtures(page, c.id);
  const first = await api(
    page,
    x.path + '/activations',
    {
      configuration: ref(x.configuration),
      report: ref(x.report),
      expected_active: null,
      approved: true,
    },
    'steward',
  );
  const p = await open(page, c.id, 'steward');
  await page.route('**' + x.path, async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({
      json: {
        ...data,
        active: null,
        activation_cursor: ref(first),
        records: data.records.filter(
          (v: { id: string }) => v.id !== first.summary.id,
        ),
      },
    });
  });
  await p.getByRole('button', { name: 'Retry / refresh evaluations' }).click();
  await expect(
    p.getByText(/Current activation content is withheld/),
  ).toBeVisible();
  const f = await form(
    p,
    'Approve demo activation or rollback',
    'Activate approved demo configuration',
  );
  await f
    .getByRole('combobox', { name: 'Activation configuration', exact: true })
    .selectOption(x.configuration.summary.id);
  await f
    .getByRole('combobox', { name: 'Activation report', exact: true })
    .selectOption(x.report.summary.id);
  await f.getByRole('checkbox').check();
  const result = await submit(
    page,
    f,
    'Activate approved demo configuration',
    'activations',
  );
  expect(result.record.data.previous_activation).toEqual(ref(first));
  await page.unroute('**' + x.path);
  const editor = await form(
    p,
    'Register a demo configuration',
    'Save demo configuration',
  );
  await editor
    .getByLabel('Configuration title')
    .fill('Committed before inspection outage');
  await editor
    .getByLabel('Evaluation action reason')
    .fill('Explicit fictional intent');
  await page.route('**' + x.path, (route) =>
    route.fulfill({
      status: 503,
      json: { detail: 'Injected post-commit inspection outage' },
    }),
  );
  const saved = page.waitForResponse(
    (r) =>
      r.request().method() === 'POST' && r.url().endsWith('/configurations'),
  );
  await editor.getByRole('button').click();
  expect((await saved).status()).toBe(201);
  await expect(p.getByRole('status')).toContainText('was committed');
  await expect(p.getByRole('form')).toHaveCount(0);
  await page.unroute('**' + x.path);
  await p.getByRole('button', { name: 'Retry / refresh evaluations' }).click();
  await expect(
    p.getByRole('article', { name: 'Inspected evaluation' }),
  ).toContainText('Committed before inspection outage');
  await page.screenshot({
    path: test.info().outputPath('4c-recovered-cursor.png'),
  });
});
const intent = (extra: object) => ({
  expected_case_version: 1,
  idempotency_key: crypto.randomUUID(),
  reason: 'Explicit fictional evaluation intent',
  ...extra,
});
async function seed(page: Page) {
  return post(page, '/api/cases', {
    title: 'Fictional4C ' + Date.now(),
    question: 'Which fictional workshop?',
    options: ['A', 'B'],
    constraints: ['No real data'],
  });
}
async function api(page: Page, path: string, extra: object, role = 'analyst') {
  const r = await page.request.post(path, {
    headers: { Authorization: 'Bearer demo-' + role },
    data: intent(extra),
  });
  expect(r.status(), await r.text()).toBe(201);
  return r.json();
}
async function open(page: Page, id: string, role = 'analyst') {
  await page.goto('/?view=cases&case=' + id);
  await page.getByLabel('Demo session').selectOption(role);
  const p = page.getByRole('region', {
    name: 'Evaluation and demo release',
    exact: true,
  });
  const toggle = p.getByText('Evaluate snapshots and inspect demo releases', {
    exact: true,
  });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(
    p.getByRole('button', { name: 'Retry / refresh evaluations' }),
  ).toBeVisible();
  await expect(p.getByText(/Active demo activation/)).toBeVisible();
  return p;
}
async function form(p: Locator, summary: string, title: string) {
  await p.getByText(summary, { exact: true }).click();
  return p.getByRole('form', { name: title, exact: true });
}
async function submit(
  page: Page,
  f: Locator,
  title: string,
  kind: string,
  status = 201,
) {
  await f
    .getByLabel('Evaluation action reason')
    .fill('Independent fictional browser intent');
  const response = page.waitForResponse(
    (r) =>
      r.request().method() === 'POST' &&
      r.url().endsWith('/evaluations/' + kind),
  );
  await f.getByRole('button', { name: title, exact: true }).focus();
  await page.keyboard.press('Enter');
  const r = await response;
  expect(r.status(), await r.text()).toBe(status);
  if (status === 201)
    await expect(
      page.getByText('Saved a new immutable evaluation record.', {
        exact: true,
      }),
    ).toBeVisible();
  else
    await expect(
      page
        .getByRole('region', {
          name: 'Evaluation and demo release',
          exact: true,
        })
        .getByRole('alert'),
    ).toBeVisible();
  return r.json();
}
async function fixtures(page: Page, id: string) {
  const path = '/api/cases/' + id + '/evaluations';
  const dataset = await api(page, path + '/datasets', {
    title: 'Frozen fixture data',
    forecasts: [],
  });
  const rubric = await api(page, path + '/rubrics', {
    title: 'Preregistered fixture rubric',
    adequacy_statement: 'Mechanics only; inadequate for real inference',
  });
  const split = await api(page, path + '/splits', {
    dataset: ref(dataset),
    development_end: date(-60),
    final_start: date(-30),
    as_of: dataset.summary.created_at,
    baseline: 'last_observed',
  });
  const configuration = await api(page, path + '/configurations', {
    title: 'Fixture Quick',
    default_depth: 'quick',
  });
  const report = await api(page, path + '/reports', {
    dataset: ref(dataset),
    rubric: ref(rubric),
    split: ref(split),
    configuration: ref(configuration),
  });
  return { path, dataset, rubric, split, configuration, report };
}

test('4C setup through report preserves422 draft, exact histories and fixture blockers', async ({
  page,
}) => {
  const c = await seed(page),
    p = await open(page, c.id);
  let f = await form(p, 'Freeze a dataset', 'Save evaluation dataset');
  await f.getByLabel('Dataset title').fill('Browser frozen fixture');
  const dataset = await submit(page, f, 'Save evaluation dataset', 'datasets');
  f = await form(p, 'Preregister a rubric', 'Save evaluation rubric');
  await f.getByLabel('Rubric title').fill('Browser declared rubric');
  await f
    .getByLabel('Sample adequacy and limits')
    .fill('Fixture only; real adequacy unverified');
  const rubric = await submit(page, f, 'Save evaluation rubric', 'rubrics');
  f = await form(
    p,
    'Declare a chronological split',
    'Save chronological split',
  );
  await f.getByLabel('Split dataset').selectOption(dataset.summary.id);
  await f.getByLabel('Development ends (local)').fill(local(date(-20)));
  await f
    .getByLabel('Untouched final period starts (local)')
    .fill(local(date(-30)));
  await f
    .getByLabel('Evaluation action reason')
    .fill('Independent fictional browser intent');
  const before = await f
    .locator('input,select')
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLInputElement).value));
  const same = await f.elementHandle();
  await submit(page, f, 'Save chronological split', 'splits', 422);
  await expect(p.getByRole('alert')).toContainText('development end');
  await expect(p.getByRole('alert')).toBeFocused();
  expect(await f.evaluate((element, old) => element === old, same)).toBe(true);
  expect(
    await f
      .locator('input,select')
      .evaluateAll((nodes) => nodes.map((n) => (n as HTMLInputElement).value)),
  ).toEqual(before);
  await page.screenshot({ path: test.info().outputPath('4c-retained422.png') });
  await f.getByLabel('Development ends (local)').fill(local(date(-60)));
  const split = await submit(page, f, 'Save chronological split', 'splits');
  await expect(p.getByRole('alert')).toHaveCount(0);
  f = await form(p, 'Register a demo configuration', 'Save demo configuration');
  await f.getByLabel('Configuration title').fill('Browser Quick candidate');
  await f.getByLabel('Default review depth').selectOption('quick');
  const config = await submit(
    page,
    f,
    'Save demo configuration',
    'configurations',
  );
  f = await form(p, 'Run a frozen evaluation', 'Run fixture evaluation');
  for (const [name, v] of Object.entries({
    dataset,
    rubric,
    split,
    configuration: config,
  }))
    await f
      .getByRole('combobox', { name: 'Report ' + name, exact: true })
      .selectOption(v.summary.id);
  const report = await submit(page, f, 'Run fixture evaluation', 'reports');
  await expect(
    p.getByText('Demo mechanics gate passed; real default-path gate blocked.'),
  ).toBeVisible();
  expect(
    report.record.data.goldens.every(
      (g: { state: string }) => g.state === 'passed',
    ),
  ).toBe(true);
  expect(
    report.record.data.goldens.find(
      (g: { name: string }) => g.name === 'binary-known-answer',
    ).actual,
  ).toBe('0.065000');
  await page.screenshot({ path: test.info().outputPath('4c-report.png') });
  await page.reload();
  const reopened = page.getByRole('region', {
    name: 'Evaluation and demo release',
    exact: true,
  });
  await reopened
    .getByText('Evaluate snapshots and inspect demo releases', { exact: true })
    .click();
  await reopened
    .getByRole('button', {
      name: new RegExp('report · .*' + report.summary.id),
    })
    .click();
  await expect(
    reopened.getByText(
      'Demo mechanics gate passed; real default-path gate blocked.',
    ),
  ).toBeVisible();
  const actual = await page.request.get(
    '/api/cases/' + c.id + '/evaluations/records/' + report.summary.id,
    { headers: { Authorization: 'Bearer demo-analyst' } },
  );
  expect((await actual.json()).record).toEqual(report.record);
});

test('4C blind assessment, separate adjudication and approved demo promotion/rollback', async ({
  page,
}) => {
  const c = await seed(page),
    x = await fixtures(page, c.id);
  let p = await open(page, c.id, 'steward');
  let f = await form(
    p,
    'Prepare a blinded fixture pair',
    'Create blinded pair',
  );
  await f
    .getByLabel('Pair evaluation report')
    .selectOption(x.report.summary.id);
  const pair = await submit(page, f, 'Create blinded pair', 'pairs');
  expect(pair.record).toBeNull();
  expect(JSON.stringify(pair)).not.toMatch(
    /retrieval_first_fixture|decision_memory_fixture|assignment_nonce|"seed"/,
  );
  p = await open(page, c.id);
  await p
    .getByRole('button', { name: new RegExp('pair · .*' + pair.summary.id) })
    .click();
  for (const response of pair.pair.responses) {
    f = p.getByRole('form', { name: 'Score ' + response.label, exact: true });
    await f
      .getByLabel('Assessment note')
      .fill('Fictional zero-claim annotation');
    await f.getByLabel('Response abstains').check();
    await submit(page, f, 'Score ' + response.label, 'ratings');
    if (response !== pair.pair.responses.at(-1))
      await p
        .getByRole('button', {
          name: new RegExp('pair · .*' + pair.summary.id),
        })
        .click();
  }
  p = await open(page, c.id, 'auditor');
  await p
    .getByRole('button', { name: new RegExp('pair · .*' + pair.summary.id) })
    .click();
  f = p.getByRole('form', { name: 'Adjudicate and unblind', exact: true });
  const unblind = await submit(
    page,
    f,
    'Adjudicate and unblind',
    'unblindings',
  );
  expect(
    unblind.record.data.gates.every(
      (g: { state: string }) => g.state === 'blocked',
    ),
  ).toBe(true);
  await page.screenshot({ path: test.info().outputPath('4c-unblinded.png') });
  p = await open(page, c.id, 'steward');
  async function activate(config: string, report: string, rollback?: string) {
    const f = await form(
      p,
      'Approve demo activation or rollback',
      'Activate approved demo configuration',
    );
    await f
      .getByRole('combobox', { name: 'Activation configuration', exact: true })
      .selectOption(config);
    await f
      .getByRole('combobox', { name: 'Activation report', exact: true })
      .selectOption(report);
    if (rollback)
      await f
        .getByLabel('Rollback to a prior activation (optional)')
        .selectOption(rollback);
    await f.getByRole('checkbox').check();
    return submit(
      page,
      f,
      'Activate approved demo configuration',
      'activations',
    );
  }
  const first = await activate(x.configuration.summary.id, x.report.summary.id);
  const candidate = await api(page, x.path + '/configurations', {
    title: 'Second Standard candidate',
    default_depth: 'standard',
  });
  const report = await api(page, x.path + '/reports', {
    dataset: ref(x.dataset),
    rubric: ref(x.rubric),
    split: ref(x.split),
    configuration: ref(candidate),
  });
  await p.getByRole('button', { name: 'Retry / refresh evaluations' }).click();
  const second = await activate(candidate.summary.id, report.summary.id);
  const rollback = await activate(
    x.configuration.summary.id,
    x.report.summary.id,
    first.summary.id,
  );
  expect(rollback.record.data.previous_activation).toEqual(ref(second));
  expect(rollback.record.data.rollback_to).toEqual(ref(first));
  const team = await page.request.post(
    '/api/cases/' + c.id + '/council/teams',
    {
      headers: { Authorization: 'Bearer demo-analyst' },
      data: {
        expected_case_version: 1,
        reason: 'Inspect activated demo default',
      },
    },
  );
  expect(team.status()).toBe(201);
  const t = await team.json();
  expect(t.adaptive.depth).toBe('quick');
  expect(t.producing_configuration.configuration).toEqual(ref(x.configuration));
  p = await open(page, c.id, 'viewer');
  await expect(p.getByRole('form')).toHaveCount(0);
  await expect(
    p.getByRole('button', { name: new RegExp(unblind.summary.id) }),
  ).toHaveCount(0);
  await p
    .getByRole('button', {
      name: new RegExp('activation · .*' + rollback.summary.id),
    })
    .click();
  await expect(
    p.getByText(/Demo configuration .* earlier teams\/runs retain/),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath('4c-viewer-release.png'),
  });
});

test('4C delayed history cannot restore content after a newer access denial', async ({
  page,
}) => {
  const c = await seed(page),
    x = await fixtures(page, c.id),
    p = await open(page, c.id);
  await p
    .getByRole('button', {
      name: new RegExp('report · .*' + x.report.summary.id),
    })
    .click();
  await expect(
    p.getByText('Demo mechanics gate passed; real default-path gate blocked.'),
  ).toBeVisible();
  let release!: () => void;
  const held = new Promise<void>((r) => {
    release = r;
  });
  let started!: () => void;
  const requested = new Promise<void>((r) => {
    started = r;
  });
  await page.route(
    '**' + x.path + '/records/' + x.report.summary.id,
    async (route) => {
      started();
      await held;
      await route.fulfill({ json: x.report });
    },
  );
  await p.getByRole('button', { name: 'Retry / refresh evaluations' }).click();
  await requested;
  await page.route('**' + x.path, (route) =>
    route.fulfill({
      status: 403,
      json: { detail: 'Current evaluation denied' },
    }),
  );
  await p.getByRole('button', { name: 'Retry / refresh evaluations' }).click();
  await expect(p.getByRole('alert')).toContainText('denied');
  release();
  await expect(
    p.getByRole('article', { name: 'Inspected evaluation' }),
  ).toHaveCount(0);
  await expect(p.getByRole('form')).toHaveCount(0);
  await page.screenshot({
    path: test.info().outputPath('4c-denied-late-response.png'),
  });
  await page.unroute('**' + x.path);
  await page.unroute('**' + x.path + '/records/' + x.report.summary.id);
  await p.getByRole('button', { name: 'Retry / refresh evaluations' }).click();
  await expect(p.getByRole('alert')).toHaveCount(0);
  await expect(
    p.getByText('Demo mechanics gate passed; real default-path gate blocked.'),
  ).toBeVisible();
});

test('4C keyboard inspection,320px and actual native200% retain usable scoped reports', async ({
  page,
}) => {
  const c = await seed(page),
    x = await fixtures(page, c.id),
    p = await open(page, c.id);
  const inspect = p.getByRole('button', {
    name: new RegExp('report · .*' + x.report.summary.id),
  });
  await inspect.focus();
  await page.keyboard.press('Enter');
  await expect(
    p.getByText('Demo mechanics gate passed; real default-path gate blocked.'),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const result = await new AxeBuilder({ page })
    .include('.evaluation-workspace')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  expect(result.violations).toEqual([]);
  await p
    .getByText('Demo mechanics gate passed; real default-path gate blocked.')
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath('4c-report-320.png') });
  const zoom = await nativeZoomWindow(page.url());
  try {
    const q = zoom.page.getByRole('region', {
      name: 'Evaluation and demo release',
      exact: true,
    });
    await q
      .getByText('Evaluate snapshots and inspect demo releases', {
        exact: true,
      })
      .focus();
    await zoom.page.keyboard.press('Enter');
    await q
      .getByRole('button', {
        name: new RegExp('report · .*' + x.report.summary.id),
      })
      .focus();
    await zoom.page.keyboard.press('Enter');
    await expect(
      q.getByText(
        'Demo mechanics gate passed; real default-path gate blocked.',
      ),
    ).toBeVisible();
    const geometry = await zoom.page.evaluate(() => ({
      width: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      dpr: devicePixelRatio,
    }));
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width);
    await q
      .getByText('Demo mechanics gate passed; real default-path gate blocked.')
      .scrollIntoViewIfNeeded();
    const session = await zoom.context.newCDPSession(zoom.page);
    const image = await session.send('Page.captureScreenshot', {
      captureBeyondViewport: false,
      fromSurface: true,
    });
    await writeFile(
      test.info().outputPath('4c-native-200.png'),
      Buffer.from(image.data, 'base64'),
    );
    await writeFile(
      test.info().outputPath('4c-native-200.json'),
      JSON.stringify(
        {
          factor: zoom.factor,
          geometry,
          limits:
            'Automated browser/axe checks, not human screen-reader/comprehension acceptance',
        },
        null,
        2,
      ),
    );
    await q.getByText('Register a demo configuration', { exact: true }).focus();
    await zoom.page.keyboard.press('Enter');
    const editor = q.getByRole('form', {
      name: 'Save demo configuration',
      exact: true,
    });
    await editor
      .getByRole('combobox', { name: 'Default review depth', exact: true })
      .selectOption('deep');
    await editor.getByLabel('Run duration cap (ms)').fill('15000');
    await editor.getByLabel('Run duration cap (ms)').focus();
    await zoom.page.keyboard.press('Tab');
    await expect(editor.getByLabel('Total simulated unit cap')).toBeFocused();
    expect(
      await zoom.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await editor.getByLabel('Run duration cap (ms)').scrollIntoViewIfNeeded();
    const budgetImage = await session.send('Page.captureScreenshot', {
      captureBeyondViewport: false,
      fromSurface: true,
    });
    await writeFile(
      test.info().outputPath('4c-deep-native-200.png'),
      Buffer.from(budgetImage.data, 'base64'),
    );
    await writeFile(
      test.info().outputPath('4c-deep-native-200.json'),
      JSON.stringify(
        {
          factor: zoom.factor,
          geometry,
          keyboard:
            'Tab from explicit duration cap to total simulated unit cap; no human screen-reader claim',
        },
        null,
        2,
      ),
    );
  } finally {
    await zoom.context.close();
  }
});

test('4C Deep default refuses implicit budget growth and retains explicit-limit correction', async ({
  page,
}) => {
  const c = await seed(page),
    x = await fixtures(page, c.id),
    p = await open(page, c.id);
  await page.setViewportSize({ width: 320, height: 844 });
  const f = await form(
    p,
    'Register a demo configuration',
    'Save demo configuration',
  );
  await f.getByLabel('Configuration title').fill('Explicit Deep bounds');
  await f
    .getByRole('combobox', { name: 'Default review depth', exact: true })
    .selectOption('deep');
  await submit(page, f, 'Save demo configuration', 'configurations', 422);
  await expect(p.getByRole('alert')).toContainText('infeasible');
  await expect(p.getByRole('alert')).toContainText('15000');
  await expect(f.getByLabel('Configuration title')).toHaveValue(
    'Explicit Deep bounds',
  );
  await expect(f.getByLabel('Run duration cap (ms)')).toHaveValue('10000');
  await expect(f.getByLabel('Total simulated unit cap')).toHaveValue('32768');
  await f.getByLabel('Run duration cap (ms)').fill('15000');
  const config = await submit(
    page,
    f,
    'Save demo configuration',
    'configurations',
  );
  expect(config.record.data.limits).toEqual({
    duration_ms: 15000,
    token_units: 32768,
    cost_microusd: 40000,
    concurrency: 2,
  });
  const report = await api(page, x.path + '/reports', {
    dataset: ref(x.dataset),
    rubric: ref(x.rubric),
    split: ref(x.split),
    configuration: ref(config),
  });
  await api(
    page,
    x.path + '/activations',
    {
      configuration: ref(config),
      report: ref(report),
      expected_active: null,
      approved: true,
    },
    'steward',
  );
  const proposed = await page.request.post(
    '/api/cases/' + c.id + '/council/teams',
    {
      headers: { Authorization: 'Bearer demo-analyst' },
      data: {
        expected_case_version: 1,
        reason: 'Inspect explicitly bounded Deep default',
      },
    },
  );
  expect(proposed.status(), await proposed.text()).toBe(201);
  const team = await proposed.json();
  expect(team.adaptive.depth).toBe('deep');
  expect(team.adaptive.rounds).toBe(3);
  expect(team.producing_configuration.limits).toEqual(
    config.record.data.limits,
  );
  expect(team.limits).toEqual(config.record.data.limits);
  expect(team.schedule.scheduled_timeout_ms).toBeLessThanOrEqual(15000);
  await expect(p.getByRole('alert')).toHaveCount(0);
  await expect(
    p.getByRole('article', { name: 'Inspected evaluation' }),
  ).toContainText(/Run duration cap\s*15000ms/);
  await page.screenshot({
    path: test.info().outputPath('4c-deep-explicit-limit.png'),
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
