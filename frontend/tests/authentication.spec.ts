import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { spawn, execFile, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { readFile, writeFile, rm, readdir, stat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import path from 'node:path';
import { request as httpsRequest } from 'node:https';
import { nativeZoomWindow } from './native-zoom';
import { beginPhases, markPhase, finishPhases } from './phase-timing';

// Protocol traces contain one-use codes/cookies. Keep functional assertions and
// screenshots; never publish raw authentication secrets as CI trace artifacts.
test.use({ trace: 'off' });
test.beforeEach(() => beginPhases());
test.afterEach(() => finishPhases());

test('Explicit workspace rotation and separate fixture-management capability', async ({
  playwright,
}, info) => {
  const fixture = new Fixture();
  let browser:
    Awaited<ReturnType<typeof playwright.chromium.launch>> | undefined;
  try {
    await fixture.start();
    markPhase('isolated TLS services ready');
    const spki = (
      await readFile(path.join(fixture.directory, 'spki.txt'), 'utf8')
    ).trim();
    browser = await playwright.chromium.launch({
      args: [`--ignore-certificate-errors-spki-list=${spki}`],
    });
    const context = await browser.newContext({ ...info.project.use });
    const page = await context.newPage();
    await login(page, fixture.origin, 'Fictional Multiple Workspaces');
    await expect(page.getByText(/Access pending: select/)).toBeVisible();
    const memberships = await page.evaluate(
      async () =>
        (await (await fetch('/api/auth/session')).json()).memberships as {
          id: string;
          role: string;
        }[],
    );
    const analyst = memberships.find((m) => m.role === 'analyst')!;
    const viewer = memberships.find((m) => m.role === 'viewer')!;
    await page.getByLabel('Active workspace').selectOption(analyst.id);
    await expect(
      page.getByRole('heading', { name: 'Decision cases', exact: true }),
    ).toBeVisible();
    const created = await page.evaluate(async () => {
      const account = (await (await fetch('/api/auth/session')).json()) as {
        csrf: string;
      };
      const response = await fetch('/api/cases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-DIS-OS-CSRF': account.csrf,
        },
        body: JSON.stringify({
          title: 'Fictional first workspace only',
          question: 'Which option?',
          options: ['A', 'B'],
        }),
      });
      return response.status;
    });
    expect(created).toBe(201);
    await page.reload();
    await expect(
      page.getByRole('button', { name: /Fictional first workspace only/ }),
    ).toBeVisible();
    await page.getByText('Create a decision case', { exact: true }).click();
    await page
      .getByRole('form', { name: 'Create case', exact: true })
      .getByLabel('Case title', { exact: true })
      .fill('Unsaved scope-bound draft');
    await page.getByLabel('Active workspace').selectOption(viewer.id);
    markPhase('workspace rotation and scoped case isolation');
    await expect(
      page.getByRole('heading', { name: 'Decision cases', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Fictional first workspace only/ }),
    ).toHaveCount(0);
    await expect(
      page.getByText('Create a decision case', { exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole('button', { name: 'Sign out locally', exact: true })
      .click();
    await login(page, fixture.origin, 'Fictional Identity Manager');
    markPhase('separate fictional manager sign-in');
    await expect(
      page.getByRole('heading', { name: 'Decision cases', exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole('button', { name: 'Inspect fixture memberships' })
      .click();
    const form = page.getByRole('form', {
      name: 'Change fictional membership',
    });
    await form
      .getByLabel('Fictional account', { exact: true })
      .selectOption({ label: 'Fictional Viewer' });
    await form
      .getByLabel('Business role', { exact: true })
      .selectOption('analyst');
    await form
      .getByLabel('Change reason', { exact: true })
      .fill('Explicit fictional membership review');
    const saved = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/auth/memberships') &&
        response.request().method() === 'POST',
    );
    await form
      .getByRole('button', { name: 'Save membership and revoke sessions' })
      .click();
    expect((await saved).status()).toBe(200);
    markPhase('explicit membership change accepted');
    await page.setViewportSize({ width: 320, height: 740 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath('fixture-management-320.png'),
      fullPage: true,
    });
  } finally {
    if (browser) await browser.close();
    await fixture.close();
  }
});

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('No fixture port');
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return address.port;
}

class Fixture {
  children = new Set<ChildProcess>();
  api?: ChildProcess;
  origin = '';
  directory = path.resolve('../.cache/auth-browser', randomUUID());
  config = path.join(this.directory, 'config.json');
  python = path.resolve(
    '../backend/.venv',
    process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
  );
  observations: object[] = [];
  async command(args: string[], name: string, server = false) {
    const child = spawn(
      this.python,
      ['-m', 'dis_os.local_auth_fixture', ...args],
      {
        cwd: path.resolve('../backend'),
        windowsHide: true,
        stdio: 'pipe',
        env: { ...process.env, PYTHONUNBUFFERED: '1' },
      },
    );
    this.children.add(child);
    let stdout = '';
    let stderr = '';
    const started = performance.now();
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error(`Fixture ${name} readiness exceeded 5000ms`)),
          5000,
        );
        child.once('error', (error) => {
          clearTimeout(timer);
          reject(error);
        });
        child.once('exit', (code) => {
          clearTimeout(timer);
          if (code === 0 && !server) resolve();
          else reject(new Error(`Fixture ${name} exited ${code}: ${stderr}`));
        });
        if (server)
          child.stderr.on('data', () => {
            if (stderr.includes('Uvicorn running on ')) {
              clearTimeout(timer);
              resolve();
            }
          });
      });
    } finally {
      this.observations.push({
        name,
        elapsedMs: performance.now() - started,
        pid: child.pid,
        exit: child.exitCode,
        stdout,
        stderr,
      });
      await writeFile(
        test.info().outputPath('auth-startups.json'),
        JSON.stringify(this.observations, null, 2),
      );
    }
    return child;
  }
  async start() {
    const app = await freePort();
    const issuer = await freePort();
    this.origin = `https://127.0.0.1:${app}`;
    await this.command(
      [
        'prepare',
        '--directory',
        this.directory,
        '--app-port',
        String(app),
        '--issuer-port',
        String(issuer),
      ],
      'prepare',
    );
    await this.command(['issuer', '--config', this.config], 'issuer', true);
    await this.startAPI();
  }
  async startAPI() {
    this.api = await this.command(
      ['api', '--config', this.config],
      'api',
      true,
    );
    const ca = await readFile(path.join(this.directory, 'tls.pem'));
    const health = await new Promise<string>((resolve, reject) => {
      const request = httpsRequest(
        `${this.origin}/api/health`,
        { ca },
        (response) => {
          let body = '';
          response.on('data', (c) => {
            body += String(c);
          });
          response.on('end', () => resolve(body));
        },
      );
      request.once('error', reject);
      request.end();
    });
    expect(JSON.parse(health).mode).toBe('local_authenticated');
  }
  async stop(child: ChildProcess) {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, 'exit');
    if (process.platform === 'win32')
      await new Promise<void>((resolve, reject) =>
        execFile(
          'taskkill',
          ['/PID', String(child.pid), '/T', '/F'],
          { windowsHide: true },
          (error) => (error ? reject(error) : resolve()),
        ),
      );
    else child.kill('SIGKILL');
    await exited;
  }
  async close() {
    for (const child of this.children) await this.stop(child);
    if (path.dirname(this.directory) !== path.resolve('../.cache/auth-browser'))
      throw new Error('Unsafe fixture cleanup path');
    await rm(this.directory, { recursive: true, force: true });
  }
}

async function login(page: Page, origin: string, name: string) {
  await page.goto(origin + '/?view=cases');
  await page
    .getByRole('button', { name: 'Sign in with fictional issuer', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Fictional local issuer', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name, exact: true }).click();
  await expect(
    page.getByText(`Signed in: ${name}.`, { exact: false }),
  ).toBeVisible();
}

test('Fictional OIDC session, case history, actual API restart and logout', async ({
  playwright,
}, info) => {
  const fixture = new Fixture();
  let browser:
    Awaited<ReturnType<typeof playwright.chromium.launch>> | undefined;
  try {
    await fixture.start();
    const spki = (
      await readFile(path.join(fixture.directory, 'spki.txt'), 'utf8')
    ).trim();
    browser = await playwright.chromium.launch({
      args: [`--ignore-certificate-errors-spki-list=${spki}`],
    });
    const context = await browser.newContext({
      ...info.project.use,
      baseURL: fixture.origin,
    });
    const page = await context.newPage();
    await login(page, fixture.origin, 'Fictional Steward');
    await expect(page.getByLabel('Local demo session')).toHaveCount(0);
    const cookies = await context.cookies();
    const session = cookies.find((c) => c.name === '__Host-dis_os_session');
    expect(session?.secure).toBe(true);
    expect(session?.httpOnly).toBe(true);
    await page.getByText('Create a decision case', { exact: true }).click();
    const form = page.getByRole('form', { name: 'Create case', exact: true });
    await form
      .getByLabel('Case title', { exact: true })
      .fill('Authenticated fictional workshop');
    await form
      .getByLabel('Decision question')
      .fill('Which fictional workshop option?');
    await form.getByLabel('Options (one per line)').fill('Stay\nstay');
    await form
      .getByRole('button', { name: 'Create case', exact: true })
      .click();
    await expect(form.getByRole('alert')).toContainText(/duplicate|unique/i);
    await expect(form.getByLabel('Case title', { exact: true })).toHaveValue(
      'Authenticated fictional workshop',
    );
    await form.getByLabel('Options (one per line)').fill('Stay\nExpand');
    await form
      .getByRole('button', { name: 'Create case', exact: true })
      .click();
    await expect(
      page.getByRole('button', { name: 'Reload case', exact: true }),
    ).toBeVisible();
    const before = await page.evaluate(async () => {
      const response = await fetch('/api/cases');
      return (await response.json()) as { id: string; version: number }[];
    });
    expect(before).toHaveLength(1);
    await fixture.stop(fixture.api!);
    await fixture.startAPI();
    await page.reload();
    await expect(
      page.getByText('Signed in: Fictional Steward.', { exact: false }),
    ).toBeVisible();
    const after = await page.evaluate(
      async () =>
        (await fetch('/api/cases')).json() as Promise<
          { id: string; version: number }[]
        >,
    );
    expect(after).toEqual(before);
    await page
      .getByRole('button', { name: /Authenticated fictional workshop/ })
      .click();
    await expect(
      page.getByRole('button', { name: 'Reload case', exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: info.outputPath('authenticated-restarted-history.png'),
      fullPage: true,
    });
    await page
      .getByRole('button', { name: 'Sign out locally', exact: true })
      .click();
    await expect(
      page.getByRole('button', {
        name: 'Sign in with fictional issuer',
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Reload case', exact: true }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(async () => (await fetch('/api/cases')).status),
    ).toBe(401);
    await page.goBack();
    await expect(
      page.getByRole('button', { name: 'Reload case', exact: true }),
    ).toHaveCount(0);
  } finally {
    if (browser) await browser.close();
    await fixture.close();
  }
});

test('Fictional pending/Viewer boundaries, keyboard, 320px and native 200% zoom', async ({
  playwright,
}, info) => {
  const fixture = new Fixture();
  let browser:
    Awaited<ReturnType<typeof playwright.chromium.launch>> | undefined;
  let zoom: Awaited<ReturnType<typeof nativeZoomWindow>> | undefined;
  try {
    await fixture.start();
    markPhase('Viewer fixture services ready');
    const spki = (
      await readFile(path.join(fixture.directory, 'spki.txt'), 'utf8')
    ).trim();
    browser = await playwright.chromium.launch({
      args: [`--ignore-certificate-errors-spki-list=${spki}`],
    });
    const context = await browser.newContext({
      ...info.project.use,
      baseURL: fixture.origin,
    });
    const page = await context.newPage();
    await login(page, fixture.origin, 'Fictional Pending');
    markPhase('pending identity verified');
    await expect(page.getByText(/Access pending: select/)).toBeVisible();
    await expect(
      page.getByText('Create a decision case', { exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole('button', { name: 'Sign out locally', exact: true })
      .click();
    await login(page, fixture.origin, 'Fictional Viewer');
    markPhase('Viewer identity verified');
    await expect(
      page.getByRole('heading', { name: 'Decision cases', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('Create a decision case', { exact: true }),
    ).toHaveCount(0);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.screenshot({
      path: info.outputPath('viewer-320-before-check.png'),
      fullPage: true,
    });
    await writeFile(
      info.outputPath('layout-boundaries.json'),
      JSON.stringify(
        await page.evaluate(() =>
          Array.from(document.querySelectorAll('*'))
            .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
            .map((el) => ({
              tag: el.tagName,
              class: el.className,
              width: el.getBoundingClientRect().width,
              right: el.getBoundingClientRect().right,
            })),
        ),
        null,
        2,
      ),
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const reload = page.getByRole('button', {
      name: 'Reload account status',
      exact: true,
    });
    await reload.focus();
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Active workspace')).toBeFocused();
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.screenshot({
      path: info.outputPath('viewer-320px.png'),
      fullPage: true,
    });
    markPhase('Viewer keyboard narrow layout and axe complete');
    zoom = await nativeZoomWindow(
      fixture.origin + '/?view=cases',
      [`--ignore-certificate-errors-spki-list=${spki}`],
      path.join(fixture.directory, 'private-zoom-profile'),
    );
    expect(
      (
        await stat(path.join(fixture.directory, 'private-zoom-profile'))
      ).isDirectory(),
    ).toBe(true);
    expect(await readdir(info.outputDir)).not.toContain('quant-zoom-profile');
    await zoom.context.addCookies(await context.cookies());
    await zoom.page.reload();
    await expect(
      zoom.page.getByRole('heading', { name: 'Decision cases', exact: true }),
    ).toBeVisible();
    expect(
      await zoom.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await zoom.page.screenshot({
      path: info.outputPath('viewer-native-200.png'),
      fullPage: true,
    });
    markPhase('native 200 percent assertions complete');
    await page
      .getByRole('button', { name: 'Sign out all local sessions', exact: true })
      .click();
    await expect(
      page.getByRole('button', {
        name: 'Sign in with fictional issuer',
        exact: true,
      }),
    ).toBeVisible();
    markPhase('logout-all accepted and primary browser anonymous');
    await zoom.page
      .getByRole('button', { name: 'Reload account status', exact: true })
      .click();
    await expect(
      zoom.page.getByRole('button', {
        name: 'Sign in with fictional issuer',
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      zoom.page.getByRole('heading', { name: 'Decision cases', exact: true }),
    ).toHaveCount(0);
    markPhase('second browser verified anonymous and content absent');
  } finally {
    markPhase('before native context cleanup');
    if (zoom) await zoom.context.close();
    markPhase('native context cleanup complete');
    if (browser) await browser.close();
    markPhase('main browser cleanup complete');
    await fixture.close();
    markPhase('owned service and private fixture cleanup complete');
  }
});

test('Management newer denial owns publication after held success and logout; fresh login recovers', async ({
  playwright,
}, info) => {
  const fixture = new Fixture();
  let browser:
    Awaited<ReturnType<typeof playwright.chromium.launch>> | undefined;
  let release: (() => void) | undefined;
  try {
    await fixture.start();
    const spki = (
      await readFile(path.join(fixture.directory, 'spki.txt'), 'utf8')
    ).trim();
    browser = await playwright.chromium.launch({
      args: [`--ignore-certificate-errors-spki-list=${spki}`],
    });
    const context = await browser.newContext({ ...info.project.use });
    const page = await context.newPage();
    await login(page, fixture.origin, 'Fictional Identity Manager');
    const held = await page.evaluate(async () => {
      const r = await fetch('/api/auth/management');
      return {
        status: r.status,
        headers: Object.fromEntries(r.headers),
        body: await r.text(),
      };
    });
    expect(held.status).toBe(200);
    let acquired!: () => void;
    const ready = new Promise<void>((r) => {
      acquired = r;
    });
    const gate = new Promise<void>((r) => {
      release = r;
    });
    let requests = 0;
    await page.route('**/api/auth/management', async (route) => {
      if (++requests === 1) {
        acquired();
        await gate;
        await route.fulfill(held);
      } else await route.continue();
    });
    const inspect = page.getByRole('button', {
      name: 'Inspect fixture memberships',
    });
    await inspect.click();
    await ready;
    expect(
      await page.evaluate(async () => {
        const s = await (await fetch('/api/auth/session')).json();
        return (
          await fetch('/api/auth/logout', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-DIS-OS-CSRF': s.csrf,
            },
            body: '{}',
          })
        ).status;
      }),
    ).toBe(200);
    await inspect.click();
    const denied = page.getByRole('alert').filter({
      hasText: 'Recent sign-in and explicit management capability required.',
    });
    await expect(denied).toBeVisible();
    const oldDelivered = page.waitForResponse(
      (r) => r.url().endsWith('/api/auth/management') && r.status() === 200,
    );
    release?.();
    await oldDelivered;
    // A following browser action flushes the response publication before assertions.
    await inspect.focus();
    await expect(
      page.getByRole('form', { name: 'Change fictional membership' }),
    ).toHaveCount(0);
    await expect(denied).toBeVisible();
    await page.screenshot({
      path: info.outputPath('management-denial-retained.png'),
      fullPage: true,
    });
    await page.unroute('**/api/auth/management');
    await page.getByRole('button', { name: 'Reload account status' }).click();
    await expect(
      page.getByRole('button', {
        name: 'Sign in with fictional issuer',
        exact: true,
      }),
    ).toBeVisible();
    await login(page, fixture.origin, 'Fictional Identity Manager');
    await inspect.click();
    await expect(
      page.getByRole('form', { name: 'Change fictional membership' }),
    ).toBeVisible();
    await page
      .getByRole('button', { name: 'Sign out locally', exact: true })
      .click();
    await expect(
      page.getByRole('form', { name: 'Change fictional membership' }),
    ).toHaveCount(0);
  } finally {
    release?.();
    if (browser) await browser.close();
    await fixture.close();
  }
});
