import { cleanupAll } from './cleanup.mjs';
import { chromium, expect, test, type BrowserContext } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

type ZoomAPI = {
  tabs: {
    query: (query: object) => Promise<{ id: number; url?: string }[]>;
    setZoom: (id: number, factor: number) => Promise<void>;
    getZoom: (id: number) => Promise<number>;
  };
};

export async function nativeZoomWindow(
  url: string,
  extraArgs: string[] = [],
  privateProfile?: string,
  configure?: (
    context: BrowserContext,
    register: (cleanup: () => Promise<void>) => void,
  ) => Promise<void>,
) {
  const extension = test.info().outputPath('quant-zoom-extension');
  await mkdir(extension, { recursive: true });
  await writeFile(
    `${extension}/manifest.json`,
    JSON.stringify({
      manifest_version: 3,
      name: 'Local quantitative acceptance zoom',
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
    privateProfile ?? test.info().outputPath('quant-zoom-profile'),
    {
      headless: true,
      executablePath: chromium.executablePath(),
      isMobile: false,
      hasTouch: false,
      deviceScaleFactor: 1,
      viewport: { width: 1280, height: 900 },
      args: [
        ...extraArgs,
        `--disable-extensions-except=${extension}`,
        `--load-extension=${extension}`,
      ],
    },
  );
  const extra: (() => Promise<void>)[] = [];
  try {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    await configure?.(context, (cleanup) => extra.unshift(cleanup));
    const page = context.pages()[0];
    await page.goto(url);
    const factor = await worker.evaluate(async (origin) => {
      const chrome = (globalThis as unknown as { chrome: ZoomAPI }).chrome;
      const tab = (await chrome.tabs.query({})).find((t) =>
        t.url?.startsWith(origin),
      );
      if (!tab) throw new Error('Acceptance tab not found');
      await chrome.tabs.setZoom(tab.id, 2);
      return chrome.tabs.getZoom(tab.id);
    }, new URL(url).origin);
    expect(factor).toBe(2);
    await expect.poll(() => page.evaluate(() => innerWidth)).toBe(640);
    return { context, page, factor };
  } catch (error) {
    await cleanupAll([...extra, () => context.close()], error);
    throw error;
  }
}
