# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: evidence-history.spec.ts >> preserves historical links on wording edits and audits an explicit current-version selection
- Location: tests\evidence-history.spec.ts:250:1

# Error details

```
Error: expect(locator).toBeFocused() failed

Locator:  getByRole('article').filter({ has: getByRole('heading', { name: 'Assumption — not an established fact', exact: true }) }).getByRole('button', { name: 'Inspect Retained studio passage · linked v1', exact: true })
Expected: focused
Received: inactive
Timeout:  5000ms

Call log:
  - Expect "toBeFocused" getByRole('article').filter({ has: getByRole('heading', { name: 'Assumption — not an established fact', exact: true }) }).getByRole('button', { name: 'Inspect Retained studio passage · linked v1', exact: true }) with timeout 5000ms
  - waiting for getByRole('article').filter({ has: getByRole('heading', { name: 'Assumption — not an established fact', exact: true }) }).getByRole('button', { name: 'Inspect Retained studio passage · linked v1', exact: true })
    14 × locator resolved to <button type="button" class="secondary" aria-expanded="false" aria-controls="_r_5_">Inspect Retained studio passage · linked v1</button>
       - unexpected value "inactive"

```

```yaml
- button "Inspect Retained studio passage · linked v1"
```

# Test source

```ts
  1   | import {
  2   |   test,
  3   |   expect,
  4   |   chromium,
  5   |   type Page,
  6   |   type Locator,
  7   |   type APIRequestContext,
  8   | } from '@playwright/test';
  9   | import { mkdir, writeFile } from 'node:fs/promises';
  10  | import AxeBuilder from '@axe-core/playwright';
  11  | 
  12  | async function tabTo(page: Page, target: Locator) {
  13  |   for (let i = 0; i < 120; i++) {
  14  |     if (await target.evaluate((el) => el === document.activeElement)) return;
  15  |     await page.keyboard.press('Tab');
  16  |   }
> 17  |   await expect(target).toBeFocused();
      |                        ^ Error: expect(locator).toBeFocused() failed
  18  | }
  19  | 
  20  | type ZoomAPI = {
  21  |   tabs: {
  22  |     query: (query: object) => Promise<{ id: number; url?: string }[]>;
  23  |     setZoom: (id: number, factor: number) => Promise<void>;
  24  |     getZoom: (id: number) => Promise<number>;
  25  |   };
  26  | };
  27  | 
  28  | async function inspectAtNativeZoom(url: string) {
  29  |   const extension = test.info().outputPath('zoom-extension');
  30  |   await mkdir(extension, { recursive: true });
  31  |   await writeFile(
  32  |     `${extension}/manifest.json`,
  33  |     JSON.stringify({
  34  |       manifest_version: 3,
  35  |       name: 'Local acceptance zoom',
  36  |       version: '1.0',
  37  |       permissions: ['tabs'],
  38  |       background: { service_worker: 'worker.js' },
  39  |     }),
  40  |   );
  41  |   await writeFile(
  42  |     `${extension}/worker.js`,
  43  |     'chrome.runtime.onInstalled.addListener(() => {});',
  44  |   );
  45  |   const context = await chromium.launchPersistentContext(
  46  |     test.info().outputPath('zoom-profile'),
  47  |     {
  48  |       headless: true,
  49  |       executablePath: chromium.executablePath(),
  50  |       // Explicitly override inherited iPhone options: native browser zoom uses
  51  |       // a desktop window; the caller separately checks the mobile/narrow page.
  52  |       isMobile: false,
  53  |       hasTouch: false,
  54  |       deviceScaleFactor: 1,
  55  |       viewport: { width: 1280, height: 900 },
  56  |       args: [
  57  |         `--disable-extensions-except=${extension}`,
  58  |         `--load-extension=${extension}`,
  59  |       ],
  60  |     },
  61  |   );
  62  |   try {
  63  |     const worker =
  64  |       context.serviceWorkers()[0] ??
  65  |       (await context.waitForEvent('serviceworker'));
  66  |     const page = context.pages()[0];
  67  |     await page.goto(url);
  68  |     await page.getByLabel('Local demo session').selectOption('viewer');
  69  |     const zoom = await worker.evaluate(async () => {
  70  |       const chrome = (globalThis as unknown as { chrome: ZoomAPI }).chrome;
  71  |       const tab = (await chrome.tabs.query({})).find((t) =>
  72  |         t.url?.startsWith('http://127.0.0.1:'),
  73  |       );
  74  |       if (!tab) throw new Error('Acceptance tab not found');
  75  |       await chrome.tabs.setZoom(tab.id, 2);
  76  |       return chrome.tabs.getZoom(tab.id);
  77  |     });
  78  |     expect(zoom).toBe(2);
  79  |     await expect.poll(() => page.evaluate(() => innerWidth)).toBe(640);
  80  |     const inspect = page.getByRole('button', {
  81  |       name: 'Inspect Retained studio passage · linked v1',
  82  |       exact: true,
  83  |     });
  84  |     await tabTo(page, inspect);
  85  |     await page.keyboard.press('Enter');
  86  |     const history = page.getByRole('region', {
  87  |       name: 'Retained studio passage linked v1 inspection',
  88  |       exact: true,
  89  |     });
  90  |     await expect(history).toBeFocused();
  91  |     await expect(history).toContainText(
  92  |       'Original fictional excerpt captured at v1.',
  93  |     );
  94  |     await expect(history).toContainText('Historical; current source version 5');
  95  |     const metrics = await page.evaluate(() => ({
  96  |       innerWidth,
  97  |       innerHeight,
  98  |       dpr: devicePixelRatio,
  99  |       scrollWidth: document.documentElement.scrollWidth,
  100 |     }));
  101 |     expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
  102 |     expect(metrics.dpr).toBe(2);
  103 |     expect(
  104 |       await history.evaluate((el) => getComputedStyle(el).outlineWidth),
  105 |     ).toBe('3px');
  106 |     const cdp = await context.newCDPSession(page);
  107 |     const screenshot = await cdp.send('Page.captureScreenshot', {
  108 |       format: 'png',
  109 |       captureBeyondViewport: false,
  110 |       fromSurface: true,
  111 |     });
  112 |     await writeFile(
  113 |       `test-results/history-native-200-${test.info().project.name}.png`,
  114 |       Buffer.from(screenshot.data, 'base64'),
  115 |     );
  116 |     await writeFile(
  117 |       `test-results/history-native-200-${test.info().project.name}.json`,
```