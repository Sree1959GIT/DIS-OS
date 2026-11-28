import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { nativeZoomWindow } from './native-zoom';
import { writeFile } from 'node:fs/promises';

const question =
  'Should Meridian expand its workshop, or test demand with a smaller pilot first?';
const appearanceKey = 'dis-os-prototype-appearance';
const paths = [
  'home',
  'decisions',
  'references/meridian/1',
  'activity',
  'settings',
  ...['overview', 'evidence', 'analysis', 'compare', 'choice', 'roadmap'].map(
    (s) => `decisions/meridian/${s}`,
  ),
];
async function noOverflow(page: import('@playwright/test').Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}

test('connected exact evidence, retained drafts, divergent choice, risk review and Viewer preview make no API requests', async ({
  page,
}) => {
  const apiRequests: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/'))
      apiRequests.push(r.url());
  });
  await page.goto('/prototype.html#/home');
  await page
    .getByRole('link', { name: 'Review evidence', exact: false })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(question);
  await page.getByLabel('Choose an excerpt version').selectOption('1');
  await page
    .getByRole('button', { name: 'Link selected version', exact: true })
    .click();
  await page
    .getByRole('main')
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
    page.getByRole('main').getByRole('button', {
      name: 'Inspect saved linked version',
      exact: true,
    }),
  ).toBeFocused();
  await page
    .getByRole('link', { name: 'Continue to comparison', exact: false })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Run a small pilot', exact: true }),
  ).toHaveCount(2);
  await page
    .getByRole('link', { name: 'Review your choice', exact: false })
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
    .getByRole('link', { name: /Compare/ })
    .click();
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('link', { name: /Your choice/ })
    .click();
  await expect(page.getByLabel('Why this choice?')).toHaveValue(
    /prioritize additional room/,
  );
  await page
    .getByRole('button', { name: 'Record prototype choice', exact: true })
    .click();
  await expect(page.locator('.local-status')).toContainText(
    'recommendation has not changed',
  );
  await page
    .getByRole('link', { name: 'Review roadmap risks', exact: false })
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
  await expect(page.locator('.local-status')).toContainText(
    'No roadmap was approved',
  );
  await expect(
    page.getByText('Approval unavailable here.', { exact: true }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath('journey-roadmap.png'),
    fullPage: true,
  });
  // Global screens use the same link, choice and review state.
  await page.evaluate(() => {
    location.hash = '/references/meridian/1';
  });
  await expect(page.getByText('Saved link: v1')).toBeVisible();
  await page.evaluate(() => {
    location.hash = '/activity';
  });
  await page.getByLabel('Activity type').selectOption('Choice');
  await expect(
    page.getByText(
      'Local choice v1: Expand the workshop. Recommendation unchanged.',
    ),
  ).toBeVisible();
  await page
    .getByRole('main')
    .getByRole('link', { name: 'Meridian workshops', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Expand the workshop', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Why this choice?').fill('Unsaved fictional draft');
  await page.getByLabel('Prototype role').selectOption('viewer');
  await expect(page.locator('form')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Expand the workshop', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('link', { name: /Evidence/ })
    .click();
  await expect(
    page.getByRole('button', { name: 'Link selected version' }),
  ).toHaveCount(0);
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('link', { name: /Roadmap/ })
    .click();
  await expect(
    page.getByRole('button', { name: 'Mark risks reviewed in prototype' }),
  ).toHaveCount(0);
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('link', { name: /Your choice/ })
    .click();
  await page.getByLabel('Prototype role').selectOption('analyst');
  await expect(page.getByLabel('Why this choice?')).toHaveValue('');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(question);
  await page
    .getByRole('navigation', { name: 'Decision stages' })
    .getByRole('link', { name: /Roadmap/ })
    .click();
  await expect(
    page.getByText('No explicit choice has been recorded', { exact: false }),
  ).toBeVisible();
  expect(apiRequests).toEqual([]);
});

test('deep links, refresh, Back Forward, case isolation, filters and unknown routes', async ({
  page,
}) => {
  await page.goto('/prototype.html#/decisions/meridian/choice');
  await page.getByLabel('Expand the workshop', { exact: true }).check();
  await page
    .getByLabel('Why this choice?')
    .fill('Meridian draft remains scoped to its case.');
  await page.evaluate(() => {
    location.hash = '/decisions/harbour/choice';
  });
  await expect(page.getByLabel('Why this choice?')).toHaveValue('');
  await page.goBack();
  await expect(page.getByLabel('Why this choice?')).toHaveValue(
    'Meridian draft remains scoped to its case.',
  );
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Harbour',
  );
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Harbour',
  );
  await page.getByRole('link', { name: 'All decisions' }).click();
  await page.getByLabel('Decision status').selectOption('Needs review');
  await expect(page.locator('.decision-list article')).toHaveCount(1);
  await page.getByLabel('Find a decision').fill('no-match');
  await expect(
    page.getByText('No decisions match these filters.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Clear decision filters' }).click();
  await expect(page.locator('.decision-list article')).toHaveCount(2);
  await page.getByRole('link', { name: 'DIS-OS Home', exact: true }).click();
  await expect(page).toHaveURL(/#\/home$/);
  await page.evaluate(() => {
    location.hash = '/references/meridian/1';
  });
  await page.reload();
  await expect(page.getByRole('main')).toContainText('Historical content');
  await expect(page.getByRole('main')).toContainText(
    'Fictional capacity note v1',
  );
  await page.evaluate(() => {
    location.hash = '/unknown';
  });
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible();
});

test('System default listens to OS changes; only appearance persists, explicit themes override OS', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/prototype.html#/settings');
  await expect(page.getByLabel('System', { exact: true })).toBeChecked();
  await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'dark');
  await page.getByLabel('Light', { exact: true }).check();
  await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.getByLabel('Light', { exact: true })).toBeChecked();
  await page.getByLabel('Dark', { exact: true }).check();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({
    [appearanceKey]: 'dark',
  });
  await page.getByLabel('System', { exact: true }).check();
  await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'light');
  await page.evaluate(
    (key) => localStorage.setItem(key, 'invalid'),
    appearanceKey,
  );
  await page.reload();
  await expect(page.getByLabel('System', { exact: true })).toBeChecked();
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error('storage disabled fixture');
    };
    Storage.prototype.setItem = () => {
      throw new Error('storage disabled fixture');
    };
  });
  await page.reload();
  await expect(page.getByLabel('System', { exact: true })).toBeChecked();
  await page.getByLabel('Dark', { exact: true }).check();
  await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'dark');
  await expect(
    page.getByText(
      'Browser storage is unavailable. Appearance works for this tab only.',
    ),
  ).toBeVisible();
});

// Six-case groups exceeded the retained 30s deadline during branding verification.
// Bound independent groups to at most three screens; keep every assertion, scan and screenshot.
// Default deadline, workers and zero retries remain unchanged.
for (const theme of ['light', 'dark']) {
  for (const [group, screenPaths] of [
    ['global orientation', paths.slice(0, 3)],
    ['activity and settings', paths.slice(3, 5)],
    ['case context and analysis', paths.slice(5, 8)],
    ['case comparison and roadmap', paths.slice(8)],
  ] as const) {
    test(`${theme}: ${group} have landmarks, contrast, 320px layout and screenshots`, async ({
      page,
    }) => {
      await page.emulateMedia({
        colorScheme: theme as 'light' | 'dark',
        reducedMotion: 'reduce',
      });
      await page.goto('/prototype.html#/home');
      for (const path of screenPaths) {
        await page.evaluate((value) => {
          location.hash = `/${value}`;
        }, path);
        await expect(page).toHaveURL(new RegExp(`#/${path}$`));
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByRole('main')).toHaveCount(1);
        await page.setViewportSize({ width: 1440, height: 1000 });
        await noOverflow(page);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        );
        await page.screenshot({
          path: test
            .info()
            .outputPath(`${theme}-${path.replaceAll('/', '-')}-desktop.png`),
          fullPage: true,
        });
        await page.setViewportSize({ width: 320, height: 844 });
        await noOverflow(page);
        for (const number of await page.locator('.stage-number').all()) {
          expect(
            await number.evaluate(
              (el) =>
                el.getBoundingClientRect().height <=
                parseFloat(getComputedStyle(el).lineHeight) + 1,
            ),
          ).toBe(true);
        }
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        );
        await page.screenshot({
          path: test
            .info()
            .outputPath(`${theme}-${path.replaceAll('/', '-')}-320.png`),
          fullPage: true,
        });
      }
    });
  }
}

test('keyboard navigation, context collapse, mobile drawers, focus return, reduced motion and native 200 percent', async ({
  page,
}) => {
  await page.goto('/prototype.html#/decisions/meridian/evidence');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Skip to current task' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Hide context', exact: true }).click();
  await expect(
    page.getByRole('complementary', { name: 'Contextual decision details' }),
  ).toBeHidden();
  await expect(page.locator('.persistent-warning')).toBeVisible();
  await page.getByRole('button', { name: 'Show context', exact: true }).click();
  await expect(
    page.getByRole('complementary', { name: 'Contextual decision details' }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.getByRole('button', { name: 'Open decision context' }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('dialog', { name: 'Decision context', exact: true }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Open decision context' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Open navigation' }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('dialog', { name: 'Workspace navigation' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Open navigation' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'Settings', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(
    await page.evaluate(
      () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    ),
  ).toBe(true);
  const zoom = await nativeZoomWindow(
    `${test.info().project.use.baseURL}/prototype.html#/decisions/meridian/evidence`,
  );
  try {
    expect(zoom.factor).toBe(2);
    for (const theme of ['light', 'dark'] as const) {
      await zoom.page.evaluate(() => {
        location.hash = '/decisions/meridian/evidence';
      });
      await zoom.page.emulateMedia({ colorScheme: theme });
      await expect(zoom.page.getByRole('heading', { level: 1 })).toHaveText(
        question,
      );
      await noOverflow(zoom.page);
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
        test.info().outputPath(`${theme}-native-200.png`),
        Buffer.from(image.data, 'base64'),
      );
      await session.detach();
      for (const path of paths) {
        await zoom.page.evaluate((value) => {
          location.hash = `/${value}`;
        }, path);
        await expect(zoom.page).toHaveURL(new RegExp(`#/${path}$`));
        await expect(
          zoom.page.getByRole('heading', { level: 1 }),
        ).toBeVisible();
        await noOverflow(zoom.page);
        if (path === 'home') {
          await expect(zoom.page.getByRole('heading', { level: 1 })).toHaveText(
            'See the options. Choose with clarity.',
          );
          await expect(
            zoom.page.locator('.home-identity .brand-symbol'),
          ).toBeVisible();
          await zoom.page
            .getByRole('link', { name: 'DIS-OS Home', exact: true })
            .focus();
          await zoom.page.keyboard.press('Enter');
          await expect(zoom.page).toHaveURL(/#\/home$/);
        }
        const view = await zoom.context.newCDPSession(zoom.page);
        const capture = await view.send('Page.captureScreenshot', {
          format: 'png',
          captureBeyondViewport: false,
          fromSurface: true,
        });
        await writeFile(
          test
            .info()
            .outputPath(`${theme}-${path.replaceAll('/', '-')}-native-200.png`),
          Buffer.from(capture.data, 'base64'),
        );
        await view.detach();
      }
    }
    await writeFile(
      test.info().outputPath('native-200.json'),
      JSON.stringify(
        {
          factor: zoom.factor,
          geometry: await zoom.page.evaluate(() => ({
            width: innerWidth,
            dpr: devicePixelRatio,
            scrollWidth: document.documentElement.scrollWidth,
          })),
          notice:
            'Automated browser evidence, not human screen-reader acceptance.',
        },
        null,
        2,
      ),
    );
  } finally {
    await zoom.context.close();
  }
});
