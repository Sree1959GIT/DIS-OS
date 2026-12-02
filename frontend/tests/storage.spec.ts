import { stopOwnedProcess, trackOwnedProcess } from './stop-owned-process.mjs';
import { test, expect, type BrowserContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { nativeZoomWindow } from './native-zoom';

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('No isolated port');
  const port = address.port;
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

for (const scenario of ['restart', 'mode-switch'] as const) {
  test(`SQLite ${scenario}: exact restart history or same-address mode switches`, async ({
    page,
    context,
    playwright,
  }, info) => {
    const directory = await mkdtemp(
      path.join(os.tmpdir(), 'dis-os-sqlite-browser-'),
    );
    if (
      path.dirname(directory) !== path.resolve(os.tmpdir()) ||
      !path.basename(directory).startsWith('dis-os-sqlite-browser-')
    )
      throw new Error('Unsafe fixture cleanup path');
    const port = await freePort();
    const upstream = `http://127.0.0.1:${port}`;
    const python = path.resolve(
      '../backend/.venv',
      process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
    );
    let child: ChildProcess | undefined;
    const startups: object[] = [];
    // New transport for each API incarnation: never reuse dead keep-alive sockets.
    let transport: Awaited<ReturnType<typeof playwright.request.newContext>>;
    async function stopAPI() {
      try {
        await transport?.dispose();
      } finally {
        if (child) await stopOwnedProcess(child);
      }
    }
    async function launch(mode = 'sqlite') {
      transport = await playwright.request.newContext();
      child = spawn(
        python,
        [
          '-m',
          'uvicorn',
          'tests.storage_browser_server:make_app',
          '--factory',
          '--host',
          '127.0.0.1',
          '--port',
          String(port),
        ],
        {
          cwd: path.resolve('../backend'),
          env: {
            ...process.env,
            DIS_OS_STORAGE: mode,
            DIS_OS_DATA_PATH: path.join(directory, 'demo.sqlite3'),
            DIS_OS_WEB_ORIGIN: String(info.project.use.baseURL),
          },
          windowsHide: true,
          stdio: 'pipe',
        },
      );
      trackOwnedProcess(child);
      const started = performance.now();
      let stdout = '';
      let logs = '';
      let exit: { code: number | null; signal: string | null } | undefined;
      child.on('exit', (code, signal) => {
        exit = { code, signal };
      });
      child.stderr?.on('data', (chunk) => {
        logs += String(chunk);
      });
      child.stdout?.on('data', (chunk) => {
        stdout += String(chunk);
      });
      try {
        // Observe actual server binding rather than missing the final readiness
        // window between expect.poll's progressively spaced samples.
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error('Owned API did not bind within 5000ms')),
            5000,
          );
          const bound = () => {
            if (logs.includes('Uvicorn running on ')) {
              clearTimeout(timer);
              resolve();
            }
          };
          child!.stderr?.on('data', bound);
          child!.once('exit', (code, signal) => {
            clearTimeout(timer);
            reject(new Error(`Owned API exited: ${code}/${signal}`));
          });
          child!.once('error', (error) => {
            clearTimeout(timer);
            reject(error);
          });
          bound();
        });
        expect((await transport.get(upstream + '/api/health')).status()).toBe(
          200,
        );
      } finally {
        startups.push({
          mode,
          pid: child.pid,
          cwd: path.resolve('../backend'),
          upstream,
          elapsedMs: performance.now() - started,
          exit: exit ?? null,
          alive: child.exitCode === null,
          stdout,
          stderr: logs,
        });
        await writeFile(
          info.outputPath('api-startups.json'),
          JSON.stringify(startups, null, 2),
        );
      }
    }
    async function forward(browser: BrowserContext) {
      await browser.route('**/api/**', async (route) => {
        const original = route.request();
        const url = new URL(original.url());
        const headers = { ...original.headers() };
        delete headers.host;
        try {
          const response = await transport.fetch(
            upstream + url.pathname + url.search,
            {
              maxRetries: 0,
              method: original.method(),
              headers,
              data: original.postDataBuffer() ?? undefined,
            },
          );
          await route.fulfill({ response });
        } catch {
          // An intentional owned-API outage is delivered to the browser as a
          // network failure, rather than an uncaught route-handler exception.
          await route.abort('connectionrefused');
        }
      });
    }
    try {
      await launch();
      await forward(context);
      await page.goto('/?view=cases');
      await expect(page.getByLabel('Storage mode')).toContainText(
        'Local SQLite storage',
      );
      await page.getByText('Create a decision case', { exact: true }).click();
      const form = page.getByRole('form', { name: 'Create case', exact: true });
      const title = `Fictional restart ${info.project.name}`;
      await form.getByLabel('Case title', { exact: true }).fill(title);
      await form
        .getByLabel('Decision question')
        .fill('Which fictional workshop option?');
      await form
        .getByRole('button', { name: 'Create case', exact: true })
        .click();
      await expect(
        page.getByRole('heading', { name: title, exact: true }),
      ).toBeVisible();
      const url = page.url();
      await page.waitForLoadState('networkidle');
      if (scenario === 'restart') {
        // End old-page requests before intentionally terminating its isolated API.
        await page.goto('about:blank');
        const current = child;
        if (!current) throw new Error('Missing owned API');
        await stopAPI();
        await launch();
        await page.goto(url);
        await expect(
          page.getByRole('heading', { name: title, exact: true }),
        ).toBeVisible();
        await page.getByLabel('Local demo session').selectOption('steward');
        await page.getByRole('button', { name: 'Load case audit' }).click();
        await expect(page.locator('.audit-list')).toContainText(
          'Created decision case',
        );
      }
      if (scenario === 'mode-switch') {
        await page.getByLabel('Local demo session').selectOption('steward');
        // Keep the document alive while replacing only our owned API at the same address.
        await page.waitForLoadState('networkidle');
        if (!child) throw new Error('Missing owned API');
        await stopAPI();
        await page.getByLabel('Local demo session').selectOption('analyst');
        await expect(page.getByLabel('Storage mode')).toContainText(
          'Storage mode unavailable',
        );
        await launch('memory');
        await page.getByLabel('Local demo session').selectOption('viewer');
        await page
          .getByRole('button', { name: 'Show accessible cases' })
          .click();
        await expect(page.getByLabel('Storage mode')).toContainText(
          'In-memory storage',
        );
        await page.screenshot({
          path: info.outputPath('mode-memory.png'),
          fullPage: true,
        });
        await page.waitForLoadState('networkidle');
        if (!child) throw new Error('Missing owned API');
        await stopAPI();
        await launch('sqlite');
        await page.getByLabel('Local demo session').selectOption('steward');
        await expect(page.getByLabel('Storage mode')).toContainText(
          'Local SQLite storage',
        );
        await page.screenshot({
          path: info.outputPath('mode-sqlite-recovered.png'),
          fullPage: true,
        });
      }
      if (scenario === 'restart') {
        await page.setViewportSize({ width: 320, height: 800 });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        );
        await page.screenshot({
          path: info.outputPath('sqlite-restarted-320.png'),
          fullPage: true,
        });
        if (info.project.name === 'desktop') {
          const zoom = await nativeZoomWindow(url, [], undefined, forward);
          try {
            expect(zoom.factor).toBe(2);
            await expect(zoom.page.getByLabel('Storage mode')).toContainText(
              'Local SQLite storage',
            );
            await expect(
              zoom.page.getByRole('heading', { name: title, exact: true }),
            ).toBeVisible();
            await zoom.page.keyboard.press('Tab');
            await expect(
              zoom.page.getByRole('link', { name: 'Skip to workspace' }),
            ).toBeFocused();
            await zoom.page.keyboard.press('Enter');
            await expect(zoom.page.locator('#main')).toBeFocused();
            const geometry = await zoom.page.evaluate(() => ({
              innerWidth,
              scrollWidth: document.documentElement.scrollWidth,
            }));
            expect(geometry.scrollWidth).toBeLessThanOrEqual(
              geometry.innerWidth,
            );
            await writeFile(
              info.outputPath('sqlite-native-200.json'),
              JSON.stringify({ factor: zoom.factor, ...geometry }),
            );
            await zoom.page.screenshot({
              path: info.outputPath('sqlite-native-200.png'),
            });
          } finally {
            try {
              await zoom.page.goto('about:blank');
              await zoom.context.unrouteAll({ behavior: 'wait' });
            } finally {
              await zoom.context.close();
            }
          }
        }
      }
    } finally {
      try {
        if (!page.isClosed()) await page.goto('about:blank');
      } finally {
        try {
          await context.unrouteAll({ behavior: 'wait' });
        } finally {
          await stopAPI();
          // Only the directory returned by mkdtemp for this test is removed,
          // and only after successful owned-process termination.
          await rm(directory, { recursive: true });
        }
      }
    }
  });
}

test('late old storage headers cannot restore a stale promise after a newer data reload', async ({
  page,
}) => {
  let release!: () => void;
  let seen!: () => void;
  const arrived = new Promise<void>((resolve) => {
    seen = resolve;
  });
  const delayed = new Promise<void>((resolve) => {
    release = resolve;
  });
  let count = 0;
  await page.route('**/api/cases', async (route) => {
    const index = ++count;
    if (index === 1) {
      seen();
      await delayed;
    }
    await route.fulfill({
      json: [],
      headers: {
        'X-DIS-OS-Storage-Mode': index === 1 ? 'sqlite' : 'memory',
        'X-DIS-OS-Storage-Schema': index === 1 ? '1' : 'none',
      },
    });
  });
  try {
    await page.goto('/?view=cases');
    await arrived;
    await page.getByLabel('Local demo session').selectOption('viewer');
    await expect(page.getByLabel('Storage mode')).toContainText(
      'In-memory storage',
    );
    release();
    await page.waitForLoadState('networkidle');
    await expect(page.getByLabel('Storage mode')).toContainText(
      'In-memory storage',
    );
  } finally {
    release();
  }
});
