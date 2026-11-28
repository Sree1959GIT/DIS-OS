import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { nativeZoomWindow } from './native-zoom';
import { writeFile } from 'node:fs/promises';

test('isolated prototype links exact history, retains drafts and records a divergent local choice without API access', async ({
  page,
}) => {
  const apiRequests: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/'))
      apiRequests.push(r.url());
  });
  await page.goto('/prototype.html');
  await page
    .getByRole('button', { name: 'Review evidence', exact: true })
    .click();
  await page.getByLabel('Choose an excerpt version').selectOption('1');
  await page
    .getByRole('button', { name: 'Link selected version', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Inspect saved linked version', exact: true })
    .click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Historical content');
  await expect(dialog).toContainText('Fictional capacity note v1');
  await expect(dialog).toContainText(
    'subject to an owner checking availability',
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', {
      name: 'Inspect saved linked version',
      exact: true,
    }),
  ).toBeFocused();
  await page
    .getByRole('button', { name: 'Continue to comparison', exact: false })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Run a small pilot', exact: true }),
  ).toHaveCount(2);
  await page
    .getByRole('button', { name: 'Review your choice', exact: false })
    .click();
  await page.getByLabel('Expand the workshop', { exact: true }).check();
  await page
    .getByRole('button', { name: 'Record prototype choice', exact: true })
    .click();
  await expect(page.getByRole('alert')).toContainText('Your draft is retained');
  await expect(
    page.getByLabel('Expand the workshop', { exact: true }),
  ).toBeChecked();
  await page
    .getByLabel('Why this choice?')
    .fill(
      'Fictional preference: prioritize additional room, pending the capacity check.',
    );
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('button', { name: /Compare options/ })
    .click();
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('button', { name: /Your choice/ })
    .click();
  await expect(page.getByLabel('Why this choice?')).toHaveValue(
    /prioritize additional room/,
  );
  await page
    .getByRole('button', { name: 'Record prototype choice', exact: true })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'recommendation has not changed',
  );
  await page
    .getByRole('button', { name: 'Review roadmap risks', exact: false })
    .click();
  await expect(
    page.getByText('Expansion introduces a larger commitment', {
      exact: false,
    }),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: 'Mark risks reviewed in prototype',
      exact: true,
    })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'No roadmap was approved',
  );
  await expect(
    page.getByText('Approval unavailable here.', { exact: true }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath('prototype-roadmap.png'),
    fullPage: true,
  });
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('button', { name: /Your choice/ })
    .click();
  await page
    .getByLabel('Why this choice?')
    .fill('Unsaved private-looking fixture draft');
  await page.getByLabel('Prototype role').selectOption('viewer');
  await expect(page.locator('form')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Expand the workshop', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Prototype role').selectOption('analyst');
  await expect(page.getByLabel('Why this choice?')).toHaveValue('');
  await page.reload();
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('button', { name: /Roadmap review/ })
    .click();
  await expect(
    page.getByText('No explicit choice has been recorded', { exact: false }),
  ).toBeVisible();
  expect(apiRequests).toEqual([]);
});

test('both prototype alternatives support keyboard,320px,reduced motion,axe and native200% without human acceptance claims', async ({
  page,
}) => {
  for (const direction of ['editorial', 'analytical']) {
    await page.goto(`/prototype.html?direction=${direction}`);
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('link', { name: 'Skip to current task' }),
    ).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({
      path: test.info().outputPath(`prototype-${direction}-desktop.png`),
      fullPage: true,
    });
    await page.setViewportSize({ width: 320, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    for (const number of await page.locator('.stage-number').all()) {
      expect(
        await number.evaluate(
          (el) =>
            el.getBoundingClientRect().height <=
            parseFloat(getComputedStyle(el).lineHeight) + 1,
        ),
      ).toBe(true);
    }
    await page.screenshot({
      path: test.info().outputPath(`prototype-${direction}-320.png`),
      fullPage: true,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(
      await page.evaluate(
        () => matchMedia('(prefers-reduced-motion: reduce)').matches,
      ),
    ).toBe(true);
    const scan = await new AxeBuilder({ page }).analyze();
    expect(scan.violations).toEqual([]);
  }
  const zoom = await nativeZoomWindow(
    `${test.info().project.use.baseURL}/prototype.html`,
  );
  try {
    await expect(
      zoom.page.getByRole('heading', { name: 'Make room for the next step.' }),
    ).toBeVisible();
    expect(
      await zoom.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await zoom.page
      .getByRole('button', { name: 'Review evidence', exact: true })
      .focus();
    await zoom.page.keyboard.press('Enter');
    await zoom.page
      .getByRole('button', { name: 'Inspect historical v1', exact: true })
      .focus();
    await zoom.page.keyboard.press('Enter');
    await expect(zoom.page.getByRole('dialog')).toContainText(
      'Historical content',
    );
    await zoom.page.keyboard.press('Escape');
    await expect(
      zoom.page.getByRole('button', {
        name: 'Inspect historical v1',
        exact: true,
      }),
    ).toBeFocused();
    const session = await zoom.context.newCDPSession(zoom.page);
    const image = await session.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
      fromSurface: true,
    });
    await writeFile(
      test.info().outputPath('prototype-native-200.png'),
      Buffer.from(image.data, 'base64'),
    );
    await writeFile(
      test.info().outputPath('prototype-native-200.json'),
      JSON.stringify(
        {
          factor: zoom.factor,
          geometry: await zoom.page.evaluate(() => ({
            width: innerWidth,
            dpr: devicePixelRatio,
            scrollWidth: document.documentElement.scrollWidth,
          })),
          notice:
            'Automated browser check; human screen-reader/comprehension acceptance remains unverified.',
        },
        null,
        2,
      ),
    );
  } finally {
    await zoom.context.close();
  }
});
