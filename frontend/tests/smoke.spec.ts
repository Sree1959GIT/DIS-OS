import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('opens the seeded workspace and source details', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Clarity starts with context.',
  );
  await expect(page.getByText('Demo workspace brief')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(6);
  await expect(page.getByText('Sample restricted concern')).toHaveCount(0);
  await expect(page.getByText('Second tenant brief')).toHaveCount(0);
  await page.getByText('Demo workspace brief').click();
  await expect(page.getByText('synthetic:seed/1')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
  await page.screenshot({
    path: `test-results/workspace-${test.info().project.name}.png`,
    fullPage: true,
  });
});

test('passes automated accessibility and keyboard navigation smoke', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('Demo workspace brief')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Skip to workspace' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  const summary = page.locator('summary').first();
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('synthetic:seed/1')).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('API failure is visible and retry restores the workspace', async ({
  page,
}) => {
  await page.route('**/api/context-registry', (route) =>
    route.fulfill({ status: 503, body: '{}' }),
  );
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Workspace unavailable');
  await page.unroute('**/api/context-registry');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Demo workspace brief')).toBeVisible();
});

test('HTTP boundary rejects cross-tenant IDs and audit access', async ({
  request,
}) => {
  const headers = { Authorization: 'Bearer demo-viewer' };
  expect((await request.get('/api/workspace')).status()).toBe(401);
  expect((await request.get('/api/audit', { headers })).status()).toBe(403);
  expect(
    (
      await request.get(
        '/api/context-registry/00000000-0000-0000-0000-000000000005',
        { headers },
      )
    ).status(),
  ).toBe(404);
});
