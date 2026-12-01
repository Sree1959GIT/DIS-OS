# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: authentication.spec.ts >> Fictional pending/Viewer boundaries, keyboard, 320px and native 200% zoom
- Location: tests\authentication.spec.ts:399:1

# Error details

```
Error: Fixture api readiness exceeded 5000ms
```

# Test source

```ts
  82  |     await expect(
  83  |       page.getByText('Create a decision case', { exact: true }),
  84  |     ).toHaveCount(0);
  85  |     await page
  86  |       .getByRole('button', { name: 'Sign out locally', exact: true })
  87  |       .click();
  88  |     await login(page, fixture.origin, 'Fictional Identity Manager');
  89  |     markPhase('separate fictional manager sign-in');
  90  |     await expect(
  91  |       page.getByRole('heading', { name: 'Decision cases', exact: true }),
  92  |     ).toHaveCount(0);
  93  |     await page
  94  |       .getByRole('button', { name: 'Inspect fixture memberships' })
  95  |       .click();
  96  |     const form = page.getByRole('form', {
  97  |       name: 'Change fictional membership',
  98  |     });
  99  |     await form
  100 |       .getByLabel('Fictional account', { exact: true })
  101 |       .selectOption({ label: 'Fictional Viewer' });
  102 |     await form
  103 |       .getByLabel('Business role', { exact: true })
  104 |       .selectOption('analyst');
  105 |     await form
  106 |       .getByLabel('Change reason', { exact: true })
  107 |       .fill('Explicit fictional membership review');
  108 |     const saved = page.waitForResponse(
  109 |       (response) =>
  110 |         response.url().endsWith('/api/auth/memberships') &&
  111 |         response.request().method() === 'POST',
  112 |     );
  113 |     await form
  114 |       .getByRole('button', { name: 'Save membership and revoke sessions' })
  115 |       .click();
  116 |     expect((await saved).status()).toBe(200);
  117 |     markPhase('explicit membership change accepted');
  118 |     await page.setViewportSize({ width: 320, height: 740 });
  119 |     expect(
  120 |       await page.evaluate(
  121 |         () => document.documentElement.scrollWidth <= innerWidth,
  122 |       ),
  123 |     ).toBe(true);
  124 |     await page.screenshot({
  125 |       path: info.outputPath('fixture-management-320.png'),
  126 |       fullPage: true,
  127 |     });
  128 |   } finally {
  129 |     if (browser) await browser.close();
  130 |     await fixture.close();
  131 |   }
  132 | });
  133 |
  134 | async function freePort() {
  135 |   const server = createServer();
  136 |   server.listen(0, '127.0.0.1');
  137 |   await once(server, 'listening');
  138 |   const address = server.address();
  139 |   if (!address || typeof address === 'string')
  140 |     throw new Error('No fixture port');
  141 |   await new Promise<void>((resolve, reject) =>
  142 |     server.close((error) => (error ? reject(error) : resolve())),
  143 |   );
  144 |   return address.port;
  145 | }
  146 |
  147 | class Fixture {
  148 |   children = new Set<ChildProcess>();
  149 |   api?: ChildProcess;
  150 |   origin = '';
  151 |   directory = path.resolve('../.cache/auth-browser', randomUUID());
  152 |   config = path.join(this.directory, 'config.json');
  153 |   python = path.resolve(
  154 |     '../backend/.venv',
  155 |     process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
  156 |   );
  157 |   observations: object[] = [];
  158 |   async command(args: string[], name: string, server = false) {
  159 |     const child = spawn(
  160 |       this.python,
  161 |       ['-m', 'dis_os.local_auth_fixture', ...args],
  162 |       {
  163 |         cwd: path.resolve('../backend'),
  164 |         windowsHide: true,
  165 |         stdio: 'pipe',
  166 |         env: { ...process.env, PYTHONUNBUFFERED: '1' },
  167 |       },
  168 |     );
  169 |     this.children.add(child);
  170 |     let stdout = '';
  171 |     let stderr = '';
  172 |     const started = performance.now();
  173 |     child.stdout.on('data', (chunk) => {
  174 |       stdout += String(chunk);
  175 |     });
  176 |     child.stderr.on('data', (chunk) => {
  177 |       stderr += String(chunk);
  178 |     });
  179 |     try {
  180 |       await new Promise<void>((resolve, reject) => {
  181 |         const timer = setTimeout(
> 182 |           () => reject(new Error(`Fixture ${name} readiness exceeded 5000ms`)),
      |                        ^ Error: Fixture api readiness exceeded 5000ms
  183 |           5000,
  184 |         );
  185 |         child.once('error', (error) => {
  186 |           clearTimeout(timer);
  187 |           reject(error);
  188 |         });
  189 |         child.once('exit', (code) => {
  190 |           clearTimeout(timer);
  191 |           if (code === 0 && !server) resolve();
  192 |           else reject(new Error(`Fixture ${name} exited ${code}: ${stderr}`));
  193 |         });
  194 |         if (server)
  195 |           child.stderr.on('data', () => {
  196 |             if (stderr.includes('Uvicorn running on ')) {
  197 |               clearTimeout(timer);
  198 |               resolve();
  199 |             }
  200 |           });
  201 |       });
  202 |     } finally {
  203 |       this.observations.push({
  204 |         name,
  205 |         elapsedMs: performance.now() - started,
  206 |         pid: child.pid,
  207 |         exit: child.exitCode,
  208 |         stdout,
  209 |         stderr,
  210 |       });
  211 |       await writeFile(
  212 |         test.info().outputPath('auth-startups.json'),
  213 |         JSON.stringify(this.observations, null, 2),
  214 |       );
  215 |     }
  216 |     return child;
  217 |   }
  218 |   async start() {
  219 |     const app = await freePort();
  220 |     const issuer = await freePort();
  221 |     this.origin = `https://127.0.0.1:${app}`;
  222 |     await this.command(
  223 |       [
  224 |         'prepare',
  225 |         '--directory',
  226 |         this.directory,
  227 |         '--app-port',
  228 |         String(app),
  229 |         '--issuer-port',
  230 |         String(issuer),
  231 |       ],
  232 |       'prepare',
  233 |     );
  234 |     await this.command(['issuer', '--config', this.config], 'issuer', true);
  235 |     await this.startAPI();
  236 |   }
  237 |   async startAPI() {
  238 |     this.api = await this.command(
  239 |       ['api', '--config', this.config],
  240 |       'api',
  241 |       true,
  242 |     );
  243 |     const ca = await readFile(path.join(this.directory, 'tls.pem'));
  244 |     const health = await new Promise<string>((resolve, reject) => {
  245 |       const request = httpsRequest(
  246 |         `${this.origin}/api/health`,
  247 |         { ca },
  248 |         (response) => {
  249 |           let body = '';
  250 |           response.on('data', (c) => {
  251 |             body += String(c);
  252 |           });
  253 |           response.on('end', () => resolve(body));
  254 |         },
  255 |       );
  256 |       request.once('error', reject);
  257 |       request.end();
  258 |     });
  259 |     expect(JSON.parse(health).mode).toBe('local_authenticated');
  260 |   }
  261 |   async stop(child: ChildProcess) {
  262 |     if (child.exitCode !== null || child.signalCode !== null) return;
  263 |     const exited = once(child, 'exit');
  264 |     if (process.platform === 'win32')
  265 |       await new Promise<void>((resolve, reject) =>
  266 |         execFile(
  267 |           'taskkill',
  268 |           ['/PID', String(child.pid), '/T', '/F'],
  269 |           { windowsHide: true },
  270 |           (error) => (error ? reject(error) : resolve()),
  271 |         ),
  272 |       );
  273 |     else child.kill('SIGKILL');
  274 |     await exited;
  275 |   }
  276 |   async close() {
  277 |     for (const child of this.children) await this.stop(child);
  278 |     if (path.dirname(this.directory) !== path.resolve('../.cache/auth-browser'))
  279 |       throw new Error('Unsafe fixture cleanup path');
  280 |     await rm(this.directory, { recursive: true, force: true });
  281 |   }
  282 | }
```
