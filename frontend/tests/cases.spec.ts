import {
  test,
  expect,
  type Locator,
  type Page,
  type Route,
} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 70; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

test('switching cases cancels pending audit so old events cannot appear under the new case', async ({
  page,
}) => {
  await page.goto('/?view=cases');
  await page.getByLabel('Local demo session').selectOption('steward');
  async function create(title: string) {
    await page.getByText('Create a decision case', { exact: true }).click();
    const form = page.getByRole('form', { name: 'Create case', exact: true });
    await form.getByLabel('Case title', { exact: true }).fill(title);
    await form
      .getByLabel('Decision question')
      .fill('Which option should be reviewed?');
    await form
      .getByRole('button', { name: 'Create case', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: title, exact: true }),
    ).toBeVisible();
  }
  await create(`Audit first ${test.info().project.name}`);
  let held: Route | undefined;
  await page.route('**/api/cases/*/audit', (route) => {
    held = route;
  });
  await page.getByRole('button', { name: 'Load case audit' }).click();
  await expect.poll(() => !!held).toBe(true);
  await create(`Audit second ${test.info().project.name}`);
  await expect
    .poll(() => held?.request().failure()?.errorText ?? '')
    .toMatch(/abort|failed/i);
  await held?.fulfill({
    status: 200,
    json: [
      {
        id: 'old',
        action: 'case_created',
        reason: 'Delayed old case audit',
        occurred_at: new Date().toISOString(),
        actor_id: 'old actor',
      },
    ],
  });
  await expect(page.locator('.audit-list')).toHaveCount(0);
  await expect(page.getByText('Delayed old case audit')).toHaveCount(0);
  await page.unroute('**/api/cases/*/audit');
  await page.getByRole('button', { name: 'Load case audit' }).click();
  await expect(page.locator('.audit-list')).toContainText(
    'Created decision case',
  );
  await expect(page.getByText('Delayed old case audit')).toHaveCount(0);
});

test('creates and revisits a case, links an assumption, reviews evidence and inspects scoped audit', async ({
  page,
}) => {
  const external: string[] = [];
  const errors: string[] = [];
  page.on('request', (req) => {
    if (!req.url().startsWith(String(test.info().project.use.baseURL)))
      external.push(req.url());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  const title = `Workshop ${test.info().project.name} ${Date.now()}`;
  await page.goto('/?view=cases');
  await page.getByText('Create a decision case', { exact: true }).click();
  const create = page.getByRole('form', { name: 'Create case', exact: true });
  await create.getByLabel('Case title', { exact: true }).fill(title);
  await create
    .getByLabel('Decision question')
    .fill('Should we expand this workshop?');
  await create
    .getByLabel('Options (one per line)')
    .fill('Keep the current space\nExpand the workshop');
  await create
    .getByLabel('Constraints (one per line)')
    .fill('Remain within the demo budget');
  await create
    .getByRole('button', { name: 'Create case', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/case=/);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Keep the current space', { exact: true }),
  ).toBeVisible();
  await page
    .getByText('Edit question, options and constraints', { exact: true })
    .click();
  const edit = page.getByRole('form', { name: 'Edit case', exact: true });
  await edit
    .getByLabel('Decision question')
    .fill('Which space option best fits the constraints?');
  await edit.getByLabel('Change reason').fill('Clarify the decision question');
  await edit.getByRole('button', { name: 'Save case changes' }).click();
  await expect(
    page
      .getByRole('paragraph')
      .filter({ hasText: /^Which space option best fits the constraints\?$/ }),
  ).toBeVisible();

  await page.getByText('Add a manual source', { exact: true }).click();
  const sourceForm = page.getByRole('form', {
    name: 'Add source',
    exact: true,
  });
  await sourceForm.getByLabel('Source title').fill('Owner capacity note');
  await sourceForm
    .getByLabel('Source reference (not fetched)')
    .fill('https://example.invalid/no-fetch');
  await sourceForm
    .getByLabel('Consent or permission reference')
    .fill('Owner approved this demo entry');
  await sourceForm.getByRole('button', { name: 'Save source' }).click();
  const source = page.getByRole('article', {
    name: 'Owner capacity note',
    exact: true,
  });
  await expect(source).toBeVisible();
  // Analyst may prepare extraction; only a server-authorized steward may validate/canonicalize.
  const extract = source.getByRole('form', {
    name: 'Review Owner capacity note',
    exact: true,
  });
  await extract.getByLabel('Review reason').fill('Manual source captured');
  await extract.getByRole('button', { name: 'Apply lifecycle action' }).click();
  await expect(
    source.getByText('source · extracted · v2', { exact: true }),
  ).toBeVisible();
  await expect(
    source.getByRole('form', {
      name: 'Review Owner capacity note',
      exact: true,
    }),
  ).toHaveCount(0);
  await page.getByLabel('Local demo session').selectOption('steward');
  await expect(source).toBeVisible();
  for (const target of ['validated', 'canonical']) {
    const review = source.getByRole('form', {
      name: 'Review Owner capacity note',
      exact: true,
    });
    await review.getByLabel('Lifecycle action').selectOption(target);
    await review
      .getByLabel('Review reason')
      .fill(`Steward source ${target} review`);
    await review
      .getByRole('button', { name: 'Apply lifecycle action' })
      .click();
    await expect(
      source.getByText(new RegExp(`source · ${target}`)),
    ).toBeVisible();
  }
  await expect(
    source.getByText('Not eligible for factual support'),
  ).toBeVisible();

  await page.getByText('Capture an evidence excerpt', { exact: true }).click();
  const excerptForm = page.getByRole('form', {
    name: 'Capture excerpt',
    exact: true,
  });
  await excerptForm.getByLabel('Excerpt title').fill('Capacity passage');
  await excerptForm
    .getByLabel('Excerpt text', { exact: true })
    .fill('The workshop is constrained during the demo period.');
  await excerptForm
    .getByLabel('Page, section or location')
    .fill('Page 2, capacity paragraph');
  await excerptForm.getByRole('button', { name: 'Save excerpt' }).click();
  const excerpt = page.getByRole('article', {
    name: 'Capacity passage',
    exact: true,
  });
  await expect(excerpt).toBeVisible();
  await page.getByText('Add a claim or assumption', { exact: true }).click();
  const claim = page.getByRole('form', { name: 'Add claim', exact: true });
  await claim
    .getByLabel('Claim or assumption text')
    .fill('Expansion may relieve the capacity constraint.');
  await claim
    .getByLabel('Evidence excerpts (optional for an assumption)')
    .selectOption({ label: 'Capacity passage · v1' });
  await claim.getByLabel('Classification').selectOption('factual');
  await claim.getByRole('button', { name: 'Save claim', exact: true }).click();
  await expect(claim.getByRole('alert')).toContainText('not eligible');
  await claim.getByLabel('Classification').selectOption('assumption');
  await claim.getByRole('button', { name: 'Save claim', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Assumption — not an established fact' }),
  ).toBeVisible();
  await expect(
    page.getByText('Capacity passage · linked version 1'),
  ).toBeVisible();
  for (const target of ['extracted', 'validated', 'canonical']) {
    const review = excerpt.getByRole('form', {
      name: 'Review Capacity passage',
      exact: true,
    });
    await review.getByLabel('Lifecycle action').selectOption(target);
    await review
      .getByLabel('Review reason')
      .fill(`Steward excerpt ${target} review`);
    await review
      .getByRole('button', { name: 'Apply lifecycle action' })
      .click();
    await expect(
      excerpt.getByText(new RegExp(`excerpt · ${target}`)),
    ).toBeVisible();
  }
  await page.getByRole('button', { name: 'Load case audit' }).click();
  await expect(
    page.getByText('Steward excerpt canonical review', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.audit-list')).toContainText('actor');
  await expect(page.locator('.audit-list')).toContainText(
    'validated → canonical',
  );
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/case-workflow-${test.info().project.name}.png`,
    fullPage: true,
  });
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
  await page.getByLabel('Local demo session').selectOption('viewer');
  await expect(
    page.getByText(
      'Read access. Editing requires an analyst or steward; review actions require a steward.',
    ),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Load case audit' }),
  ).toHaveCount(0);
  await expect(page.locator('.audit-list')).toHaveCount(0);
});

test('case controls support keyboard access and API failure retry', async ({
  page,
}) => {
  await page.route('**/api/cases', (route) =>
    route.fulfill({ status: 503, body: '{}' }),
  );
  await page.goto('/?view=cases');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.unroute('**/api/cases');
  // Parallel tests share the isolated API. Scope this keyboard fixture's list,
  // retaining the real authorized GET, writes/details and the70-Tab bound.
  await page.route('**/api/cases', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const response = await route.fetch();
    if (!response.ok()) return route.fulfill({ response });
    const records: { title: string }[] = await response.json();
    await route.fulfill({
      response,
      json: records.filter(
        (record) => record.title === `Keyboard ${test.info().project.name}`,
      ),
    });
  });
  await page.getByRole('button', { name: 'Retry cases' }).click();
  await expect(
    page
      .getByRole('region', { name: 'Case list', exact: true })
      .getByRole('listitem'),
  ).toHaveCount(0);
  const createSummary = page
    .locator('summary')
    .filter({ hasText: /^Create a decision case$/ });
  await tabTo(page, createSummary);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  const form = page.getByRole('form', { name: 'Create case', exact: true });
  await expect(form.getByLabel('Case title', { exact: true })).toBeFocused();
  await page.keyboard.type(`Keyboard ${test.info().project.name}`);
  await page.keyboard.press('Tab');
  await expect(form.getByLabel('Decision question')).toBeFocused();
  await page.keyboard.type('Which option should we examine?');
  await tabTo(
    page,
    form.getByRole('button', { name: 'Create case', exact: true }),
  );
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', {
      name: `Keyboard ${test.info().project.name}`,
      exact: true,
    }),
  ).toBeFocused();
  await expect(
    page.getByRole('complementary', { name: 'Missing information' }),
  ).toContainText('Define at least two options');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test('unknown or inaccessible case shows a denied state without revealing content', async ({
  page,
}) => {
  await page.goto('/?view=cases&case=00000000-0000-0000-0000-000000009999');
  await expect(page.getByRole('alert')).toContainText(
    'Case access unavailable',
  );
  await expect(
    page.getByRole('region', { name: 'Current case', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Show accessible cases' }).click();
  await expect(
    page.getByRole('heading', { name: 'Your cases', exact: true }),
  ).toBeVisible();
  await expect(page).not.toHaveURL(/case=/);
});
