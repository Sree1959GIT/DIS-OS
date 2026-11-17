import { test, expect, type Page, type Route } from '@playwright/test';
import type { RunView } from '../src/council-api';
import { nativeZoomWindow } from './native-zoom';

const statement =
  'Fictional eligibility response fixture — never real evidence.';
const headers = { Authorization: 'Bearer demo-analyst' };
async function setup(
  page: Page,
  options: { duration?: number; failure?: boolean } = {},
) {
  const created = await page.request.post('/api/cases', {
    headers,
    data: {
      title: `Acceptance fixes ${test.info().project.name}`,
      question: 'Which fictional option should be inspected?',
      options: ['A', 'B'],
      constraints: ['No real data'],
      access_class: 'internal',
    },
  });
  expect(created.status()).toBe(201);
  const c = await created.json();
  const base = `/api/cases/${c.id}/council`;
  let response = await page.request.post(base + '/teams', {
    headers,
    data: { expected_case_version: 1, reason: 'Fictional acceptance fixture' },
  });
  expect(response.status()).toBe(201);
  let plan = await response.json();
  if (options.duration || options.failure) {
    response = await page.request.put(`${base}/teams/${plan.id}`, {
      headers,
      data: {
        expected_version: 1,
        members: plan.members.map((m: { specialist: string }) =>
          m.specialist === 'business_analyst' && options.failure
            ? { ...m, simulation: 'fail' }
            : m,
        ),
        limits: {
          ...plan.limits,
          duration_ms: options.duration ?? plan.limits.duration_ms,
        },
        reason: 'Explicit bounded failure fixture',
      },
    });
    expect(response.status()).toBe(200);
    plan = await response.json();
  }
  response = await page.request.post(`${base}/teams/${plan.id}/runs`, {
    headers,
    data: {
      expected_team_version: plan.version,
      approved: true,
      idempotency_key: crypto.randomUUID(),
      reason: 'User approved fictional verification fixture',
    },
  });
  expect(response.status()).toBe(202);
  const id = (await response.json()).run.id;
  let result: RunView | undefined;
  await expect
    .poll(async () => {
      const r = await page.request.get(`${base}/runs/${id}`, { headers });
      expect(r.status()).toBe(200);
      result = (await r.json()) as RunView;
      return result.run.status;
    })
    .not.toMatch(/^(queued|running)$/);
  return { id, caseId: c.id, view: result!, url: `/?view=cases&case=${c.id}` };
}
// Browser transport fixtures exercise display/reconciliation, not source promotion.
// Genuine eligibility, revocation and release are covered through backend adapters.
function fixture(original: RunView, withheld = false): RunView {
  const v = structuredClone(original);
  const claim = {
    id: 'response-fixture',
    statement,
    citations: [
      { record_id: '00000000-0000-0000-0000-000000008888', version: 2 },
    ],
  };
  v.run.outputs = (v.run.outputs ?? []).map((o) =>
    o.specialist === 'evidence_librarian' ? { ...o, claims: [claim] } : o,
  );
  if (v.run.advisor) v.run.advisor.claims = [claim];
  if (withheld) {
    v.current_eligibility = 'withheld';
    v.disclosure_allowed = false;
    v.current_verification = {
      policy_version: 'business-1.3',
      checked_at: '2026-11-18T10:00:00Z',
      passed: false,
      issues: [
        {
          specialist: 'evidence_librarian',
          code: 'ineligible_evidence',
          message: 'Fictional evidence became stale',
        },
      ],
    };
    v.notice =
      'Current policy withholds analysis; original history is retained.';
  }
  return v;
}
const panel = (page: Page) =>
  page.getByRole('region', { name: 'Specialist council', exact: true });
async function fulfill(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

test('selected quotations and Advisor reconcile on refresh/reopen and disappear on denial', async ({
  page,
}) => {
  const data = await setup(page);
  let mode: 'fresh' | 'withheld' | 'denied' = 'fresh';
  await page.route(/\/council\/runs(?:\/[^/?]+)?$/, async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const list = new URL(route.request().url()).pathname.endsWith('/runs');
    if (mode === 'denied')
      return fulfill(
        route,
        list ? 200 : 403,
        list ? [] : { detail: 'Fictional record access revoked' },
      );
    return fulfill(
      route,
      200,
      list
        ? [fixture(data.view, mode === 'withheld')]
        : fixture(data.view, mode === 'withheld'),
    );
  });
  await page.goto(data.url);
  await panel(page)
    .getByRole('button', { name: new RegExp(data.id) })
    .click();
  const run = panel(page).getByRole('article', { name: 'Council run' });
  const quote = () =>
    run
      .locator('.council-analysis')
      .last()
      .getByText(statement, { exact: false });
  await expect(quote()).toBeVisible();
  mode = 'withheld';
  await panel(page)
    .getByRole('button', { name: 'Retry / refresh council history' })
    .click();
  await expect(
    panel(page).getByRole('heading', {
      name: 'Current release eligibility: withheld',
    }),
  ).toBeVisible();
  await expect(quote()).toHaveCount(0);
  await expect(
    run.getByRole('heading', {
      name: 'Execution verification: passed at execution time',
    }),
  ).toBeVisible();
  await expect(run.getByText(/Fictional evidence became stale/)).toBeVisible();
  await panel(page)
    .getByRole('button', { name: new RegExp(data.id) })
    .click();
  await expect(quote()).toHaveCount(0);
  await expect(
    run.getByRole('heading', { name: 'Current release eligibility: withheld' }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath('fix-stale-current-withheld.png'),
    fullPage: true,
  });
  mode = 'denied';
  await panel(page)
    .getByRole('button', { name: 'Retry / refresh council history' })
    .click();
  await expect(panel(page).getByRole('alert')).toContainText(
    'Fictional record access revoked',
  );
  await expect(
    panel(page).getByRole('article', { name: 'Council run' }),
  ).toHaveCount(0);
  await expect(panel(page).getByText(statement, { exact: false })).toHaveCount(
    0,
  );
  await page.screenshot({
    path: test.info().outputPath('fix-revoked-no-analysis.png'),
    fullPage: true,
  });
});

test('successful retry clears a history outage and an old failed response cannot restore it', async ({
  page,
}) => {
  const data = await setup(page);
  let outage = true;
  await page.route(/\/council\/runs$/, async (route) =>
    outage
      ? fulfill(route, 503, { detail: 'Fictional history outage' })
      : route.continue(),
  );
  await page.goto(data.url);
  await expect(panel(page).getByRole('alert')).toContainText(
    'Fictional history outage',
  );
  outage = false;
  await panel(page)
    .getByRole('button', { name: 'Retry / refresh council history' })
    .click();
  await expect(
    panel(page).getByRole('button', { name: new RegExp(data.id) }),
  ).toBeVisible();
  await expect(panel(page).getByRole('alert')).toHaveCount(0);
  await page.unroute(/\/council\/runs$/);
  let ready!: () => void, release!: () => void, done!: () => void;
  const held = new Promise<void>((r) => (ready = r)),
    gate = new Promise<void>((r) => (release = r)),
    finished = new Promise<void>((r) => (done = r));
  await page.route(/\/council\/runs$/, async (route) => {
    if (route.request().headers().authorization === 'Bearer demo-analyst') {
      ready();
      await gate;
      try {
        await fulfill(route, 503, { detail: 'Obsolete late outage' });
      } catch {
        /* the obsolete request was aborted */
      } finally {
        done();
      }
    } else await route.continue();
  });
  try {
    await page.reload();
    await held;
    await page.getByLabel('Local demo session').selectOption('viewer');
    await expect(
      panel(page).getByRole('button', { name: new RegExp(data.id) }),
    ).toBeVisible();
    release();
    await finished;
    await expect(panel(page).getByRole('alert')).toHaveCount(0);
    await page.screenshot({
      path: test.info().outputPath('fix-retry-late-outage-cleared.png'),
      fullPage: true,
    });
  } finally {
    release();
    await page.unroute(/\/council\/runs$/);
  }
});

test('late allowed read cannot restore quotations or clear a newer denied session', async ({
  page,
}) => {
  const data = await setup(page);
  let hold = false;
  let ready!: () => void, release!: () => void, done!: () => void;
  const held = new Promise<void>((r) => (ready = r)),
    gate = new Promise<void>((r) => (release = r)),
    finished = new Promise<void>((r) => (done = r));
  await page.route(/\/council\/runs(?:\/[^/?]+)?$/, async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const list = new URL(route.request().url()).pathname.endsWith('/runs');
    const viewer =
      route.request().headers().authorization === 'Bearer demo-viewer';
    if (viewer && !list)
      return fulfill(route, 403, { detail: 'Current session access denied' });
    if (hold && !list && !viewer) {
      ready();
      await gate;
      try {
        await fulfill(route, 200, fixture(data.view));
      } catch {
        /* obsolete request aborted */
      } finally {
        done();
      }
      return;
    }
    return fulfill(
      route,
      200,
      list ? [fixture(data.view)] : fixture(data.view),
    );
  });
  try {
    await page.goto(data.url);
    await panel(page)
      .getByRole('button', { name: new RegExp(data.id) })
      .click();
    await expect(
      panel(page).getByText(statement, { exact: false }).last(),
    ).toBeVisible();
    hold = true;
    await panel(page)
      .getByRole('button', { name: new RegExp(data.id) })
      .click();
    await held;
    await expect(
      panel(page).getByText(statement, { exact: false }),
    ).toHaveCount(0);
    await page.getByLabel('Local demo session').selectOption('viewer');
    await panel(page)
      .getByRole('button', { name: new RegExp(data.id) })
      .click();
    await expect(panel(page).getByRole('alert')).toContainText(
      'Current session access denied',
    );
    release();
    await finished;
    await expect(
      panel(page).getByText(statement, { exact: false }),
    ).toHaveCount(0);
    await expect(
      panel(page).getByRole('article', { name: 'Council run' }),
    ).toHaveCount(0);
    await expect(panel(page).getByRole('alert')).toContainText(
      'Current session access denied',
    );
    await page.screenshot({
      path: test.info().outputPath('fix-late-allowed-response-withheld.png'),
      fullPage: true,
    });
  } finally {
    release();
  }
});

test('timeout is not a verification pass; partial completion has an accurate execution pass', async ({
  page,
}) => {
  const timed = await setup(page, { duration: 100 });
  expect(timed.view.run.verification).toBeNull();
  expect(timed.view.execution_verification_status).toBe('not_started');
  await page.goto(timed.url);
  await panel(page)
    .getByRole('button', { name: new RegExp(timed.id) })
    .focus();
  await page.keyboard.press('Enter');
  let run = panel(page).getByRole('article', { name: 'Council run' });
  await expect(
    run.getByRole('heading', { name: 'Execution verification: not started' }),
  ).toBeVisible();
  await expect(
    run.getByRole('heading', {
      name: 'Current release eligibility: not assessed',
    }),
  ).toBeVisible();
  await expect(run.getByText(/Risk.*interrupted.*attempt 1/)).toBeVisible();
  await expect(run.getByText(/Not executed/)).toHaveCount(0);
  await run.screenshot({
    path: test.info().outputPath('fix-timeout-truthful-status.png'),
  });
  const zoom = await nativeZoomWindow(
    new URL(timed.url, 'http://127.0.0.1:15173').href,
  );
  try {
    const p = panel(zoom.page);
    await p.getByRole('button', { name: new RegExp(timed.id) }).focus();
    await zoom.page.keyboard.press('Enter');
    await expect(
      p.getByRole('heading', { name: 'Execution verification: not started' }),
    ).toBeVisible();
    expect(
      await zoom.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await zoom.page.screenshot({
      path: test.info().outputPath('fix-status-native-200.png'),
      fullPage: true,
    });
  } finally {
    await zoom.context.close();
  }
  const partial = await setup(page, { failure: true });
  expect(partial.view.run.status).toBe('partial');
  await page.goto(partial.url);
  await panel(page)
    .getByRole('button', { name: new RegExp(partial.id) })
    .click();
  run = panel(page).getByRole('article', { name: 'Council run' });
  await expect(run.getByRole('alert')).toContainText('Partial result');
  await expect(
    run.getByRole('heading', {
      name: 'Execution verification: passed at execution time',
    }),
  ).toBeVisible();
  await expect(
    run.getByRole('heading', { name: 'Current release eligibility: eligible' }),
  ).toBeVisible();
  await run.screenshot({
    path: test.info().outputPath('fix-partial-verification-passed.png'),
  });
});
