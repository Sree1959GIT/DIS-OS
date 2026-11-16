import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { fictionalExample } from '../src/QuantitativeEditor';
import { nativeZoomWindow } from './native-zoom';
import { writeFile } from 'node:fs/promises';

async function createCase(page: Page, title: string) {
  await page.goto('/?view=cases');
  await page.getByText('Create a decision case', { exact: true }).click();
  const form = page.getByRole('form', { name: 'Create case', exact: true });
  await form.getByLabel('Case title', { exact: true }).fill(title);
  await form
    .getByLabel('Decision question')
    .fill('Which fictional option should be compared?');
  await form.getByLabel('Options (one per line)').fill('A\nB');
  await form
    .getByLabel('Constraints (one per line)')
    .fill('Use explicit fictional inputs only');
  await form.getByRole('button', { name: 'Create case', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible();
}

for (const [engine, metric, expected] of [
  ['weighted', 'B', '72.000000'],
  ['decision_tree', 'Expected monetary value', '15.00'],
  ['monte_carlo', 'Model support maximum', '100.00'],
  ['bayesian', 'Posterior probability', '0.666667'],
] as const) {
  test(`creates, runs and revisits ${engine} with explicit assumptions`, async ({
    page,
  }) => {
    await createCase(page, `${engine} ${test.info().project.name}`);
    await page
      .getByText('Calculations and quantitative inputs', { exact: true })
      .click();
    await page
      .getByText('Prepare a new quantitative scenario', { exact: true })
      .click();
    const form = page.getByRole('form', {
      name: 'Prepare quantitative inputs',
      exact: true,
    });
    await form
      .getByRole('combobox', { name: 'Engine', exact: true })
      .selectOption(engine);
    await form
      .getByRole('button', { name: 'Use fictional worked example' })
      .click();
    await page.setViewportSize({ width: 320, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await form
      .getByRole('checkbox', {
        name: 'I explicitly supply these illustrative assumptions; a calculation does not establish real-world facts.',
      })
      .check();
    if (engine === 'weighted') {
      await form.getByLabel('Criterion 1 weight (0–1)').fill('0.5');
      await form.getByRole('button', { name: 'Save versioned inputs' }).click();
      await expect(form.getByRole('alert')).toContainText('sum exactly to 1');
      await form.getByLabel('Criterion 1 weight (0–1)').fill('0.6');
    }
    await form.getByRole('button', { name: 'Save versioned inputs' }).click();
    const selected = page.getByRole('region', {
      name: 'Selected quantitative inputs',
      exact: true,
    });
    await expect(
      selected.getByRole('heading', {
        name: `Fictional ${engine} example · input v1`,
        exact: true,
      }),
    ).toBeVisible();
    await selected
      .getByLabel('Calculation run reason')
      .fill('Explore this explicit fictional worked example');
    await selected
      .getByRole('button', { name: 'Run selected version' })
      .click();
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
    await expect(
      result
        .locator('.quant-metrics > div')
        .filter({ has: page.getByText(metric, { exact: true }) }),
    ).toContainText(expected);
    await expect(result).toContainText('not a real-world fact');
    await expect(
      result.getByRole('heading', {
        name: 'What would change this',
        exact: true,
      }),
    ).toBeVisible();
    if (engine === 'monte_carlo') {
      await result
        .getByText('Exact assumptions and reproducible lineage', {
          exact: true,
        })
        .click();
      await expect(result).toContainText('42 / 1000');
      await expect(result).toContainText('MT19937');
      await expect(result).toContainText('nearest-rank');
    }
    await page.reload();
    await expect(
      result.getByRole('heading', { name: 'Illustrative calculation result' }),
    ).toBeVisible();
    await expect(result).toContainText('input v1');
    await page.getByLabel('Local demo session').selectOption('viewer');
    await expect(result).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Run selected version' }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('form', {
        name: 'Prepare quantitative inputs',
        exact: true,
      }),
    ).toHaveCount(0);
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.setViewportSize({ width: 320, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await result.screenshot({
      path: `test-results/calculation-${engine}-${test.info().project.name}.png`,
    });
  });
}

test('retains a prior calculation while revising inputs and inspecting exact evidence', async ({
  page,
  request,
}) => {
  const headers = { Authorization: 'Bearer demo-analyst' };
  const decision = await request.post('/api/cases', {
    headers,
    data: {
      title: `Retained calculation ${test.info().project.name}`,
      question: 'Compare fictional scenarios',
      options: ['A', 'B'],
      constraints: [],
    },
  });
  const caseId = (await decision.json()).id;
  const base = `/api/cases/${caseId}`;
  const sourceResponse = await request.post(`${base}/sources`, {
    headers,
    data: {
      title: 'Fictional numeric note',
      reference: 'synthetic:calculation-lineage/note',
      kind: 'synthetic',
      consent_reference: 'Fictional acceptance',
      review_at: new Date(Date.now() + 7 * 86400000).toISOString(),
      expires_at: new Date(Date.now() + 30 * 86400000).toISOString(),
    },
  });
  expect(sourceResponse.status()).toBe(201);
  const source = (await sourceResponse.json()).record;
  const excerptResponse = await request.post(`${base}/excerpts`, {
    headers,
    data: {
      title: 'Fictional numeric passage',
      excerpt: 'Original retained calculation evidence.',
      locator: 'Fictional section 1',
      source_record: { record_id: source.id, version: 1 },
    },
  });
  expect(excerptResponse.status()).toBe(201);
  const excerpt = (await excerptResponse.json()).record;
  const inputResponse = await request.post(`${base}/quantitative-inputs`, {
    headers,
    data: {
      title: 'Retained weighted inputs',
      assumption_statement: 'All numbers are explicit fictional assumptions.',
      assumptions_acknowledged: true,
      specification: fictionalExample('weighted'),
      evidence: [{ record_id: excerpt.id, version: 1 }],
    },
  });
  expect(inputResponse.status()).toBe(201);
  const input = await inputResponse.json();
  const run = await request.post(`${base}/calculations`, {
    headers,
    data: {
      input: { record_id: input.id, version: 1 },
      reason: 'Retain original scenario',
    },
  });
  expect(run.status()).toBe(201);
  const calculation = await run.json();
  // Change the current excerpt without altering the calculation's retained snapshot.
  const reviseExcerpt = await request.put(`${base}/memory/${excerpt.id}`, {
    headers,
    data: {
      expected_version: 1,
      reason: 'Distinct current content',
      title: excerpt.title,
      excerpt: 'Revised current evidence.',
      locator: 'Fictional section 2',
    },
  });
  expect(reviseExcerpt.status()).toBe(200);
  await page.goto(`/?view=cases&case=${caseId}&calculation=${calculation.id}`);
  const selected = page.getByRole('region', {
    name: 'Selected quantitative inputs',
    exact: true,
  });
  await selected
    .getByText('Revise quantitative assumptions', { exact: true })
    .click();
  const editor = page.getByRole('form', {
    name: 'Revise quantitative inputs',
    exact: true,
  });
  await editor.getByLabel('Score A / Value (0–100)').fill('100');
  await editor
    .getByLabel('Input revision reason')
    .fill('New explicit rating for A');
  await editor
    .getByRole('checkbox', {
      name: 'I explicitly supply these illustrative assumptions; a calculation does not establish real-world facts.',
    })
    .check();
  await editor.getByRole('button', { name: 'Save new input revision' }).click();
  await expect(
    selected.getByRole('heading', {
      name: 'Retained weighted inputs · input v2',
      exact: true,
    }),
  ).toBeVisible();
  await selected.getByLabel('Calculation run reason').fill('Run revised v2');
  await selected.getByRole('button', { name: 'Run selected version' }).click();
  const result = page.getByRole('region', {
    name: 'Retained calculation result',
    exact: true,
  });
  await expect(
    result
      .locator('.quant-metrics > div')
      .filter({ has: page.getByText('A', { exact: true }) }),
  ).toContainText('80.000000');
  await page
    .getByRole('button', {
      name: 'Open calculation 1: Retained weighted inputs · input v1',
      exact: true,
    })
    .click();
  await expect(
    result
      .locator('.quant-metrics > div')
      .filter({ has: page.getByText('B', { exact: true }) }),
  ).toContainText('72.000000');
  await result
    .getByText('Exact assumptions and reproducible lineage', { exact: true })
    .click();
  await result
    .getByRole('button', {
      name: 'Inspect Fictional numeric passage · linked v1',
      exact: true,
    })
    .click();
  const history = page.getByRole('region', {
    name: 'Fictional numeric passage linked v1 inspection',
    exact: true,
  });
  await expect(history).toContainText(
    'Original retained calculation evidence.',
  );
  await expect(history).not.toContainText('Revised current evidence.');
  await expect(history).toContainText('Current excerpt version: 2');
  await expect(history).toContainText('does not change the saved link');
  await expect(history).not.toContainText('claim link');
  await history.screenshot({
    path: `test-results/calculation-evidence-history-${test.info().project.name}.png`,
  });
  await page.reload();
  await expect(result).toContainText('input v1');
});

test('runs exact quantitative inputs using keyboard at native 200% zoom', async ({
  request,
}) => {
  const headers = { Authorization: 'Bearer demo-analyst' };
  const response = await request.post('/api/cases', {
    headers,
    data: {
      title: `Quantitative zoom ${test.info().project.name}`,
      question: 'Compare explicit fictional ratings',
      options: ['A', 'B'],
    },
  });
  expect(response.status()).toBe(201);
  const decision = await response.json();
  const inputResponse = await request.post(
    `/api/cases/${decision.id}/quantitative-inputs`,
    {
      headers,
      data: {
        title: 'Zoom weighted inputs',
        assumption_statement: 'Explicit fictional numeric assumptions.',
        assumptions_acknowledged: true,
        specification: fictionalExample('weighted'),
        evidence: [],
      },
    },
  );
  expect(inputResponse.status()).toBe(201);
  const input = await inputResponse.json();
  const initial = await request.post(`/api/cases/${decision.id}/calculations`, {
    headers,
    data: {
      input: { record_id: input.id, version: 1 },
      reason: 'Initial fictional zoom fixture',
    },
  });
  expect(initial.status()).toBe(201);
  const calculation = await initial.json();
  const { context, page, factor } = await nativeZoomWindow(
    `${test.info().project.use.baseURL}/?view=cases&case=${decision.id}&calculation=${calculation.id}`,
  );
  try {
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
    const reason = page.getByLabel('Calculation run reason');
    await page.keyboard.press('Shift+Tab');
    await expect(
      page.getByRole('button', { name: 'Run selected version' }),
    ).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(reason).toBeFocused();
    await page.keyboard.type('Keyboard rerun at native 200 percent');
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'Run selected version' }),
    ).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
      result.getByRole('heading', {
        name: 'Illustrative calculation result',
        exact: true,
      }),
    ).toBeFocused();
    await expect(
      page.getByRole('button', {
        name: 'Open calculation 2: Zoom weighted inputs · input v1',
        exact: true,
      }),
    ).toBeVisible();
    const metrics = await page.evaluate(() => ({
      innerWidth,
      innerHeight,
      dpr: devicePixelRatio,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(metrics.dpr).toBe(2);
    expect(metrics.scrollWidth).toBe(metrics.innerWidth);
    const heading = result.getByRole('heading', {
      name: 'Illustrative calculation result',
      exact: true,
    });
    expect(
      await heading.evaluate((el) => getComputedStyle(el).outlineWidth),
    ).toBe('3px');
    const cdp = await context.newCDPSession(page);
    const capture = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
      fromSurface: true,
    });
    await writeFile(
      `test-results/calculation-native-200-${test.info().project.name}.png`,
      Buffer.from(capture.data, 'base64'),
    );
    await writeFile(
      `test-results/calculation-native-200-${test.info().project.name}.json`,
      JSON.stringify({ factor, ...metrics }, null, 2),
    );
  } finally {
    await context.close();
  }
});
