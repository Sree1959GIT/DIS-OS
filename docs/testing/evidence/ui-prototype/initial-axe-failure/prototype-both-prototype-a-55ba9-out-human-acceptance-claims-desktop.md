# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: prototype.spec.ts >> both prototype alternatives support keyboard,320px,reduced motion,axe and native200% without human acceptance claims
- Location: tests\prototype.spec.ts:126:1

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  -  1
+ Received  + 39

- Array []
+ Array [
+   Object {
+     "description": "Ensure all page content is contained by landmarks",
+     "help": "All page content should be contained by landmarks",
+     "helpUrl": "https://dequeuniversity.com/rules/axe/4.14/region?application=playwright",
+     "id": "region",
+     "impact": "moderate",
+     "nodes": Array [
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "isIframe": false,
+             },
+             "id": "region",
+             "impact": "moderate",
+             "message": "Some page content is not contained by landmarks",
+             "relatedNodes": Array [],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Some page content is not contained by landmarks",
+         "html": "<div class=\"prototype-banner\"><strong>Local prototype</strong><span>Fictional data · no API writes · resets on reload</span><a href=\"/\">Open existing application</a></div>",
+         "impact": "moderate",
+         "none": Array [],
+         "target": Array [
+           ".prototype-banner",
+         ],
+       },
+     ],
+     "tags": Array [
+       "cat.keyboard",
+       "best-practice",
+       "RGAAv4",
+       "RGAA-9.2.1",
+     ],
+   },
+ ]
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - link "Skip to current task" [ref=e4] [cursor=pointer]:
    - /url: "#journey-main"
  - generic [ref=e5]:
    - strong [ref=e6]: Local prototype
    - generic [ref=e7]: Fictional data · no API writes · resets on reload
    - link "Open existing application" [ref=e8] [cursor=pointer]:
      - /url: /
  - banner [ref=e9]:
    - link "DIS-OS" [ref=e10] [cursor=pointer]:
      - /url: /prototype.html
      - generic [aria-hidden] [ref=e11]: D·
      - text: DIS-OS
    - generic "Visual alternatives" [ref=e12]:
      - link "A · Editorial" [ref=e13] [cursor=pointer]:
        - /url: /prototype.html?direction=editorial
      - link "B · Analytical" [ref=e14] [cursor=pointer]:
        - /url: /prototype.html?direction=analytical
    - generic [ref=e15]:
      - text: Prototype role
      - combobox "Prototype role" [ref=e16]:
        - option "Analyst preview" [selected]
        - option "Viewer preview"
  - generic [ref=e17]:
    - complementary "Case and decision stages" [ref=e18]:
      - generic [ref=e19]:
        - generic [aria-hidden] [ref=e20]: M
        - generic [ref=e21]:
          - strong [ref=e22]: Meridian workshops
          - generic [ref=e23]: Capacity decision · case v1
      - paragraph [ref=e24]: Decision journey
      - navigation "Decision stages" [ref=e25]:
        - button "01 Case overview" [ref=e26] [cursor=pointer]:
          - generic [ref=e27]: "01"
          - generic [ref=e28]: Case overview
          - generic [aria-hidden] [ref=e29]: →
        - button "02 Evidence" [ref=e30] [cursor=pointer]:
          - generic [ref=e31]: "02"
          - generic [ref=e32]: Evidence
        - button "03 Compare options" [ref=e33] [cursor=pointer]:
          - generic [ref=e34]: "03"
          - generic [ref=e35]: Compare options
        - button "04 Your choice" [ref=e36] [cursor=pointer]:
          - generic [ref=e37]: "04"
          - generic [ref=e38]: Your choice
        - button "05 Roadmap review" [ref=e39] [cursor=pointer]:
          - generic [ref=e40]: "05"
          - generic [ref=e41]: Roadmap review
    - main [active] [ref=e42]:
      - generic [ref=e43]:
        - text: Cases
        - generic [aria-hidden] [ref=e44]: /
        - text: Meridian workshops
        - generic [aria-hidden] [ref=e45]: /
        - text: Case overview
      - generic [ref=e46]:
        - generic [ref=e47]:
          - paragraph [ref=e48]: Decision in progress
          - heading "Make room for the next step." [level=1] [ref=e49]
        - generic [ref=e50]: Local fixture only
      - paragraph [ref=e51]: Should Meridian expand its workshop, or test demand with a smaller pilot first?
      - paragraph [ref=e52]: Direction A — calm editorial · awaiting founder selection. Switching direction reloads this local fixture.
      - status [ref=e53]: Fictional fixture loaded. Nothing has been written to the API.
      - region "Review what the evidence actually says." [ref=e54]:
        - generic [ref=e55]:
          - paragraph [ref=e56]: Next useful action
          - heading "Review what the evidence actually says." [level=2] [ref=e57]
          - paragraph [ref=e58]: One fictional excerpt is available. Check its source and exact version before linking it to this case.
        - button "Review evidence" [ref=e59] [cursor=pointer]: Review evidence →
      - region "A reversible step before a bigger commitment" [ref=e60]:
        - generic [ref=e61]:
          - generic [ref=e62]: 01 / Brief
          - generic [ref=e63]: "Owner: Fictional Maya"
        - heading "A reversible step before a bigger commitment" [level=2] [ref=e64]
        - paragraph [ref=e65]: The objective is to explore workshop capacity while keeping the decision reversible. The brief is a fictional user statement, not a verified business assessment.
        - generic [ref=e66]:
          - generic [ref=e67]:
            - term [ref=e68]: Decision to make
            - definition [ref=e69]: Pilot first or expand now
          - generic [ref=e70]:
            - term [ref=e71]: Constraint
            - definition [ref=e72]: Do not commit unconfirmed capacity
          - generic [ref=e73]:
            - term [ref=e74]: Missing information
            - definition [ref=e75]: Room availability and supplier costs
          - generic [ref=e76]:
            - term [ref=e77]: Review trigger
            - definition [ref=e78]: A capacity check or a supplier quote
      - region "Two paths, different commitments" [ref=e79]:
        - generic [ref=e80]:
          - generic [ref=e81]: 02 / Alternatives
          - generic [ref=e82]: No option selected automatically
        - heading "Two paths, different commitments" [level=2] [ref=e83]
        - generic [ref=e84]:
          - article [ref=e85]:
            - generic [ref=e86]: A
            - heading "Run a small pilot" [level=3] [ref=e87]
            - paragraph [ref=e88]: A bounded trial with a smaller commitment. Demand may remain uncertain.
            - generic [ref=e89]: "Feasibility: unconfirmed"
          - article [ref=e90]:
            - generic [ref=e91]: B
            - heading "Expand the workshop" [level=3] [ref=e92]
            - paragraph [ref=e93]: More room, with greater commitment. Capacity and cost evidence are still missing.
            - generic [ref=e94]: "Feasibility: unconfirmed"
      - generic [ref=e95]: No real forecasts, probabilities or quantitative risk estimates have been supplied.
    - complementary "Context for this decision" [ref=e96]:
      - generic [ref=e97]:
        - heading "Keep in view" [level=2] [ref=e98]
        - generic [aria-hidden] [ref=e99]: ↗
      - generic [ref=e100]:
        - paragraph [ref=e101]: Evidence
        - heading "No excerpt linked yet" [level=3] [ref=e102]
        - paragraph [ref=e103]: Capacity review note · synthetic
        - button "Review available excerpt →" [ref=e104] [cursor=pointer]
      - generic [ref=e105]:
        - paragraph [ref=e106]: Explicit assumption
        - paragraph [ref=e107]: A smaller commitment is preferable while capacity is unknown.
        - generic [ref=e108]: User judgment · unverified
      - generic [ref=e109]:
        - paragraph [ref=e110]: Unresolved risk
        - heading "Capacity is not confirmed" [level=3] [ref=e111]
        - paragraph [ref=e112]: Collect a capacity check and supplier quote. Costs, likelihood and delivery dates remain unknown.
      - generic [ref=e113]:
        - paragraph [ref=e114]: Activity in this tab
        - list [ref=e115]:
          - listitem [ref=e116]: Fictional case v1 opened
      - paragraph [ref=e117]: This is a visual workflow preview. Role switching is illustrative. Backend authorization, audit and release controls remain in the existing application.
```

# Test source

```ts
  58  |       'Fictional preference: prioritize additional room, pending the capacity check.',
  59  |     );
  60  |   await page
  61  |     .getByRole('navigation', { name: 'Decision stages' })
  62  |     .getByRole('button', { name: /Compare options/ })
  63  |     .click();
  64  |   await page
  65  |     .getByRole('navigation', { name: 'Decision stages' })
  66  |     .getByRole('button', { name: /Your choice/ })
  67  |     .click();
  68  |   await expect(page.getByLabel('Why this choice?')).toHaveValue(
  69  |     /prioritize additional room/,
  70  |   );
  71  |   await page
  72  |     .getByRole('button', { name: 'Record prototype choice', exact: true })
  73  |     .click();
  74  |   await expect(page.getByRole('status')).toContainText(
  75  |     'recommendation has not changed',
  76  |   );
  77  |   await page
  78  |     .getByRole('button', { name: 'Review roadmap risks', exact: false })
  79  |     .click();
  80  |   await expect(
  81  |     page.getByText('Expansion introduces a larger commitment', {
  82  |       exact: false,
  83  |     }),
  84  |   ).toBeVisible();
  85  |   await page
  86  |     .getByRole('button', {
  87  |       name: 'Mark risks reviewed in prototype',
  88  |       exact: true,
  89  |     })
  90  |     .click();
  91  |   await expect(page.getByRole('status')).toContainText(
  92  |     'No roadmap was approved',
  93  |   );
  94  |   await expect(
  95  |     page.getByText('Approval unavailable here.', { exact: true }),
  96  |   ).toBeVisible();
  97  |   await page.screenshot({
  98  |     path: test.info().outputPath('prototype-roadmap.png'),
  99  |     fullPage: true,
  100 |   });
  101 |   await page
  102 |     .getByRole('navigation', { name: 'Decision stages' })
  103 |     .getByRole('button', { name: /Your choice/ })
  104 |     .click();
  105 |   await page
  106 |     .getByLabel('Why this choice?')
  107 |     .fill('Unsaved private-looking fixture draft');
  108 |   await page.getByLabel('Prototype role').selectOption('viewer');
  109 |   await expect(page.locator('form')).toHaveCount(0);
  110 |   await expect(
  111 |     page.getByRole('heading', { name: 'Expand the workshop', exact: true }),
  112 |   ).toBeVisible();
  113 |   await page.getByLabel('Prototype role').selectOption('analyst');
  114 |   await expect(page.getByLabel('Why this choice?')).toHaveValue('');
  115 |   await page.reload();
  116 |   await page
  117 |     .getByRole('navigation', { name: 'Decision stages' })
  118 |     .getByRole('button', { name: /Roadmap review/ })
  119 |     .click();
  120 |   await expect(
  121 |     page.getByText('No explicit choice has been recorded', { exact: false }),
  122 |   ).toBeVisible();
  123 |   expect(apiRequests).toEqual([]);
  124 | });
  125 | 
  126 | test('both prototype alternatives support keyboard,320px,reduced motion,axe and native200% without human acceptance claims', async ({
  127 |   page,
  128 | }) => {
  129 |   for (const direction of ['editorial', 'analytical']) {
  130 |     await page.goto(`/prototype.html?direction=${direction}`);
  131 |     await page.keyboard.press('Tab');
  132 |     await expect(
  133 |       page.getByRole('link', { name: 'Skip to current task' }),
  134 |     ).toBeFocused();
  135 |     await page.keyboard.press('Enter');
  136 |     await expect(page.getByRole('main')).toBeFocused();
  137 |     await page.setViewportSize({ width: 1440, height: 1000 });
  138 |     await page.screenshot({
  139 |       path: test.info().outputPath(`prototype-${direction}-desktop.png`),
  140 |     });
  141 |     await page.setViewportSize({ width: 320, height: 844 });
  142 |     expect(
  143 |       await page.evaluate(
  144 |         () => document.documentElement.scrollWidth <= innerWidth,
  145 |       ),
  146 |     ).toBe(true);
  147 |     await page.screenshot({
  148 |       path: test.info().outputPath(`prototype-${direction}-320.png`),
  149 |       fullPage: true,
  150 |     });
  151 |     await page.emulateMedia({ reducedMotion: 'reduce' });
  152 |     expect(
  153 |       await page.evaluate(
  154 |         () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  155 |       ),
  156 |     ).toBe(true);
  157 |     const scan = await new AxeBuilder({ page }).analyze();
> 158 |     expect(scan.violations).toEqual([]);
      |                             ^ Error: expect(received).toEqual(expected) // deep equality
  159 |   }
  160 |   const zoom = await nativeZoomWindow(
  161 |     `${test.info().project.use.baseURL}/prototype.html`,
  162 |   );
  163 |   try {
  164 |     await expect(
  165 |       zoom.page.getByRole('heading', { name: 'Make room for the next step.' }),
  166 |     ).toBeVisible();
  167 |     expect(
  168 |       await zoom.page.evaluate(
  169 |         () => document.documentElement.scrollWidth <= innerWidth,
  170 |       ),
  171 |     ).toBe(true);
  172 |     await zoom.page
  173 |       .getByRole('button', { name: 'Review evidence', exact: true })
  174 |       .focus();
  175 |     await zoom.page.keyboard.press('Enter');
  176 |     await zoom.page
  177 |       .getByRole('button', { name: 'Inspect historical v1', exact: true })
  178 |       .focus();
  179 |     await zoom.page.keyboard.press('Enter');
  180 |     await expect(zoom.page.getByRole('dialog')).toContainText(
  181 |       'Historical content',
  182 |     );
  183 |     await zoom.page.keyboard.press('Escape');
  184 |     await expect(
  185 |       zoom.page.getByRole('button', {
  186 |         name: 'Inspect historical v1',
  187 |         exact: true,
  188 |       }),
  189 |     ).toBeFocused();
  190 |     await zoom.page.screenshot({
  191 |       path: test.info().outputPath('prototype-native-200.png'),
  192 |       fullPage: true,
  193 |     });
  194 |     await writeFile(
  195 |       test.info().outputPath('prototype-native-200.json'),
  196 |       JSON.stringify(
  197 |         {
  198 |           factor: zoom.factor,
  199 |           geometry: await zoom.page.evaluate(() => ({
  200 |             width: innerWidth,
  201 |             dpr: devicePixelRatio,
  202 |             scrollWidth: document.documentElement.scrollWidth,
  203 |           })),
  204 |           notice:
  205 |             'Automated browser check; human screen-reader/comprehension acceptance remains unverified.',
  206 |         },
  207 |         null,
  208 |         2,
  209 |       ),
  210 |     );
  211 |   } finally {
  212 |     await zoom.context.close();
  213 |   }
  214 | });
  215 | 
```