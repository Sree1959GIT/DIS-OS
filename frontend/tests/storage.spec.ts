import { test, expect, type BrowserContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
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

async function stop(child: ChildProcess) {
  if (child.exitCode !== null) return;
  const exited = once(child, 'exit');
  if (process.platform === 'win32') {
    await new Promise<void>((resolve, reject) =>
      execFile(
        'taskkill',
        ['/PID', String(child.pid), '/T', '/F'],
        { windowsHide: true },
        (error) => (error ? reject(error) : resolve()),
      ),
    );
  } else child.kill('SIGKILL');
  await exited;
}

test('SQLite case and audit survive an API process restart with truthful storage disclosure', async ({
  page,
  context,
  request,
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
  async function launch() {
    child = spawn(
      python,
      [
        '-m',
        'uvicorn',
        'dis_os.api:create_app',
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
          DIS_OS_STORAGE: 'sqlite',
          DIS_OS_DATA_PATH: path.join(directory, 'demo.sqlite3'),
          DIS_OS_WEB_ORIGIN: String(info.project.use.baseURL),
        },
        windowsHide: true,
        stdio: 'pipe',
      },
    );
    let logs = '';
    child.stderr?.on('data', (chunk) => {
      logs += String(chunk);
    });
    child.stdout?.resume();
    await expect
      .poll(async () => {
        if (child?.exitCode !== null) throw new Error(logs);
        try {
          return (await request.get(upstream + '/api/health')).status();
        } catch {
          return 0;
        }
      })
      .toBe(200);
  }
  async function forward(browser: BrowserContext) {
    await browser.route('**/api/**', async (route) => {
      const original = route.request();
      const url = new URL(original.url());
      const headers = { ...original.headers() };
      delete headers.host;
      const response = await request.fetch(
        upstream + url.pathname + url.search,
        {
          method: original.method(),
          headers,
          data: original.postDataBuffer() ?? undefined,
        },
      );
      await route.fulfill({ response });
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
    // End old-page requests before intentionally terminating its isolated API.
    await page.goto('about:blank');
    const current = child;
    if (!current) throw new Error('Missing owned API');
    await stop(current);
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
    await page.setViewportSize({ width: 320, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: info.outputPath('sqlite-restarted-320.png'),
      fullPage: true,
    });
    if (info.project.name === 'desktop') {
      const zoom = await nativeZoomWindow(String(info.project.use.baseURL));
      try {
        await forward(zoom.context);
        await zoom.page.goto(url);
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
        expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.innerWidth);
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
  } finally {
    await page.goto('about:blank');
    await context.unrouteAll({ behavior: 'wait' });
    if (child) await stop(child);
    await context.unroute('**/api/**');
    // Only the directory returned by mkdtemp for this test is removed.
    await rm(directory, { recursive: true });
  }
});
