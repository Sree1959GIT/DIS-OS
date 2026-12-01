# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: storage.spec.ts >> SQLite mode-switch: exact restart history or same-address mode switches
- Location: tests\storage.spec.ts:42:3

# Error details

```
Error: Owned API did not bind within 5000ms
```

# Test source

```ts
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
  41  | for (const scenario of ['restart', 'mode-switch'] as const) {
  42  |   test(`SQLite ${scenario}: exact restart history or same-address mode switches`, async ({
  43  |     page,
  44  |     context,
  45  |     request,
  46  |   }, info) => {
  47  |     const directory = await mkdtemp(
  48  |       path.join(os.tmpdir(), 'dis-os-sqlite-browser-'),
  49  |     );
  50  |     if (
  51  |       path.dirname(directory) !== path.resolve(os.tmpdir()) ||
  52  |       !path.basename(directory).startsWith('dis-os-sqlite-browser-')
  53  |     )
  54  |       throw new Error('Unsafe fixture cleanup path');
  55  |     const port = await freePort();
  56  |     const upstream = `http://127.0.0.1:${port}`;
  57  |     const python = path.resolve(
  58  |       '../backend/.venv',
  59  |       process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
  60  |     );
  61  |     let child: ChildProcess | undefined;
  62  |     const startups: object[] = [];
  63  |     async function launch(mode = 'sqlite') {
  64  |       child = spawn(
  65  |         python,
  66  |         [
  67  |           '-m',
  68  |           'uvicorn',
  69  |           'dis_os.api:create_app',
  70  |           '--factory',
  71  |           '--host',
  72  |           '127.0.0.1',
  73  |           '--port',
  74  |           String(port),
  75  |         ],
  76  |         {
  77  |           cwd: path.resolve('../backend'),
  78  |           env: {
  79  |             ...process.env,
  80  |             DIS_OS_STORAGE: mode,
  81  |             DIS_OS_DATA_PATH: path.join(directory, 'demo.sqlite3'),
  82  |             DIS_OS_WEB_ORIGIN: String(info.project.use.baseURL),
  83  |           },
  84  |           windowsHide: true,
  85  |           stdio: 'pipe',
  86  |         },
  87  |       );
  88  |       const started = performance.now();
  89  |       let stdout = '';
  90  |       let logs = '';
  91  |       let exit: { code: number | null; signal: string | null } | undefined;
  92  |       child.on('exit', (code, signal) => {
  93  |         exit = { code, signal };
  94  |       });
  95  |       child.stderr?.on('data', (chunk) => {
  96  |         logs += String(chunk);
  97  |       });
  98  |       child.stdout?.on('data', (chunk) => {
  99  |         stdout += String(chunk);
  100 |       });
  101 |       try {
  102 |         // Observe actual server binding rather than missing the final readiness
  103 |         // window between expect.poll's progressively spaced samples.
  104 |         await new Promise<void>((resolve, reject) => {
  105 |           const timer = setTimeout(
> 106 |             () => reject(new Error('Owned API did not bind within 5000ms')),
      |                          ^ Error: Owned API did not bind within 5000ms
  107 |             5000,
  108 |           );
  109 |           const bound = () => {
  110 |             if (logs.includes('Uvicorn running on ')) {
  111 |               clearTimeout(timer);
  112 |               resolve();
  113 |             }
  114 |           };
  115 |           child!.stderr?.on('data', bound);
  116 |           child!.once('exit', (code, signal) => {
  117 |             clearTimeout(timer);
  118 |             reject(new Error(`Owned API exited: ${code}/${signal}`));
  119 |           });
  120 |           child!.once('error', (error) => {
  121 |             clearTimeout(timer);
  122 |             reject(error);
  123 |           });
  124 |           bound();
  125 |         });
  126 |         expect((await request.get(upstream + '/api/health')).status()).toBe(
  127 |           200,
  128 |         );
  129 |       } finally {
  130 |         startups.push({
  131 |           mode,
  132 |           pid: child.pid,
  133 |           cwd: path.resolve('../backend'),
  134 |           upstream,
  135 |           elapsedMs: performance.now() - started,
  136 |           exit: exit ?? null,
  137 |           alive: child.exitCode === null,
  138 |           stdout,
  139 |           stderr: logs,
  140 |         });
  141 |         await writeFile(
  142 |           info.outputPath('api-startups.json'),
  143 |           JSON.stringify(startups, null, 2),
  144 |         );
  145 |       }
  146 |     }
  147 |     async function forward(browser: BrowserContext) {
  148 |       await browser.route('**/api/**', async (route) => {
  149 |         const original = route.request();
  150 |         const url = new URL(original.url());
  151 |         const headers = { ...original.headers() };
  152 |         delete headers.host;
  153 |         try {
  154 |           const response = await request.fetch(
  155 |             upstream + url.pathname + url.search,
  156 |             {
  157 |               method: original.method(),
  158 |               headers,
  159 |               data: original.postDataBuffer() ?? undefined,
  160 |             },
  161 |           );
  162 |           await route.fulfill({ response });
  163 |         } catch {
  164 |           // An intentional owned-API outage is delivered to the browser as a
  165 |           // network failure, rather than an uncaught route-handler exception.
  166 |           await route.abort('connectionrefused');
  167 |         }
  168 |       });
  169 |     }
  170 |     try {
  171 |       await launch();
  172 |       await forward(context);
  173 |       await page.goto('/?view=cases');
  174 |       await expect(page.getByLabel('Storage mode')).toContainText(
  175 |         'Local SQLite storage',
  176 |       );
  177 |       await page.getByText('Create a decision case', { exact: true }).click();
  178 |       const form = page.getByRole('form', { name: 'Create case', exact: true });
  179 |       const title = `Fictional restart ${info.project.name}`;
  180 |       await form.getByLabel('Case title', { exact: true }).fill(title);
  181 |       await form
  182 |         .getByLabel('Decision question')
  183 |         .fill('Which fictional workshop option?');
  184 |       await form
  185 |         .getByRole('button', { name: 'Create case', exact: true })
  186 |         .click();
  187 |       await expect(
  188 |         page.getByRole('heading', { name: title, exact: true }),
  189 |       ).toBeVisible();
  190 |       const url = page.url();
  191 |       await page.waitForLoadState('networkidle');
  192 |       if (scenario === 'restart') {
  193 |         // End old-page requests before intentionally terminating its isolated API.
  194 |         await page.goto('about:blank');
  195 |         const current = child;
  196 |         if (!current) throw new Error('Missing owned API');
  197 |         await stop(current);
  198 |         await launch();
  199 |         await page.goto(url);
  200 |         await expect(
  201 |           page.getByRole('heading', { name: title, exact: true }),
  202 |         ).toBeVisible();
  203 |         await page.getByLabel('Local demo session').selectOption('steward');
  204 |         await page.getByRole('button', { name: 'Load case audit' }).click();
  205 |         await expect(page.locator('.audit-list')).toContainText(
  206 |           'Created decision case',
```
