import {
  test,
  expect,
  chromium,
  type Page,
  type Locator,
  type APIRequestContext,
} from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { beginPhases, markPhase, finishPhases } from './phase-timing';

test.beforeEach(() => beginPhases());
test.afterEach(() => finishPhases());

import AxeBuilder from '@axe-core/playwright';

async function tabTo(page: Page, target: Locator) {
  await page.bringToFront();
  // Start within the selected case, after the independently growing case list.
  // Anchor only when nothing in the document owns focus. Later calls continue
  // from the exact control/panel reached by the preceding keyboard action.
  if (await page.evaluate(() => document.activeElement === document.body))
    await page
      .getByRole('button', { name: 'Reload case', exact: true })
      .focus();
  await test.info().attach('keyboard-page-state', {
    body: JSON.stringify(
      await page.evaluate(() => ({
        focused: document.hasFocus(),
        activeTag: document.activeElement?.tagName,
        caseButtons: document
          .querySelector('section[aria-label="Case list"]')
          ?.querySelectorAll('button').length,
      })),
    ),
    contentType: 'application/json',
  });
  for (let i = 0; i < 120; i++) {
    // Keep input on this page while parallel workers open native-zoom windows.
    // Traversal still uses real Tab keys and the original 120-key bound.
    await page.bringToFront();
    await expect
      .poll(() => page.evaluate(() => document.hasFocus()))
      .toBe(true);
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

type ZoomAPI = {
  tabs: {
    query: (query: object) => Promise<{ id: number; url?: string }[]>;
    setZoom: (id: number, factor: number) => Promise<void>;
    getZoom: (id: number) => Promise<number>;
  };
};

async function inspectAtNativeZoom(url: string) {
  const extension = test.info().outputPath('zoom-extension');
  await mkdir(extension, { recursive: true });
  await writeFile(
    `${extension}/manifest.json`,
    JSON.stringify({
      manifest_version: 3,
      name: 'Local acceptance zoom',
      version: '1.0',
      permissions: ['tabs'],
      background: { service_worker: 'worker.js' },
    }),
  );
  await writeFile(
    `${extension}/worker.js`,
    'chrome.runtime.onInstalled.addListener(() => {});',
  );
  const context = await chromium.launchPersistentContext(
    test.info().outputPath('zoom-profile'),
    {
      headless: true,
      executablePath: chromium.executablePath(),
      // Explicitly override inherited iPhone options: native browser zoom uses
      // a desktop window; the caller separately checks the mobile/narrow page.
      isMobile: false,
      hasTouch: false,
      deviceScaleFactor: 1,
      viewport: { width: 1280, height: 900 },
      args: [
        `--disable-extensions-except=${extension}`,
        `--load-extension=${extension}`,
      ],
    },
  );
  try {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    const page = context.pages()[0];
    await page.goto(url);
    await page.getByLabel('Local demo session').selectOption('viewer');
    const zoom = await worker.evaluate(async () => {
      const chrome = (globalThis as unknown as { chrome: ZoomAPI }).chrome;
      const tab = (await chrome.tabs.query({})).find((t) =>
        t.url?.startsWith('http://127.0.0.1:'),
      );
      if (!tab) throw new Error('Acceptance tab not found');
      await chrome.tabs.setZoom(tab.id, 2);
      return chrome.tabs.getZoom(tab.id);
    });
    expect(zoom).toBe(2);
    await expect.poll(() => page.evaluate(() => innerWidth)).toBe(640);
    const inspect = page.getByRole('button', {
      name: 'Inspect Retained studio passage · linked v1',
      exact: true,
    });
    await tabTo(page, inspect);
    await page.keyboard.press('Enter');
    const history = page.getByRole('region', {
      name: 'Retained studio passage linked v1 inspection',
      exact: true,
    });
    await expect(history).toBeFocused();
    await expect(history).toContainText(
      'Original fictional excerpt captured at v1.',
    );
    await expect(history).toContainText('Historical; current source version 5');
    const metrics = await page.evaluate(() => ({
      innerWidth,
      innerHeight,
      dpr: devicePixelRatio,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
    expect(metrics.dpr).toBe(2);
    expect(
      await history.evaluate((el) => getComputedStyle(el).outlineWidth),
    ).toBe('3px');
    const cdp = await context.newCDPSession(page);
    const screenshot = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
      fromSurface: true,
    });
    await writeFile(
      `test-results/history-native-200-${test.info().project.name}.png`,
      Buffer.from(screenshot.data, 'base64'),
    );
    await writeFile(
      `test-results/history-native-200-${test.info().project.name}.json`,
      JSON.stringify(
        { zoom, browser: context.browser()?.version(), ...metrics },
        null,
        2,
      ),
    );
    await tabTo(
      page,
      history.getByRole('button', { name: 'Close evidence inspection' }),
    );
    await page.keyboard.press('Enter');
    await expect(inspect).toBeFocused();
    await page.getByLabel('Local demo session').selectOption('steward');
    await page.getByText('Revise claim or assumption', { exact: true }).click();
    const edit = page.getByRole('form', { name: 'Revise claim', exact: true });
    const picker = edit.getByLabel(
      'Evidence excerpts (optional for an assumption)',
    );
    await expect(picker.locator('option:checked')).toHaveText(
      'Retained studio passage · v1 · historical saved link',
    );
    await tabTo(
      page,
      edit.getByRole('textbox', {
        name: 'Claim or assumption text',
        exact: true,
      }),
    );
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('Wording revised at native 200 percent zoom.');
    await tabTo(page, edit.getByLabel('Change reason'));
    await page.keyboard.type('Wording only at native zoom; preserve v1');
    await tabTo(
      page,
      edit.getByRole('button', { name: 'Save claim revision' }),
    );
    await page.keyboard.press('Enter');
    await expect(
      page.getByText('Retained studio passage · linked version 1', {
        exact: true,
      }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByText('Retained studio passage · linked version 1', {
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
}

async function historyFixture(
  request: APIRequestContext,
  reference = 'synthetic:zoom/retained-source',
) {
  const headers = { Authorization: 'Bearer demo-steward' };
  const post = async (path: string, data: object) => {
    const response = await request.post(path, { headers, data });
    expect(response.ok()).toBe(true);
    return response.json();
  };
  const decision = await post('/api/cases', {
    title: `Zoom ${test.info().project.name}`,
    question: 'Which fictional option?',
  });
  const base = `/api/cases/${decision.id}`;
  let source = await post(`${base}/sources`, {
    title: 'Synthetic retained source',
    reference,
    kind: 'synthetic',
    consent_reference: 'Fictional zoom acceptance',
    review_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    expires_at: new Date(Date.now() + 30 * 86400000).toISOString(),
  });
  const advance = async (
    record: { id: string; version: number },
    target: string,
  ) =>
    post(`${base}/memory/${record.id}/transitions`, {
      expected_version: record.version,
      target,
      reason: `Fictional ${target} fixture review`,
    });
  for (const target of ['extracted', 'validated', 'canonical'])
    source = await advance(source.record, target);
  let excerpt = await post(`${base}/excerpts`, {
    title: 'Retained studio passage',
    excerpt: 'Original fictional excerpt captured at v1.',
    locator: 'Fictional section 1',
    source_record: { record_id: source.record.id, version: 4 },
  });
  await post(`${base}/claims`, {
    text: 'Fictional zoom assumption',
    kind: 'assumption',
    evidence: [{ record_id: excerpt.record.id, version: 1 }],
  });
  excerpt = await reviseExcerptFixture(
    request,
    `${base}/memory/${excerpt.record.id}`,
    headers,
  );
  for (const target of ['extracted', 'validated'])
    excerpt = await advance(excerpt.record, target);
  expect(excerpt.record.version).toBe(4);
  await advance(source.record, 'retired');
  return `${test.info().project.use.baseURL}/?view=cases&case=${decision.id}`;
}

test('inspects exact history and preserves links with keyboard operation at native 200% zoom', async ({
  request,
}) => {
  const url = await historyFixture(request);
  markPhase('real API historical prerequisite');
  await inspectAtNativeZoom(url);
  markPhase('native zoom exact historical browser journey');
});

async function reviseExcerptFixture(
  request: APIRequestContext,
  path: string,
  headers: Record<string, string>,
) {
  const response = await request.put(path, {
    headers,
    data: {
      expected_version: 1,
      reason: 'Distinct historical content fixture',
      title: 'Retained studio passage',
      excerpt: 'Revised fictional excerpt visible only in later versions.',
      locator: 'Fictional section 2',
    },
  });
  expect(response.ok()).toBe(true);
  return response.json();
}

test('manual synthetic source review, excerpt revisions and captured-source retirement', async ({
  page,
}) => {
  const title = `Historical acceptance ${test.info().project.name}`;
  await page.goto('/?view=cases');
  await page.getByText('Create a decision case', { exact: true }).click();
  const create = page.getByRole('form', { name: 'Create case', exact: true });
  await create.getByLabel('Case title', { exact: true }).fill(title);
  await create
    .getByLabel('Decision question')
    .fill('Which fictional studio option should we compare?');
  await create
    .getByLabel('Options (one per line)')
    .fill('Keep the studio\nUse a second studio');
  await create
    .getByLabel('Constraints (one per line)')
    .fill('Fictional data only');
  await create
    .getByRole('button', { name: 'Create case', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible();
  await page.getByText('Add a manual source', { exact: true }).click();
  const sourceForm = page.getByRole('form', {
    name: 'Add source',
    exact: true,
  });
  await sourceForm.getByLabel('Source title').fill('Synthetic retained source');
  await sourceForm
    .getByLabel('Source reference (not fetched)')
    .fill('synthetic:acceptance/retained-source');
  await sourceForm.getByLabel('Source origin').selectOption('synthetic');
  await sourceForm
    .getByLabel('Consent or permission reference')
    .fill('Fictional local acceptance');
  await sourceForm.getByRole('button', { name: 'Save source' }).click();
  // Finish the visible save/refresh before changing identity: otherwise the
  // new session can read the case before the source commit has completed.
  await expect(sourceForm.getByRole('status')).toHaveText(
    'Saved. The current version is shown below.',
  );
  await page.getByLabel('Local demo session').selectOption('steward');
  const source = page.getByRole('article', {
    name: 'Synthetic retained source',
    exact: true,
  });
  for (const target of ['extracted', 'validated', 'canonical']) {
    const form = source.getByRole('form', {
      name: 'Review Synthetic retained source',
      exact: true,
    });
    await form.getByLabel('Lifecycle action').selectOption(target);
    await form.getByLabel('Review reason').fill(`Source ${target} review`);
    await form.getByRole('button', { name: 'Apply lifecycle action' }).click();
    await expect(
      source.getByText(new RegExp(`source · ${target}`)),
    ).toBeVisible();
  }
  await expect(
    source.getByText('Expiry: not yet due.', { exact: true }),
  ).toBeVisible();
  await expect(
    source.getByText(
      'Retirement is available; enter a review reason to retire this record',
    ),
  ).toBeVisible();
  await expect(
    source.getByText('Expiry date has not been reached'),
  ).toHaveCount(0);
  await source.screenshot({
    path: `test-results/retirement-guidance-${test.info().project.name}.png`,
  });
  await page.getByText('Capture an evidence excerpt', { exact: true }).click();
  const excerptForm = page.getByRole('form', {
    name: 'Capture excerpt',
    exact: true,
  });
  await excerptForm.getByLabel('Excerpt title').fill('Retained studio passage');
  await excerptForm
    .getByLabel('Excerpt text', { exact: true })
    .fill('Original fictional excerpt captured at v1.');
  await excerptForm
    .getByLabel('Page, section or location')
    .fill('Fictional section 1');
  await excerptForm.getByRole('button', { name: 'Save excerpt' }).click();
  await page.getByText('Add a claim or assumption', { exact: true }).click();
  const addClaim = page.getByRole('form', { name: 'Add claim', exact: true });
  await addClaim
    .getByLabel('Claim or assumption text')
    .fill('An explicitly fictional assumption.');
  await addClaim
    .getByLabel('Evidence excerpts (optional for an assumption)')
    .selectOption({ label: 'Retained studio passage · v1' });
  await addClaim
    .getByRole('button', { name: 'Save claim', exact: true })
    .click();
  const excerpt = page.getByRole('article', {
    name: 'Retained studio passage',
    exact: true,
  });
  await excerpt.getByText('Edit draft details', { exact: true }).click();
  const editExcerpt = excerpt.getByRole('form', {
    name: 'Edit Retained studio passage',
    exact: true,
  });
  await editExcerpt
    .getByRole('textbox', { name: 'Excerpt text', exact: true })
    .fill('Revised fictional excerpt visible only in later versions.');
  await editExcerpt
    .getByLabel('Change reason')
    .fill('Create a distinct historical-content fixture');
  await editExcerpt
    .getByRole('button', { name: 'Save record revision' })
    .click();
  await expect(
    excerpt.getByText('excerpt · draft · v2', { exact: true }),
  ).toBeVisible();
  for (const target of ['extracted', 'validated']) {
    const form = excerpt.getByRole('form', {
      name: 'Review Retained studio passage',
      exact: true,
    });
    await form.getByLabel('Lifecycle action').selectOption(target);
    await form.getByLabel('Review reason').fill(`Excerpt ${target} review`);
    await form.getByRole('button', { name: 'Apply lifecycle action' }).click();
    await expect(
      excerpt.getByText(new RegExp(`excerpt · ${target}`)),
    ).toBeVisible();
  }
  await expect(
    excerpt.getByText('excerpt · validated · v4', { exact: true }),
  ).toBeVisible();
  const retire = source.getByRole('form', {
    name: 'Review Synthetic retained source',
    exact: true,
  });
  await retire.getByLabel('Lifecycle action').selectOption('retired');
  await retire
    .getByLabel('Review reason')
    .fill('Retire current source while retaining the captured v4 snapshot');
  await retire.getByRole('button', { name: 'Apply lifecycle action' }).click();
  await expect(
    source.getByText('source · retired · v5', { exact: true }),
  ).toBeVisible();

  markPhase('browser manual source lifecycle, excerpt and claim setup');
});

test('browser wording and explicit evidence replacement retain exact versions through audit and Viewer inspection', async ({
  page,
  request,
}) => {
  const url = await historyFixture(
    request,
    'synthetic:acceptance/retained-source',
  );
  markPhase('real API evidence prerequisite');
  await page.goto(url);
  await page.getByLabel('Local demo session').selectOption('steward');
  const claim = page.getByRole('article').filter({
    has: page.getByRole('heading', {
      name: 'Assumption — not an established fact',
      exact: true,
    }),
  });
  await claim.getByText('Revise claim or assumption', { exact: true }).click();
  const edit = claim.getByRole('form', { name: 'Revise claim', exact: true });
  const picker = edit.getByLabel(
    'Evidence excerpts (optional for an assumption)',
  );
  await expect(picker.locator('option:checked')).toHaveText(
    'Retained studio passage · v1 · historical saved link',
  );
  await edit
    .getByLabel('Claim or assumption text')
    .fill('Reworded explicitly fictional assumption.');
  await edit.getByLabel('Change reason').fill('Wording only — keep v1');
  const wordingRequest = page.waitForRequest(
    (r) => r.method() === 'PUT' && /\/claims\//.test(r.url()),
  );
  await edit.getByRole('button', { name: 'Save claim revision' }).click();
  expect((await wordingRequest).postDataJSON().evidence_change).toBeNull();
  await expect(
    claim.getByText('Retained studio passage · linked version 1', {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await page.getByLabel('Local demo session').selectOption('steward');
  await expect(
    claim.getByText('Retained studio passage · linked version 1', {
      exact: true,
    }),
  ).toBeVisible();
  markPhase('browser wording save and refresh preserve v1');
  await claim.getByText('Revise claim or assumption', { exact: true }).click();
  await expect(picker.locator('option:checked')).toHaveText(
    'Retained studio passage · v1 · historical saved link',
  );
  await picker.selectOption({
    label: 'Retained studio passage · v4 · current version',
  });
  await edit.getByLabel('Change reason').fill('Explicitly replace v1 with v4');
  await edit.getByRole('button', { name: 'Save claim revision' }).click();
  await expect(
    claim.getByText('Retained studio passage · linked version 4', {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await page.getByLabel('Local demo session').selectOption('steward');
  await expect(
    claim.getByText('Retained studio passage · linked version 4', {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Load case audit' }).click();
  const event = page
    .locator('.audit-list li')
    .filter({ hasText: 'Explicitly replace v1 with v4' });
  await expect(event).toContainText('claim updated');
  await expect(event).toContainText('Evidence links changed from');
  await expect(event).toContainText(' v1 to ');
  await expect(event).toContainText(' v4.');
  await event.screenshot({
    path: `test-results/history-replacement-audit-${test.info().project.name}.png`,
  });
  markPhase('browser explicit v4 replacement through recorded audit');
  await page.getByLabel('Local demo session').selectOption('viewer');
  await expect(
    claim.getByText('Revise claim or assumption', { exact: true }),
  ).toHaveCount(0);
  await claim
    .getByRole('button', {
      name: 'Inspect Retained studio passage · linked v4',
      exact: true,
    })
    .click();
  const current = page.getByRole('region', {
    name: 'Retained studio passage linked v4 inspection',
    exact: true,
  });
  await expect(current).toContainText(
    'Revised fictional excerpt visible only in later versions.',
  );
  await expect(current).toContainText('synthetic / synthetic_demo');
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await current.screenshot({
    path: `test-results/history-narrow-${test.info().project.name}.png`,
  });
  markPhase('Viewer exact replaced v4 inspection and narrow geometry');
});
test('Viewer exact saved historical evidence supports keyboard inspection, denial withholding and retry', async ({
  page,
  request,
}) => {
  const url = await historyFixture(
    request,
    'synthetic:acceptance/retained-source',
  );
  markPhase('real API historical prerequisite');
  await page.goto(url);
  await page.getByLabel('Local demo session').selectOption('viewer');
  const claim = page.getByRole('article').filter({
    has: page.getByRole('heading', {
      name: 'Assumption — not an established fact',
      exact: true,
    }),
  });
  const inspect = claim.getByRole('button', {
    name: 'Inspect Retained studio passage · linked v1',
    exact: true,
  });
  await claim.screenshot({
    path: `test-results/history-preserved-v1-${test.info().project.name}.png`,
  });
  await tabTo(page, inspect);
  await page.keyboard.press('Enter');
  const history = page.getByRole('region', {
    name: 'Retained studio passage linked v1 inspection',
    exact: true,
  });
  await expect(history).toBeFocused();
  await expect(
    history.getByRole('heading', {
      name: 'Historical excerpt · linked v1',
      exact: true,
    }),
  ).toBeVisible();
  await expect(history).toContainText(
    'Original fictional excerpt captured at v1.',
  );
  await expect(history).not.toContainText(
    'Revised fictional excerpt visible only in later versions.',
  );
  await expect(history).toContainText('synthetic:acceptance/retained-source');
  await expect(history).toContainText('Historical; current source version 5');
  await expect(
    history.getByRole('button', { name: 'Apply lifecycle action' }),
  ).toHaveCount(0);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await history.screenshot({
    path: `test-results/history-exact-${test.info().project.name}.png`,
  });
  await tabTo(
    page,
    history.getByRole('button', { name: 'Close evidence inspection' }),
  );
  await page.keyboard.press('Enter');
  await expect(inspect).toBeFocused();

  // Denied history must show no stale content from the earlier successful inspection.
  await page.route('**/claims/*/evidence/*?version=1', (route) =>
    route.fulfill({
      status: 404,
      json: { detail: 'Linked evidence not found' },
    }),
  );
  await inspect.click();
  await expect(history.getByRole('alert')).toContainText(
    'Linked evidence not found',
  );
  await expect(history).not.toContainText('Original fictional excerpt');
  await expect(history).not.toContainText('synthetic:acceptance');
  await page.unroute('**/claims/*/evidence/*?version=1');
  await history
    .getByRole('button', { name: 'Retry evidence inspection' })
    .click();
  await expect(history).toContainText(
    'Original fictional excerpt captured at v1.',
  );
  await history
    .getByRole('button', { name: 'Close evidence inspection' })
    .click();

  markPhase('Viewer historical v1 keyboard, provenance, axe, denial and retry');
});
