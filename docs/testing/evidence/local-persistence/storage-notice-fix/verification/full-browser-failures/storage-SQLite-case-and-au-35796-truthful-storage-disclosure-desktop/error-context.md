# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: storage.spec.ts >> SQLite case and audit survive an API process restart with truthful storage disclosure
- Location: tests\storage.spec.ts:41:1

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 0

Call Log:
- Timeout 5000ms exceeded while waiting on the predicate
```

# Test source

```ts
  1   | import { test, expect, type BrowserContext } from '@playwright/test';
  2   | import AxeBuilder from '@axe-core/playwright';
  3   | import { execFile, spawn, type ChildProcess } from 'node:child_process';
  4   | import { once } from 'node:events';
  5   | import { mkdtemp, rm, writeFile } from 'node:fs/promises';
  6   | import { createServer } from 'node:net';
  7   | import os from 'node:os';
  8   | import path from 'node:path';
  9   | import { nativeZoomWindow } from './native-zoom';
  10  |
  11  | async function freePort() {
  12  |   const server = createServer();
  13  |   server.listen(0, '127.0.0.1');
  14  |   await once(server, 'listening');
  15  |   const address = server.address();
  16  |   if (!address || typeof address === 'string')
  17  |     throw new Error('No isolated port');
  18  |   const port = address.port;
  19  |   await new Promise<void>((resolve, reject) =>
  20  |     server.close((error) => (error ? reject(error) : resolve())),
  21  |   );
  22  |   return port;
  23  | }
  24  |
  25  | async function stop(child: ChildProcess) {
  26  |   if (child.exitCode !== null) return;
  27  |   const exited = once(child, 'exit');
  28  |   if (process.platform === 'win32') {
  29  |     await new Promise<void>((resolve, reject) =>
  30  |       execFile(
  31  |         'taskkill',
  32  |         ['/PID', String(child.pid), '/T', '/F'],
  33  |         { windowsHide: true },
  34  |         (error) => (error ? reject(error) : resolve()),
  35  |       ),
  36  |     );
  37  |   } else child.kill('SIGKILL');
  38  |   await exited;
  39  | }
  40  |
  41  | test('SQLite case and audit survive an API process restart with truthful storage disclosure', async ({
  42  |   page,
  43  |   context,
  44  |   request,
  45  | }, info) => {
  46  |   const directory = await mkdtemp(
  47  |     path.join(os.tmpdir(), 'dis-os-sqlite-browser-'),
  48  |   );
  49  |   if (
  50  |     path.dirname(directory) !== path.resolve(os.tmpdir()) ||
  51  |     !path.basename(directory).startsWith('dis-os-sqlite-browser-')
  52  |   )
  53  |     throw new Error('Unsafe fixture cleanup path');
  54  |   const port = await freePort();
  55  |   const upstream = `http://127.0.0.1:${port}`;
  56  |   const python = path.resolve(
  57  |     '../backend/.venv',
  58  |     process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
  59  |   );
  60  |   let child: ChildProcess | undefined;
  61  |   async function launch(mode = 'sqlite') {
  62  |     child = spawn(
  63  |       python,
  64  |       [
  65  |         '-m',
  66  |         'uvicorn',
  67  |         'dis_os.api:create_app',
  68  |         '--factory',
  69  |         '--host',
  70  |         '127.0.0.1',
  71  |         '--port',
  72  |         String(port),
  73  |       ],
  74  |       {
  75  |         cwd: path.resolve('../backend'),
  76  |         env: {
  77  |           ...process.env,
  78  |           DIS_OS_STORAGE: mode,
  79  |           DIS_OS_DATA_PATH: path.join(directory, 'demo.sqlite3'),
  80  |           DIS_OS_WEB_ORIGIN: String(info.project.use.baseURL),
  81  |         },
  82  |         windowsHide: true,
  83  |         stdio: 'pipe',
  84  |       },
  85  |     );
  86  |     let logs = '';
  87  |     child.stderr?.on('data', (chunk) => {
  88  |       logs += String(chunk);
  89  |     });
  90  |     child.stdout?.resume();
  91  |     await expect
  92  |       .poll(async () => {
  93  |         if (child?.exitCode !== null) throw new Error(logs);
  94  |         try {
  95  |           return (await request.get(upstream + '/api/health')).status();
  96  |         } catch {
  97  |           return 0;
  98  |         }
  99  |       })
> 100 |       .toBe(200);
      |        ^ Error: expect(received).toBe(expected) // Object.is equality
  101 |   }
  102 |   async function forward(browser: BrowserContext) {
  103 |     await browser.route('**/api/**', async (route) => {
  104 |       const original = route.request();
  105 |       const url = new URL(original.url());
  106 |       const headers = { ...original.headers() };
  107 |       delete headers.host;
  108 |       try {
  109 |         const response = await request.fetch(
  110 |           upstream + url.pathname + url.search,
  111 |           {
  112 |             method: original.method(),
  113 |             headers,
  114 |             data: original.postDataBuffer() ?? undefined,
  115 |           },
  116 |         );
  117 |         await route.fulfill({ response });
  118 |       } catch {
  119 |         // An intentional owned-API outage is delivered to the browser as a
  120 |         // network failure, rather than an uncaught route-handler exception.
  121 |         await route.abort('connectionrefused');
  122 |       }
  123 |     });
  124 |   }
  125 |   try {
  126 |     await launch();
  127 |     await forward(context);
  128 |     await page.goto('/?view=cases');
  129 |     await expect(page.getByLabel('Storage mode')).toContainText(
  130 |       'Local SQLite storage',
  131 |     );
  132 |     await page.getByText('Create a decision case', { exact: true }).click();
  133 |     const form = page.getByRole('form', { name: 'Create case', exact: true });
  134 |     const title = `Fictional restart ${info.project.name}`;
  135 |     await form.getByLabel('Case title', { exact: true }).fill(title);
  136 |     await form
  137 |       .getByLabel('Decision question')
  138 |       .fill('Which fictional workshop option?');
  139 |     await form
  140 |       .getByRole('button', { name: 'Create case', exact: true })
  141 |       .click();
  142 |     await expect(
  143 |       page.getByRole('heading', { name: title, exact: true }),
  144 |     ).toBeVisible();
  145 |     const url = page.url();
  146 |     await page.waitForLoadState('networkidle');
  147 |     // End old-page requests before intentionally terminating its isolated API.
  148 |     await page.goto('about:blank');
  149 |     const current = child;
  150 |     if (!current) throw new Error('Missing owned API');
  151 |     await stop(current);
  152 |     await launch();
  153 |     await page.goto(url);
  154 |     await expect(
  155 |       page.getByRole('heading', { name: title, exact: true }),
  156 |     ).toBeVisible();
  157 |     await page.getByLabel('Local demo session').selectOption('steward');
  158 |     await page.getByRole('button', { name: 'Load case audit' }).click();
  159 |     await expect(page.locator('.audit-list')).toContainText(
  160 |       'Created decision case',
  161 |     );
  162 |     // Keep the document alive while replacing only our owned API at the same address.
  163 |     await page.waitForLoadState('networkidle');
  164 |     if (!child) throw new Error('Missing owned API');
  165 |     await stop(child);
  166 |     await page.getByLabel('Local demo session').selectOption('analyst');
  167 |     await expect(page.getByLabel('Storage mode')).toContainText(
  168 |       'Storage mode unavailable',
  169 |     );
  170 |     await launch('memory');
  171 |     await page.getByLabel('Local demo session').selectOption('viewer');
  172 |     await page.getByRole('button', { name: 'Show accessible cases' }).click();
  173 |     await expect(page.getByLabel('Storage mode')).toContainText(
  174 |       'In-memory storage',
  175 |     );
  176 |     await page.screenshot({
  177 |       path: info.outputPath('mode-memory.png'),
  178 |       fullPage: true,
  179 |     });
  180 |     await page.waitForLoadState('networkidle');
  181 |     if (!child) throw new Error('Missing owned API');
  182 |     await stop(child);
  183 |     await launch('sqlite');
  184 |     await page.getByLabel('Local demo session').selectOption('steward');
  185 |     await expect(page.getByLabel('Storage mode')).toContainText(
  186 |       'Local SQLite storage',
  187 |     );
  188 |     await page.screenshot({
  189 |       path: info.outputPath('mode-sqlite-recovered.png'),
  190 |       fullPage: true,
  191 |     });
  192 |     await page.setViewportSize({ width: 320, height: 800 });
  193 |     expect(
  194 |       await page.evaluate(
  195 |         () => document.documentElement.scrollWidth <= innerWidth,
  196 |       ),
  197 |     ).toBe(true);
  198 |     expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  199 |     await page.screenshot({
  200 |       path: info.outputPath('sqlite-restarted-320.png'),
```
