import { test, expect, type BrowserContext } from '@playwright/test';
import { nativeZoomWindow } from './native-zoom';
import { cleanupAll } from './cleanup.mjs';
for (const stage of ['configure', 'navigation'])
  test(`native setup ${stage} failure closes actual resources`, async ({
    browser,
  }) => {
    let primary: BrowserContext | undefined;
    let extra: BrowserContext | undefined;
    let failure: unknown;
    try {
      await nativeZoomWindow(
        'http://127.0.0.1:1',
        [],
        undefined,
        async (context, register) => {
          primary = context;
          extra = await browser.newContext();
          register(() => extra!.close());
          if (stage === 'configure') throw new Error('injected configure');
        },
      );
    } catch (error) {
      failure = error;
    }
    expect(failure).toBeTruthy();
    expect(primary!.pages()).toHaveLength(0);
    expect(browser.contexts()).not.toContain(extra);
  });
test('failed browser cleanup still stops actual owned fixture and retains errors', async ({
  browser,
}) => {
  const { spawnOwnedProcess, stopOwnedProcess } =
    await import('./stop-owned-process.mjs');
  const child = spawnOwnedProcess(process.execPath, [
    '-e',
    'setInterval(()=>{},1000)',
  ]);
  const context = await browser.newContext();
  await context.newPage();
  const original = new Error('original assertion');
  let result: unknown;
  try {
    await cleanupAll(
      [
        async () => {
          throw new Error('browser close failed before closure');
        },
        () => stopOwnedProcess(child),
      ],
      original,
    );
  } catch (error) {
    result = error;
  }
  expect(result).toBeInstanceOf(AggregateError);
  expect((result as AggregateError).cause).toBe(original);
  expect(context.pages()).toHaveLength(1);
  expect(browser.contexts()).toContain(context);
  expect(child.exitCode).not.toBeNull();
  // The failure is reported, not falsely claimed closed. Test owner releases it.
  await context.close();
  expect(browser.contexts()).not.toContain(context);
});
