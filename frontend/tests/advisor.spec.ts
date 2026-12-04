import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { officeExample } from '../src/AdvisorEntry';
import { nativeZoomWindow } from './native-zoom';
import { cleanupAll } from './cleanup.mjs';
import {
  seed,
  seedApproved,
  date,
  local,
  get,
  fillObservation,
} from './stage4b-fixtures';

async function stage(page: Page, name: string) {
  await page
    .getByRole('navigation', { name: 'Decision journey' })
    .getByRole('link', { name })
    .click();
}

test('intent, exact proposal approval, simulated discussion, divergent choice and roadmap entry', async ({
  page,
}) => {
  let starts = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/runs'))
      starts++;
  });
  await page.goto('/?view=advisor');
  await expect(
    page.getByRole('heading', { name: 'What decision are you facing?' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Try the fictional office decision' })
    .click();
  await page
    .getByLabel('What would a good outcome look like?')
    .fill('Learn demand while protecting our fictional team.');
  await page
    .getByRole('button', { name: 'Review my decision summary' })
    .click();
  await expect(
    page.getByText('Learn demand while protecting our fictional team.', {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Correct my understanding' }).click();
  await expect(
    page.getByLabel('What would a good outcome look like?'),
  ).toHaveValue('Learn demand while protecting our fictional team.');
  await page
    .getByRole('button', { name: 'Review my decision summary' })
    .click();
  await page
    .getByRole('button', { name: 'Continue to workspace access' })
    .click();
  await page
    .getByRole('button', { name: 'Save this business decision', exact: true })
    .click();
  await page.getByRole('link', { name: 'Open the decision journey' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    officeExample.question,
  );
  await page.screenshot({
    path: test.info().outputPath('advisor-understanding.png'),
    fullPage: true,
  });
  await stage(page, '2. Evidence & assumptions');
  await page.goBack();
  await expect(
    page.getByRole('region', { name: 'Understood decision', exact: true }),
  ).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole('region', { name: 'Sources and evidence', exact: true }),
  ).toBeVisible();
  expect(starts).toBe(0);
  await stage(page, '3. Analysis & perspectives');
  const council = page.getByRole('region', {
    name: 'Specialist council',
    exact: true,
  });
  await expect(
    council.getByRole('combobox', { name: 'Review depth', exact: true }),
  ).toHaveValue('standard');
  await council
    .getByRole('combobox', { name: 'Review depth', exact: true })
    .selectOption('quick');
  await council
    .getByLabel('Proposal / amendment reason')
    .fill('Review this exact fictional office decision');
  await council
    .getByRole('button', { name: 'Propose team', exact: true })
    .click();
  await expect(
    council.getByRole('heading', { name: /Team v1 · registry/ }),
  ).toBeVisible();
  await council
    .getByText('Exact captured inputs · case v1', { exact: true })
    .click();
  await expect(
    council.getByText(/Captured user goal: Learn demand/),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath('advisor-proposal.png'),
    fullPage: true,
  });
  expect(starts).toBe(0);
  await council
    .getByLabel('I approve this saved team, bounds and exact snapshot')
    .check();
  await council
    .getByLabel('Execution reason', { exact: true })
    .fill('Approve bounded fictional perspectives only');
  await council
    .getByRole('button', {
      name: 'Approve and run simulated council',
      exact: true,
    })
    .click();
  const run = council.getByRole('article', { name: 'Council run' });
  await expect(
    run.getByText('Run status: completed', { exact: true }),
  ).toBeVisible();
  expect(starts).toBe(1);
  const id = new URL(page.url()).searchParams.get('case')!;
  const runs = await get(page, `/api/cases/${id}/council/runs`);
  expect(runs).toHaveLength(1);
  expect(runs[0].run.status).toBe('completed');
  expect(runs[0].execution_verification_status).toBe('passed');
  expect(runs[0].run.team.snapshot.case.intent.desired_outcome).toBe(
    'Learn demand while protecting our fictional team.',
  );
  await stage(page, '4. Compare & choose');
  await expect(
    page.getByRole('region', { name: 'Option discussion guide' }),
  ).toContainText('Staffing and operating costs are unknown.');
  const decision = page.getByRole('region', {
    name: 'Decision commitments',
    exact: true,
  });
  await decision
    .getByText('Compare options and freeze commitments', { exact: true })
    .click();
  const comparison = decision.getByRole('form', {
    name: 'Freeze option comparison',
  });
  await comparison
    .getByLabel('Execution-verified council snapshot')
    .selectOption(runs[0].run.id);
  await comparison
    .getByRole('button', { name: /Load fictional comparison example/ })
    .click();
  await comparison
    .getByLabel('Original recommendation (user assessment)')
    .selectOption('Open a small office');
  await comparison
    .getByLabel('Recommendation rationale')
    .fill(
      'Explicit fictional preference, conditional on capacity; not advice.',
    );
  await comparison
    .getByLabel('Comparison save reason')
    .fill('Reviewed toy assessments; costs remain unknown');
  await comparison
    .getByRole('checkbox', { name: /I acknowledge these are fictional/ })
    .check();
  await comparison
    .getByRole('button', { name: 'Freeze comparison', exact: true })
    .click();
  const choice = decision.getByRole('form', {
    name: 'Record explicit user choice',
  });
  await expect(choice.getByLabel('Your explicit option')).toHaveValue('');
  await choice
    .getByLabel('Your explicit option')
    .selectOption('Serve remotely');
  await choice
    .getByLabel('Why you chose this option')
    .fill(
      'I prefer a reversible fictional test despite the separate recommendation.',
    );
  await choice.getByRole('button', { name: 'Record user selection' }).click();
  await expect(
    decision.getByRole('heading', {
      name: 'Explicit user choice: Serve remotely',
    }),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath('advisor-choice.png'),
    fullPage: true,
  });
  await stage(page, '5. Roadmap & review');
  const roadmap = page.getByRole('region', {
    name: 'Confirmed roadmaps and outcome review',
    exact: true,
  });
  await roadmap
    .getByText('Plan the chosen option and review outcomes', { exact: true })
    .click();
  const selections = await get(page, `/api/cases/${id}/commitments`);
  const selected = selections.find(
    (r: { kind: string }) => r.kind === 'selection',
  );
  await roadmap
    .getByLabel('Inspect an exact selection or forecast')
    .selectOption(selected.id);
  const draft = roadmap.getByRole('form', {
    name: 'Draft SMART roadmap',
    exact: true,
  });
  await draft
    .getByLabel('Roadmap title', { exact: true })
    .fill('Fictional remote-delivery pilot');
  await draft.getByLabel('Roadmap review date (local)').fill(local(date(5)));
  await draft
    .getByLabel('Roadmap save reason')
    .fill('Record an honest draft; owners and evidence still needed');
  await draft.getByRole('checkbox').check();
  await draft.getByRole('button', { name: 'Save roadmap draft' }).click();
  await expect(roadmap).toContainText('Unknown');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    officeExample.question,
  );
  expect(starts).toBe(1);
  await stage(page, '1. Understand');
  await expect(
    page.getByText('Learn demand while protecting our fictional team.', {
      exact: true,
    }),
  ).toBeVisible();
});

test('governed roadmap confirmation and approval stay separate inside the advisor', async ({
  page,
}) => {
  // Existing approved-history fixture supplies unrelated council/comparison prerequisites.
  const f = await seed(page);
  const plan = await seedApproved(page, f);
  await page.goto(`/?view=advisor&case=${f.c.id}&stage=4`);
  const panel = page.getByRole('region', {
    name: 'Confirmed roadmaps and outcome review',
    exact: true,
  });
  await panel
    .getByText('Plan the chosen option and review outcomes', { exact: true })
    .click();
  await panel
    .getByLabel('Inspect an exact selection or forecast')
    .selectOption(f.selection.id);
  await panel
    .getByRole('button', { name: new RegExp(`Inspect roadmap · ${plan.id}`) })
    .click();
  await expect(panel).toContainText('Current roadmap status: approved.');
  await panel
    .getByRole('button', { name: 'Amend roadmap as a new revision' })
    .click();
  const form = panel.getByRole('form', { name: 'Amend roadmap', exact: true });
  // Keep the same exact user selection, while making a new explicit plan revision.
  await form
    .getByLabel('Roadmap title', { exact: true })
    .fill('Fictional pilot with explicit warning review');
  await form
    .getByLabel('Added risks (or explicit none identified)', { exact: true })
    .fill('User identifies a new review-delay risk');
  await form
    .getByLabel('Roadmap save reason')
    .fill('Explicitly amend this exact plan; retain chosen option');
  await form.getByRole('checkbox').check();
  await form.getByRole('button', { name: 'Save amended draft' }).click();
  await expect(
    panel.getByRole('form', { name: 'Approve confirmed roadmap' }),
  ).toHaveCount(0);
  const confirmation = panel.getByRole('form', {
    name: 'Confirm roadmap risks and chosen option',
  });
  await expect(confirmation.getByRole('checkbox')).toHaveCount(2);
  for (const checkbox of await confirmation.getByRole('checkbox').all())
    await checkbox.check();
  await confirmation
    .getByLabel('Risk confirmation reason')
    .fill('Explicitly acknowledge this fictional risk revision');
  await confirmation
    .getByRole('button', { name: 'Confirm exact roadmap and risks' })
    .click();
  const approval = panel.getByRole('form', {
    name: 'Approve confirmed roadmap',
  });
  await approval
    .getByLabel('Roadmap approval reason')
    .fill('Separately approve this exact fictional plan');
  await approval
    .getByRole('button', { name: 'Approve this confirmed roadmap' })
    .click();
  await expect(panel).toContainText('Current roadmap status: approved.');
  await page.screenshot({
    path: test.info().outputPath('advisor-roadmap.png'),
    fullPage: true,
  });
  await panel
    .getByLabel('Inspect an exact selection or forecast')
    .selectOption(f.forecasts[0].id);
  const observation = panel.getByRole('form', {
    name: 'Append forecast observation',
    exact: true,
  });
  const now = new Date().toISOString();
  await fillObservation(observation, {
    state: 'not_yet_due',
    event: now,
    available: now,
  });
  await observation
    .getByRole('button', { name: 'Append observation', exact: true })
    .click();
  const review = await get(page, f.base + '/review');
  expect(
    review.outcomes.rows.find(
      (r: { forecast: { record_id: string } }) =>
        r.forecast.record_id === f.forecasts[0].id,
    ).state,
  ).toBe('not_yet_due');
  await page.reload();
  await panel
    .getByText('Plan the chosen option and review outcomes', { exact: true })
    .click();
  await expect(panel).toContainText('not yet due');
});

test('anonymous exploration, withheld access, Viewer, narrow layout, keyboard and native zoom', async ({
  page,
  baseURL,
}) => {
  await page.goto('/?view=advisor');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Skip to decision advisor' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.setViewportSize({ width: 320, height: 900 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath('advisor-320.png'),
    fullPage: true,
  });
  const zoom = await nativeZoomWindow(`${baseURL}/?view=advisor`);
  try {
    await expect(
      zoom.page.getByRole('heading', { name: 'What decision are you facing?' }),
    ).toBeVisible();
    await zoom.page
      .getByRole('button', { name: 'Try the fictional office decision' })
      .click();
    await expect(
      zoom.page.getByLabel('What would a good outcome look like?'),
    ).toBeVisible();
    await zoom.page.screenshot({
      path: test.info().outputPath('advisor-native-200.png'),
    });
    await zoom.page
      .getByRole('button', { name: 'Review my decision summary' })
      .click();
    await expect(
      zoom.page.getByRole('heading', {
        name: 'Have I understood your decision?',
      }),
    ).toBeVisible();
    expect(
      (await new AxeBuilder({ page: zoom.page }).analyze()).violations,
    ).toEqual([]);
  } finally {
    await cleanupAll([() => zoom.context.close()]);
  }
  const f = await seed(page);
  await seedApproved(page, f);
  await page.goto(`/?view=advisor&case=${f.c.id}&stage=3`);
  await page.getByLabel('Local demo session').selectOption('viewer');
  await page
    .getByRole('region', { name: 'Decision commitments', exact: true })
    .getByText('Compare options and freeze commitments', { exact: true })
    .click();
  await expect(
    page.getByRole('form', { name: 'Freeze option comparison' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('form', { name: 'Record explicit user choice' }),
  ).toHaveCount(0);
  await expect(page.getByText(/Read-only access: inspect/)).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath('advisor-viewer.png'),
    fullPage: true,
  });
});
