import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from '@playwright/test';

async function prepare(page: Page, request: APIRequestContext) {
  const response = await request.post('/api/cases', {
    headers: { Authorization: 'Bearer demo-analyst' },
    data: {
      title:
        `Acceptance fixes ${test.info().title} ${test.info().project.name}`.slice(
          0,
          500,
        ),
      question: 'Which explicit fictional model applies?',
      options: ['A', 'B'],
    },
  });
  expect(response.status()).toBe(201);
  const decision = await response.json();
  await page.goto(`/?view=cases&case=${decision.id}`);
  await page
    .getByText('Calculations and quantitative inputs', { exact: true })
    .click();
  await page
    .getByText('Prepare a new quantitative scenario', { exact: true })
    .click();
  return {
    caseId: decision.id,
    form: page.getByRole('form', {
      name: 'Prepare quantitative inputs',
      exact: true,
    }),
  };
}

test('clears obsolete beta validation when changing engines and validates Monte Carlo', async ({
  page,
  request,
}) => {
  const { form, caseId } = await prepare(page, request);
  await form
    .getByRole('combobox', { name: 'Engine', exact: true })
    .selectOption('bayesian');
  await form
    .getByRole('button', { name: 'Use fictional worked example' })
    .click();
  await form
    .getByRole('combobox', { name: 'Bayesian model', exact: true })
    .selectOption('beta_binomial');
  for (const [label, value] of [
    ['Prior alpha', '0'],
    ['Prior beta', '5'],
    ['Observed successes', '0'],
    ['Observed trials', '0'],
  ])
    await form.getByLabel(label, { exact: true }).fill(value);
  await form.getByRole('checkbox', { name: /^I explicitly supply/ }).check();
  const rejected = page.waitForResponse(
    (r) =>
      r.url().includes('/quantitative-inputs') &&
      r.request().method() === 'POST',
  );
  await form.getByRole('button', { name: 'Save versioned inputs' }).click();
  expect((await rejected).status()).toBe(422);
  await expect(form.getByRole('alert')).toContainText('Beta-binomial');
  await form
    .getByRole('combobox', { name: 'Engine', exact: true })
    .selectOption('monte_carlo');
  await expect(form.getByRole('alert')).toHaveCount(0);
  await expect(
    form.getByRole('button', { name: 'Save versioned inputs' }),
  ).toBeEnabled();
  await form
    .getByRole('button', { name: 'Use fictional worked example' })
    .click();
  await form
    .getByLabel('Scenario title', { exact: true })
    .fill('Correct Monte Carlo after beta error');
  await form
    .getByLabel('Sample count (100–20000)', { exact: true })
    .fill('20001');
  await form.getByRole('button', { name: 'Save versioned inputs' }).click();
  await expect(form.getByRole('alert')).toContainText('20000');
  await expect(form.getByRole('alert')).not.toContainText('Beta-binomial');
  await form.screenshot({
    path: `test-results/fix-monte-carlo-validation-${test.info().project.name}.png`,
  });
  const history = await request.get(`/api/cases/${caseId}/calculations`, {
    headers: { Authorization: 'Bearer demo-analyst' },
  });
  expect(await history.json()).toEqual([]);
  await form
    .getByLabel('Sample count (100–20000)', { exact: true })
    .fill('100');
  await form.getByRole('button', { name: 'Save versioned inputs' }).click();
  await expect(
    page.getByRole('heading', {
      name: 'Correct Monte Carlo after beta error · input v1',
      exact: true,
    }),
  ).toBeVisible();
  await expect(form.getByRole('alert')).toHaveCount(0);
  await page
    .getByLabel('Calculation run reason')
    .fill('Valid explicit simulation after model change');
  await page.getByRole('button', { name: 'Run selected version' }).click();
  await expect(
    page.getByRole('heading', {
      name: 'Illustrative calculation result',
      exact: true,
    }),
  ).toBeFocused();
  await page
    .getByRole('region', { name: 'Retained calculation result', exact: true })
    .screenshot({
      path: `test-results/fix-valid-after-switch-${test.info().project.name}.png`,
    });
});

for (const previousStatus of [201, 422]) {
  test(`ignores a late ${previousStatus} response after an engine switch without clearing a newer submission`, async ({
    page,
    request,
  }) => {
    const { form } = await prepare(page, request);
    let releaseOld!: () => void;
    let releaseNew!: () => void;
    let oldReady!: () => void;
    let newReady!: () => void;
    let oldDone!: () => void;
    const oldGate = new Promise<void>((resolve) => {
      releaseOld = resolve;
    });
    const newGate = new Promise<void>((resolve) => {
      releaseNew = resolve;
    });
    const firstReady = new Promise<void>((resolve) => {
      oldReady = resolve;
    });
    const secondReady = new Promise<void>((resolve) => {
      newReady = resolve;
    });
    const firstDone = new Promise<void>((resolve) => {
      oldDone = resolve;
    });
    let index = 0;
    await page.route('**/api/cases/*/quantitative-inputs', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      const current = ++index;
      const response = await route.fetch();
      if (current === 1) {
        expect(response.status()).toBe(previousStatus);
        oldReady();
        await oldGate;
        try {
          await route.fulfill({ response });
        } finally {
          oldDone();
        }
      } else {
        expect(response.status()).toBe(201);
        newReady();
        await newGate;
        await route.fulfill({ response });
      }
    });
    try {
      await form
        .getByRole('combobox', { name: 'Engine', exact: true })
        .selectOption('bayesian');
      await form
        .getByRole('button', { name: 'Use fictional worked example' })
        .click();
      await form
        .getByRole('combobox', { name: 'Bayesian model', exact: true })
        .selectOption('beta_binomial');
      for (const [label, value] of [
        ['Prior alpha', previousStatus === 201 ? '2' : '0'],
        ['Prior beta', '5'],
        ['Observed successes', '0'],
        ['Observed trials', '0'],
      ])
        await form.getByLabel(label, { exact: true }).fill(value);
      await form
        .getByLabel('Scenario title', { exact: true })
        .fill('Obsolete Bayesian request');
      await form
        .getByRole('checkbox', { name: /^I explicitly supply/ })
        .check();
      await form.getByRole('button', { name: 'Save versioned inputs' }).click();
      await firstReady;
      await expect(
        form.getByRole('button', { name: 'Saving inputs…', exact: true }),
      ).toBeDisabled();
      await form
        .getByRole('combobox', { name: 'Engine', exact: true })
        .selectOption('monte_carlo');
      await expect(
        form.getByRole('button', {
          name: 'Save versioned inputs',
          exact: true,
        }),
      ).toBeEnabled();
      await form
        .getByRole('button', { name: 'Use fictional worked example' })
        .click();
      await form
        .getByLabel('Scenario title', { exact: true })
        .fill('Current Monte Carlo request');
      await form.getByRole('button', { name: 'Save versioned inputs' }).click();
      await secondReady;
      releaseOld();
      await firstDone;
      await expect(form.getByRole('alert')).toHaveCount(0);
      await expect(
        form.getByRole('button', { name: 'Saving inputs…', exact: true }),
      ).toBeDisabled();
      await expect(
        page.getByRole('heading', {
          name: 'Obsolete Bayesian request · input v1',
          exact: true,
        }),
      ).toHaveCount(0);
      releaseNew();
      await expect(
        page.getByRole('heading', {
          name: 'Current Monte Carlo request · input v1',
          exact: true,
        }),
      ).toBeVisible();
      await expect(form.getByRole('alert')).toHaveCount(0);
      await expect(
        form.getByRole('button', {
          name: 'Save versioned inputs',
          exact: true,
        }),
      ).toBeEnabled();
      await form.screenshot({
        path: `test-results/fix-late-${previousStatus}-${test.info().project.name}.png`,
      });
    } finally {
      releaseOld();
      releaseNew();
    }
  });
}

test('shows corrected attainable support and preserves an earlier result after an input revision', async ({
  page,
  request,
}) => {
  const { form, caseId } = await prepare(page, request);
  await form
    .getByRole('combobox', { name: 'Engine', exact: true })
    .selectOption('monte_carlo');
  await form
    .getByRole('button', { name: 'Use fictional worked example' })
    .click();
  await form
    .getByLabel('Scenario title', { exact: true })
    .fill('Bernoulli boundary support');
  await form
    .getByLabel('Sample count (100–20000)', { exact: true })
    .fill('100');
  await form.getByLabel('Seed (0–4294967295)', { exact: true }).fill('0');
  await form
    .getByRole('combobox', { name: 'Variable 1 distribution', exact: true })
    .selectOption('bernoulli');
  await form
    .getByLabel('Variable 1 high-outcome probability (0–1)', { exact: true })
    .fill('0');
  await form.getByRole('checkbox', { name: /^I explicitly supply/ }).check();
  await form.getByRole('button', { name: 'Save versioned inputs' }).click();
  await expect(
    page.getByRole('heading', {
      name: 'Bernoulli boundary support · input v1',
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByLabel('Calculation run reason')
    .fill('Only low0 is attainable');
  let response = page.waitForResponse(
    (r) => r.url().endsWith('/calculations') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Run selected version' }).click();
  const first = await (await response).json();
  const result = page.getByRole('region', {
    name: 'Retained calculation result',
    exact: true,
  });
  await expect(
    result.getByRole('heading', {
      name: 'Illustrative calculation result',
      exact: true,
    }),
  ).toBeFocused();
  const support = (name: string) =>
    result
      .locator('.quant-metrics > div')
      .filter({ has: page.getByText(name, { exact: true }) });
  await expect(support('Model support minimum')).toContainText('0.00');
  await expect(support('Model support maximum')).toContainText('0.00');
  expect(first.output.metrics[5].value).toBe('0.000000');
  expect(first.reproducibility.engine_version).toBe('1.1');
  await result
    .getByText('Exact assumptions and reproducible lineage', { exact: true })
    .click();
  await expect(result).toContainText('monte_carlo-1.1');
  await result.screenshot({
    path: `test-results/fix-support-zero-${test.info().project.name}.png`,
  });
  await page
    .getByText('Revise quantitative assumptions', { exact: true })
    .click();
  const revision = page.getByRole('form', {
    name: 'Revise quantitative inputs',
    exact: true,
  });
  await revision
    .getByLabel('Variable 1 high-outcome probability (0–1)', { exact: true })
    .fill('1');
  await revision
    .getByLabel('Variable 1 coefficient', { exact: true })
    .fill('-2');
  await revision
    .getByLabel('Input revision reason')
    .fill('Only high100, with explicit coefficient−2');
  await revision
    .getByRole('checkbox', { name: /^I explicitly supply/ })
    .check();
  await revision
    .getByRole('button', { name: 'Save new input revision' })
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'Bernoulli boundary support · input v2',
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByLabel('Calculation run reason')
    .fill('Only −200 is attainable');
  response = page.waitForResponse(
    (r) => r.url().endsWith('/calculations') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Run selected version' }).click();
  const second = await (await response).json();
  await expect(
    result.getByRole('heading', {
      name: 'Illustrative calculation result',
      exact: true,
    }),
  ).toBeFocused();
  expect(
    second.output.metrics.slice(4).map((m: { value: string }) => m.value),
  ).toEqual(['-200.000000', '-200.000000']);
  await result
    .getByText('Exact assumptions and reproducible lineage', { exact: true })
    .click();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await result.screenshot({
    path: `test-results/fix-support-one-negative-${test.info().project.name}.png`,
  });
  const reread = await request.get(
    `/api/cases/${caseId}/calculations/${first.id}`,
    { headers: { Authorization: 'Bearer demo-viewer' } },
  );
  expect(await reread.json()).toEqual(first);
  await page
    .getByRole('button', {
      name: 'Open calculation 1: Bernoulli boundary support · input v1',
      exact: true,
    })
    .click();
  await expect(result).toContainText('input v1');
  await expect(support('Model support maximum')).toContainText('0.00');
  await page.reload();
  await expect(result).toContainText('input v1');
});
