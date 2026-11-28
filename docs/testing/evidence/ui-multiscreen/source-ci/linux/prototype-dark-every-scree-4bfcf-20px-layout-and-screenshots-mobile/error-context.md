# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: prototype.spec.ts >> dark: every screen and case stage has landmarks, contrast, 320px layout and screenshots
- Location: tests/prototype.spec.ts:283:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.screenshot: Test timeout of 30000ms exceeded.
Call log:
  - taking page screenshot
  - waiting for fonts to load...
  - fonts loaded

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - link "Skip to current task" [ref=e4] [cursor=pointer]:
    - /url: "#journey-main"
  - region "Prototype boundary" [ref=e5]:
    - strong [ref=e6]: Interactive prototype
    - generic [ref=e7]: Fictional data · no API writes · work resets on reload
    - link "Open existing application" [ref=e8] [cursor=pointer]:
      - /url: /
  - banner [ref=e9]:
    - link "DIS-OS Home" [ref=e10] [cursor=pointer]:
      - /url: "#/home"
      - text: DIS-OS
      - generic [ref=e11]: Home
    - navigation "Global navigation" [ref=e13]:
      - link "Home" [ref=e14] [cursor=pointer]:
        - /url: "#/home"
      - link "Decisions" [ref=e15] [cursor=pointer]:
        - /url: "#/decisions"
      - link "References" [ref=e16] [cursor=pointer]:
        - /url: "#/references"
      - link "Activity" [ref=e17] [cursor=pointer]:
        - /url: "#/activity"
      - link "Settings" [ref=e18] [cursor=pointer]:
        - /url: "#/settings"
    - generic [ref=e19]:
      - text: Prototype role
      - combobox "Prototype role" [ref=e20]:
        - option "Analyst preview" [selected]
        - option "Viewer preview"
  - generic [ref=e21]:
    - complementary "Case and decision stages" [ref=e22]:
      - link "← All decisions" [ref=e23] [cursor=pointer]:
        - /url: "#/decisions"
      - paragraph [ref=e24]: Capacity · case v1
      - strong [ref=e25]: Meridian workshops
      - navigation "Decision stages" [ref=e26]:
        - link "01 Overview" [ref=e27] [cursor=pointer]:
          - /url: "#/decisions/meridian/overview"
          - generic [ref=e28]: "01"
          - text: Overview
        - link "02 Evidence" [ref=e29] [cursor=pointer]:
          - /url: "#/decisions/meridian/evidence"
          - generic [ref=e30]: "02"
          - text: Evidence
        - link "03 Analysis & council" [ref=e31] [cursor=pointer]:
          - /url: "#/decisions/meridian/analysis"
          - generic [ref=e32]: "03"
          - text: Analysis & council
        - link "04 Compare" [ref=e33] [cursor=pointer]:
          - /url: "#/decisions/meridian/compare"
          - generic [ref=e34]: "04"
          - text: Compare
        - link "05 Your choice" [ref=e35] [cursor=pointer]:
          - /url: "#/decisions/meridian/choice"
          - generic [ref=e36]: "05"
          - text: Your choice
        - link "06 Roadmap & outcomes" [ref=e37] [cursor=pointer]:
          - /url: "#/decisions/meridian/roadmap"
          - generic [ref=e38]: "06"
          - text: Roadmap & outcomes
      - paragraph [ref=e39]: Your choice stays yours. A recommendation is a proposal.
    - main [active] [ref=e40]:
      - generic [ref=e41]:
        - generic [ref=e42]:
          - paragraph [ref=e43]: Meridian workshops / Your choice
          - heading "Should Meridian expand its workshop, or test demand with a smaller pilot first?" [level=1] [ref=e44]
        - button "Hide context" [expanded] [ref=e45] [cursor=pointer]
      - status [ref=e46]: Fictional workspace loaded. No API writes.
      - paragraph [ref=e47]: "Synthetic, unassessed fixtures cannot support factual claims. Unknown: Room availability and supplier costs. No action or approval is executed here."
      - generic [ref=e48]:
        - heading "You make the decision." [level=2] [ref=e49]
        - paragraph [ref=e50]:
          - text: The simulated recommendation remains
          - strong [ref=e51]: Run a small pilot
          - text: . You may choose differently.
        - generic [ref=e52]:
          - group "Choose an option explicitly" [ref=e53]:
            - generic [ref=e55] [cursor=pointer]:
              - radio "Run a small pilot" [ref=e56]
              - text: Run a small pilot
            - generic [ref=e57] [cursor=pointer]:
              - radio "Expand the workshop" [ref=e58]
              - text: Expand the workshop
          - generic [ref=e59]:
            - text: Why this choice?
            - textbox "Why this choice?" [ref=e60]
          - paragraph [ref=e61]: Drafts stay in this tab during navigation. Reload resets all work.
          - button "Record prototype choice" [ref=e62] [cursor=pointer]
        - link "Review roadmap risks" [ref=e63] [cursor=pointer]:
          - /url: "#/decisions/meridian/roadmap"
          - text: Review roadmap risks
          - generic [aria-hidden] [ref=e64]: →
    - complementary "Contextual decision details" [ref=e65]:
      - heading "Decision context" [level=2] [ref=e66]
      - paragraph [ref=e67]: Meridian workshops
      - generic [ref=e68]:
        - heading "Exact evidence link" [level=3] [ref=e69]
        - paragraph [ref=e70]: No excerpt linked yet.
      - generic [ref=e71]:
        - heading "Explicit assumption" [level=3] [ref=e72]
        - paragraph [ref=e73]: A small trial may reveal useful demand signals.
      - generic [ref=e74]:
        - heading "Current choice" [level=3] [ref=e75]
        - paragraph [ref=e76]: No explicit choice recorded.
      - paragraph [ref=e77]: Fictional, synthetic and unassessed. A readable record is not factual authority.
  - contentinfo [ref=e78]: Direction A · founder-selected · simulated, illustrative workspace · no production identity or storage
```

# Test source

```ts
  201 |   await page.goForward();
  202 |   await expect(page.getByRole('heading', { level: 1 })).toContainText(
  203 |     'Harbour',
  204 |   );
  205 |   await page.reload();
  206 |   await expect(page.getByRole('heading', { level: 1 })).toContainText(
  207 |     'Harbour',
  208 |   );
  209 |   await page.getByRole('link', { name: 'All decisions' }).click();
  210 |   await page.getByLabel('Decision status').selectOption('Needs review');
  211 |   await expect(page.locator('.decision-list article')).toHaveCount(1);
  212 |   await page.getByLabel('Find a decision').fill('no-match');
  213 |   await expect(
  214 |     page.getByText('No decisions match these filters.'),
  215 |   ).toBeVisible();
  216 |   await page.getByRole('button', { name: 'Clear decision filters' }).click();
  217 |   await expect(page.locator('.decision-list article')).toHaveCount(2);
  218 |   await page.getByRole('link', { name: 'DIS-OS Home', exact: true }).click();
  219 |   await expect(page).toHaveURL(/#\/home$/);
  220 |   await page.evaluate(() => {
  221 |     location.hash = '/references/meridian/1';
  222 |   });
  223 |   await page.reload();
  224 |   await expect(page.getByRole('main')).toContainText('Historical content');
  225 |   await expect(page.getByRole('main')).toContainText(
  226 |     'Fictional capacity note v1',
  227 |   );
  228 |   await page.evaluate(() => {
  229 |     location.hash = '/unknown';
  230 |   });
  231 |   await expect(
  232 |     page.getByRole('heading', { name: 'Page not found' }),
  233 |   ).toBeVisible();
  234 | });
  235 | 
  236 | test('System default listens to OS changes; only appearance persists, explicit themes override OS', async ({
  237 |   page,
  238 | }) => {
  239 |   await page.emulateMedia({ colorScheme: 'light' });
  240 |   await page.goto('/prototype.html#/settings');
  241 |   await expect(page.getByLabel('System', { exact: true })).toBeChecked();
  242 |   await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'light');
  243 |   await page.emulateMedia({ colorScheme: 'dark' });
  244 |   await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'dark');
  245 |   await page.getByLabel('Light', { exact: true }).check();
  246 |   await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'light');
  247 |   await page.reload();
  248 |   await expect(page.getByLabel('Light', { exact: true })).toBeChecked();
  249 |   await page.getByLabel('Dark', { exact: true }).check();
  250 |   await page.emulateMedia({ colorScheme: 'light' });
  251 |   await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'dark');
  252 |   expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({
  253 |     [appearanceKey]: 'dark',
  254 |   });
  255 |   await page.getByLabel('System', { exact: true }).check();
  256 |   await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'light');
  257 |   await page.evaluate(
  258 |     (key) => localStorage.setItem(key, 'invalid'),
  259 |     appearanceKey,
  260 |   );
  261 |   await page.reload();
  262 |   await expect(page.getByLabel('System', { exact: true })).toBeChecked();
  263 |   await page.addInitScript(() => {
  264 |     Storage.prototype.getItem = () => {
  265 |       throw new Error('storage disabled fixture');
  266 |     };
  267 |     Storage.prototype.setItem = () => {
  268 |       throw new Error('storage disabled fixture');
  269 |     };
  270 |   });
  271 |   await page.reload();
  272 |   await expect(page.getByLabel('System', { exact: true })).toBeChecked();
  273 |   await page.getByLabel('Dark', { exact: true }).check();
  274 |   await expect(page.locator('.journey')).toHaveAttribute('data-theme', 'dark');
  275 |   await expect(
  276 |     page.getByText(
  277 |       'Browser storage is unavailable. Appearance works for this tab only.',
  278 |     ),
  279 |   ).toBeVisible();
  280 | });
  281 | 
  282 | for (const theme of ['light', 'dark']) {
  283 |   test(`${theme}: every screen and case stage has landmarks, contrast, 320px layout and screenshots`, async ({
  284 |     page,
  285 |   }) => {
  286 |     await page.emulateMedia({
  287 |       colorScheme: theme as 'light' | 'dark',
  288 |       reducedMotion: 'reduce',
  289 |     });
  290 |     await page.goto('/prototype.html#/home');
  291 |     for (const path of paths) {
  292 |       await page.evaluate((value) => {
  293 |         location.hash = `/${value}`;
  294 |       }, path);
  295 |       await expect(page).toHaveURL(new RegExp(`#/${path}$`));
  296 |       await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  297 |       await expect(page.getByRole('main')).toHaveCount(1);
  298 |       await page.setViewportSize({ width: 1440, height: 1000 });
  299 |       await noOverflow(page);
  300 |       expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
> 301 |       await page.screenshot({
      |                  ^ Error: page.screenshot: Test timeout of 30000ms exceeded.
  302 |         path: test
  303 |           .info()
  304 |           .outputPath(`${theme}-${path.replaceAll('/', '-')}-desktop.png`),
  305 |         fullPage: true,
  306 |       });
  307 |       await page.setViewportSize({ width: 320, height: 844 });
  308 |       await noOverflow(page);
  309 |       for (const number of await page.locator('.stage-number').all()) {
  310 |         expect(
  311 |           await number.evaluate(
  312 |             (el) =>
  313 |               el.getBoundingClientRect().height <=
  314 |               parseFloat(getComputedStyle(el).lineHeight) + 1,
  315 |           ),
  316 |         ).toBe(true);
  317 |       }
  318 |       expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  319 |       await page.screenshot({
  320 |         path: test
  321 |           .info()
  322 |           .outputPath(`${theme}-${path.replaceAll('/', '-')}-320.png`),
  323 |         fullPage: true,
  324 |       });
  325 |     }
  326 |   });
  327 | }
  328 | 
  329 | test('keyboard navigation, context collapse, mobile drawers, focus return, reduced motion and native 200 percent', async ({
  330 |   page,
  331 | }) => {
  332 |   await page.goto('/prototype.html#/decisions/meridian/evidence');
  333 |   await page.keyboard.press('Tab');
  334 |   await expect(
  335 |     page.getByRole('link', { name: 'Skip to current task' }),
  336 |   ).toBeFocused();
  337 |   await page.keyboard.press('Enter');
  338 |   await expect(page.getByRole('main')).toBeFocused();
  339 |   await page.setViewportSize({ width: 1440, height: 1000 });
  340 |   await page.getByRole('button', { name: 'Hide context', exact: true }).click();
  341 |   await expect(
  342 |     page.getByRole('complementary', { name: 'Contextual decision details' }),
  343 |   ).toBeHidden();
  344 |   await expect(page.locator('.persistent-warning')).toBeVisible();
  345 |   await page.getByRole('button', { name: 'Show context', exact: true }).click();
  346 |   await expect(
  347 |     page.getByRole('complementary', { name: 'Contextual decision details' }),
  348 |   ).toBeVisible();
  349 |   await page.setViewportSize({ width: 320, height: 844 });
  350 |   await page.getByRole('button', { name: 'Open decision context' }).focus();
  351 |   await page.keyboard.press('Enter');
  352 |   await expect(
  353 |     page.getByRole('dialog', { name: 'Decision context', exact: true }),
  354 |   ).toBeVisible();
  355 |   expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  356 |   await page.keyboard.press('Escape');
  357 |   await expect(
  358 |     page.getByRole('button', { name: 'Open decision context' }),
  359 |   ).toBeFocused();
  360 |   await page.getByRole('button', { name: 'Open navigation' }).focus();
  361 |   await page.keyboard.press('Enter');
  362 |   await expect(
  363 |     page.getByRole('dialog', { name: 'Workspace navigation' }),
  364 |   ).toBeVisible();
  365 |   await page.keyboard.press('Escape');
  366 |   await expect(
  367 |     page.getByRole('button', { name: 'Open navigation' }),
  368 |   ).toBeFocused();
  369 |   await page.getByRole('button', { name: 'Open navigation' }).click();
  370 |   await page
  371 |     .getByRole('dialog')
  372 |     .getByRole('link', { name: 'Settings', exact: true })
  373 |     .click();
  374 |   await expect(page.getByRole('dialog')).toHaveCount(0);
  375 |   await expect(page.getByRole('main')).toBeFocused();
  376 |   await page.emulateMedia({ reducedMotion: 'reduce' });
  377 |   expect(
  378 |     await page.evaluate(
  379 |       () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  380 |     ),
  381 |   ).toBe(true);
  382 |   const zoom = await nativeZoomWindow(
  383 |     `${test.info().project.use.baseURL}/prototype.html#/decisions/meridian/evidence`,
  384 |   );
  385 |   try {
  386 |     expect(zoom.factor).toBe(2);
  387 |     for (const theme of ['light', 'dark'] as const) {
  388 |       await zoom.page.evaluate(() => {
  389 |         location.hash = '/decisions/meridian/evidence';
  390 |       });
  391 |       await zoom.page.emulateMedia({ colorScheme: theme });
  392 |       await expect(zoom.page.getByRole('heading', { level: 1 })).toHaveText(
  393 |         question,
  394 |       );
  395 |       await noOverflow(zoom.page);
  396 |       await zoom.page
  397 |         .getByRole('button', { name: 'Inspect historical v1', exact: true })
  398 |         .focus();
  399 |       await zoom.page.keyboard.press('Enter');
  400 |       await expect(zoom.page.getByRole('dialog')).toContainText(
  401 |         'Historical content',
```