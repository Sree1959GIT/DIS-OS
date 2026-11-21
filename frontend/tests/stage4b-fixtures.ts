import { expect, type Locator, type Page } from '@playwright/test';
import type { RoadmapData } from '../src/review-api';

export const headers = { Authorization: 'Bearer demo-analyst' };
export const date = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString();
export const local = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
};
export async function post(
  page: Page,
  path: string,
  data: unknown,
  status = 201,
) {
  const r = await page.request.post(path, { headers, data });
  expect(r.status(), await r.text()).toBe(status);
  return r.json();
}
export async function get(page: Page, path: string) {
  const r = await page.request.get(path, { headers });
  expect(r.status(), await r.text()).toBe(200);
  return r.json();
}
export const ref = (r: { id: string; version: number }) => ({
  record_id: r.id,
  version: r.version,
});
export async function seed(
  page: Page,
  {
    binary = false,
    two = false,
    calculation = false,
  }: { binary?: boolean; two?: boolean; calculation?: boolean } = {},
) {
  const c = await post(page, '/api/cases', {
    title: `Fictional4B ${Date.now()}`,
    question: 'Which fictional pilot should we choose?',
    options: ['Stay', 'Expand'],
    constraints: ['No real data or external execution'],
  });
  const base = `/api/cases/${c.id}`;
  const context = { unit: 'count', horizon_months: 1 };
  const specification = {
    engine: 'monte_carlo',
    model: 'independent_sum',
    context,
    variables: [
      {
        name: 'Toy100',
        distribution: 'uniform',
        low: { value: '100', context },
        high: { value: '100', context },
        coefficient: '1',
      },
    ],
    samples: 100,
    seed: 73,
  };
  const input = calculation
    ? await post(page, base + '/quantitative-inputs', {
        title: 'Fictional constant100',
        assumption_statement:
          'Explicit constant100 toy, not a measured outcome',
        assumptions_acknowledged: true,
        evidence: [],
        specification,
      })
    : null;
  const calc = input
    ? await post(page, base + '/calculations', {
        input: ref(input),
        reason: 'Independent constant100 oracle',
      })
    : null;
  const metric = calc?.output.metrics.find(
    (m: { name: string }) => m.name === 'p50',
  );
  if (metric) expect(metric.value).toBe('100.000000');
  const team = await post(page, base + '/council/teams', {
    expected_case_version: 1,
    calculations: calc ? [ref(calc)] : [],
    reason: 'Approve exact fictional inputs',
    adaptive: {
      depth: 'quick',
      rounds: 1,
      preparation_units: 4096,
      risk_units: 4096,
      verification_units: 4096,
    },
  });
  const start = await post(
    page,
    base + `/council/teams/${team.id}/runs`,
    {
      expected_team_version: 1,
      approved: true,
      idempotency_key: crypto.randomUUID(),
      reason: 'Explicit simulated fixture approval',
    },
    202,
  );
  await expect
    .poll(
      async () =>
        (await get(page, base + `/council/runs/${start.run.id}`)).run.status,
    )
    .toBe('completed');
  const assessment = (option: string) => ({
    option,
    feasibility: 'unknown',
    feasibility_reason: 'Needs user capacity review',
    resources: 'Unknown capacity',
    dependencies: 'Owner review',
    qualitative_risks: 'Explicit hypothetical capacity risk',
    quantitative_limitations: 'No justified risk probability',
    mitigation: 'Bound a pilot',
    mitigation_cost: { status: 'not_estimable', explanation: 'No real quote' },
    residual_risks: 'Capacity unknown',
    missing_information: 'Obtain assumptions',
  });
  const comparison = await post(page, base + '/comparisons', {
    expected_case_version: 1,
    council_run_id: start.run.id,
    idempotency_key: crypto.randomUUID(),
    reason: 'Freeze both fictional options',
    data: {
      objective: 'Bound a fictional pilot',
      options: ['Stay', 'Expand'].map(assessment),
      recommended_option: 'Stay',
      recommendation_reason: 'Explicit preference only',
      dissent: 'Expand may be preferable',
      uncertainty: 'No measured confidence',
      leading_indicators: ['Pilot report'],
      review_at: date(7),
      change_triggers: ['Capacity change'],
      assumptions: [
        { name: 'Capacity', value: 'Unknown', unit: 'qualitative' },
      ],
      acknowledged_illustrative: true,
    },
  });
  const selected = await post(
    page,
    base + `/comparisons/${comparison.summary.id}/selections`,
    {
      expected_case_version: 1,
      expected_comparison_version: 1,
      option: 'Expand',
      reason: 'I explicitly choose the other option',
      idempotency_key: crypto.randomUUID(),
    },
  );
  const forecasts = [];
  for (const point of binary ? (two ? ['0.8', '0.3'] : ['0.8']) : ['100']) {
    const result = await post(
      page,
      base + `/selections/${selected.summary.id}/forecasts`,
      {
        expected_case_version: 1,
        expected_selection_version: 1,
        idempotency_key: crypto.randomUUID(),
        reason: 'Frozen explicit fixture forecast',
        data: {
          option: 'Expand',
          status: 'estimable',
          metric: binary
            ? 'Pilot event occurs by target end'
            : 'Accepted pilot reports',
          population: 'Fictional workshop',
          outcome_type: binary ? 'binary_event' : 'continuous_point',
          resolution_rule: binary
            ? 'One if the named event occurs in this exact window; otherwise zero'
            : 'Count the accepted reports over this exact window at its end',
          direction: 'increase',
          context: {
            unit: binary ? 'probability' : 'count',
            horizon_months: 1,
          },
          target_start: date(1),
          baseline: '0',
          baseline_as_of: date(-1),
          method: calculation ? 'saved_calculation' : 'explicit_user_estimate',
          method_version: 'manual-fixture-1',
          point: calculation ? '100.000000' : point,
          calculation: calc
            ? {
                calculation: ref(calc),
                metric: 'p50',
                value: '100.000000',
                unit: 'count',
                applicability: 'Constant toy only, not real confidence',
              }
            : null,
          assumptions: [
            {
              name: 'Capacity',
              value: 'Explicit fictional constant',
              unit: 'qualitative',
            },
          ],
          uncertainty: 'No justified interval',
          invalidation_conditions: 'Changed scope',
          review_at: date(6),
          change_triggers: 'Capacity changes',
          acknowledged_illustrative: true,
        },
      },
    );
    forecasts.push(result.record);
  }
  return {
    c,
    base,
    selection: selected.record,
    comparison: comparison.record,
    forecasts,
    input,
    specification,
    calc,
  };
}

export function completePlan(): RoadmapData {
  const cost = {
    status: 'user_estimate' as const,
    value: '0',
    context: { unit: 'currency' as const, currency: 'USD', horizon_months: 1 },
    explanation: 'Explicit fictional zero-cost assumption',
    label: 'explicit_user_assumption' as const,
  };
  const resource = {
    name: 'Pilot hours',
    quantity: '8',
    unit: 'hours' as const,
    currency: null,
    horizon_months: 1,
  };
  return {
    title: 'Fictional SMART pilot',
    resources: [resource],
    risk: {
      feasibility: 'conditional',
      feasibility_reason: 'User accepts a bounded trial',
      resources: 'Eight allocated hours',
      dependencies: 'Manual owner review',
      qualitative_risks: 'Trial could fail',
      mitigation: 'Bound the trial',
      mitigation_cost: cost,
      residual_risks: 'Demand remains unknown',
      timing: 'One-day pilot',
      uncertainty: 'No measured confidence',
      added_risks: 'Review delay identified by user',
      removed_risks: 'None asserted removed',
      label: 'explicit_user_risk_assessment_not_verified_fact',
    },
    milestones: [
      {
        key: 'pilot',
        owner: 'Fictional Ada',
        deliverable: 'One accepted pilot report',
        acceptance: {
          metric: 'Accepted reports',
          method: 'Manual checklist',
          comparator: 'at_least',
          threshold: '1',
          unit: 'reports',
        },
        feasibility: 'conditional',
        feasibility_reason: 'Four-hour explicit limit',
        relevance: 'Tests the chosen workshop objective',
        start_at: date(-0.01),
        deadline: date(1),
        timezone: 'UTC',
        dependencies: [],
        resources: [{ ...resource, quantity: '4' }],
        stage_risks: 'Report may be incomplete',
        mitigation: 'Bound work to four hours',
        mitigation_cost: cost,
        residual_risks: 'Result may be inconclusive',
        warning_indicators: 'No draft after two hours',
        proceed_when: 'Reviewer available',
        hold_when: 'Reviewer absent',
        revise_when: 'Scope changes',
        stop_when: 'Capacity limit reached',
      },
    ],
    review_at: date(5),
    acknowledged_illustrative: true,
  };
}

export async function workflowBody(page: Page, base: string, extra: object) {
  const v = await get(page, base + '/review');
  return {
    expected_revision: v.revision,
    expected_case_version: v.case_version,
    reason: 'Explicit fictional workflow reason',
    idempotency_key: crypto.randomUUID(),
    ...extra,
  };
}
export async function seedApproved(
  page: Page,
  fixture: Awaited<ReturnType<typeof seed>>,
) {
  const saved = await post(
    page,
    fixture.base + '/roadmaps',
    await workflowBody(page, fixture.base, {
      selection: ref(fixture.selection),
      data: completePlan(),
    }),
  );
  const plan = saved.record;
  expect(saved.missing_information).toEqual([]);
  const confirmed = await post(
    page,
    fixture.base + `/roadmaps/${plan.id}/actions`,
    await workflowBody(page, fixture.base, {
      action: 'confirm',
      risk_hash: plan.risk_hash,
      acknowledged_risks: true,
      confirmed_option: fixture.selection.option,
    }),
  );
  const approved = await post(
    page,
    fixture.base + `/roadmaps/${plan.id}/actions`,
    await workflowBody(page, fixture.base, {
      action: 'approve',
      risk_hash: plan.risk_hash,
      confirmation: ref(confirmed.record),
    }),
  );
  expect(approved.currently_approved).toBe(true);
  return approved.plan;
}
export async function openReview(page: Page, id: string, role = 'analyst') {
  await page.goto(`/?view=cases&case=${id}`);
  await page.getByLabel('Demo session').selectOption(role);
  const p = page.getByRole('region', {
    name: 'Confirmed roadmaps and outcome review',
    exact: true,
  });
  await p
    .getByText('Plan the chosen option and review outcomes', { exact: true })
    .click();
  await expect(
    p.getByRole('button', { name: 'Retry / refresh roadmap and outcomes' }),
  ).toBeVisible();
  await expect(
    p.getByLabel('Inspect an exact selection or forecast'),
  ).toBeVisible();
  return p;
}
export async function selectAnchor(p: Locator, id: string) {
  await p.getByLabel('Inspect an exact selection or forecast').selectOption(id);
  await expect(
    p.getByRole('article', { name: 'Authorized exact decision context' }),
  ).toBeVisible();
}
export async function inspectPlan(p: Locator, id: string) {
  await p
    .getByRole('button', { name: new RegExp(`Inspect roadmap · ${id}`) })
    .click();
  await expect(
    p.getByRole('article', { name: 'Saved Stage 4B record' }),
  ).toBeVisible();
}
export async function fillCost(group: Locator) {
  await group.getByLabel('Cost status').selectOption('user_estimate');
  await group.getByLabel('Mitigation amount', { exact: true }).fill('0');
  await group.getByLabel('Mitigation currency', { exact: true }).fill('USD');
  await group
    .getByLabel('Mitigation horizon (months)', { exact: true })
    .fill('1');
  await group
    .getByLabel('Cost estimate / missing-input explanation')
    .fill('Explicit fictional zero-cost assumption');
}
async function fillResource(group: Locator, quantity: string) {
  await group
    .getByRole('button', { name: 'Add resource', exact: true })
    .click();
  await group.getByLabel('Resource name', { exact: true }).fill('Pilot hours');
  await group
    .getByLabel('Quantity (blank means unknown)', { exact: true })
    .fill(quantity);
  await group
    .getByLabel('Resource horizon (months)', { exact: true })
    .fill('1');
}
export async function fillCompletePlan(form: Locator) {
  await form
    .getByLabel('Roadmap title', { exact: true })
    .fill('Fictional SMART pilot');
  await form.getByLabel('Roadmap review date (local)').fill(local(date(5)));
  await fillResource(
    form.getByRole('group', { name: 'Available plan resources', exact: true }),
    '8',
  );
  const r = form.getByRole('group', {
    name: 'Overall risk reassessment',
    exact: true,
  });
  await r
    .getByRole('combobox', { name: 'Overall feasibility', exact: true })
    .selectOption('conditional');
  const fields = {
    'Feasibility rationale': 'User accepts a bounded trial',
    'Resource assessment': 'Eight allocated hours',
    'Dependency assessment': 'Manual owner review',
    'Qualitative risks': 'Trial could fail',
    Mitigation: 'Bound the trial',
    'Residual risks': 'Demand remains unknown',
    'Timing assessment': 'One-day pilot',
    Uncertainty: 'No measured confidence',
    'Added risks (or explicit none identified)':
      'Review delay identified by user',
    'Removed risks (or explicit none asserted)': 'None asserted removed',
  };
  for (const [label, value] of Object.entries(fields))
    await r.getByLabel(label, { exact: true }).fill(value);
  await fillCost(
    r.getByRole('group', { name: 'Overall mitigation cost', exact: true }),
  );
  await form
    .getByRole('button', { name: 'Add milestone', exact: true })
    .click();
  const m = form.getByRole('group', { name: 'Milestone 1', exact: true });
  await m.getByLabel('Milestone identifier', { exact: true }).fill('pilot');
  const owner = m.getByLabel('Named accountable owner', { exact: true });
  await owner.fill('');
  await owner.pressSequentially('Fictional Ada');
  await expect(owner).toHaveValue('Fictional Ada');
  const stage = {
    'Specific deliverable': 'One accepted pilot report',
    'Stage feasibility rationale': 'Four-hour explicit limit',
    'Relevance to the selected objective':
      'Tests the chosen workshop objective',
    'Stage risks': 'Report may be incomplete',
    'Stage mitigation': 'Bound work to four hours',
    'Stage residual risks': 'Result may be inconclusive',
    'Warning indicators': 'No draft after two hours',
    'Proceed criteria': 'Reviewer available',
    'Hold criteria': 'Reviewer absent',
    'Revise criteria': 'Scope changes',
    'Stop criteria': 'Capacity limit reached',
    'Acceptance metric': 'Accepted reports',
    'Acceptance method': 'Manual checklist',
    'Acceptance threshold': '1',
    'Acceptance unit': 'reports',
  };
  for (const [label, value] of Object.entries(stage))
    await m.getByLabel(label, { exact: true }).fill(value);
  await m
    .getByRole('combobox', { name: 'Stage feasibility', exact: true })
    .selectOption('conditional');
  await m.getByLabel('Milestone starts (local)').fill(local(date(-0.01)));
  await m.getByLabel('Milestone deadline (local)').fill(local(date(1)));
  await expect(m.getByLabel('Recorded deadline timezone')).not.toHaveValue('');
  await fillResource(
    m.getByRole('group', { name: 'Required milestone resources', exact: true }),
    '4',
  );
  await fillCost(
    m.getByRole('group', { name: 'Stage mitigation cost', exact: true }),
  );
  await form
    .getByLabel('Roadmap save reason')
    .fill('Explicit complete fictional amendment');
  await form.getByRole('checkbox').check();
}
export async function fillObservation(
  form: Locator,
  {
    state,
    value,
    event,
    available,
  }: { state: string; value?: string; event: string; available: string },
) {
  await form
    .getByRole('combobox', { name: 'Outcome state', exact: true })
    .selectOption(state);
  if (value !== undefined)
    await form
      .getByLabel('Observed value (binary event: 0 or 1)', { exact: true })
      .fill(value);
  await form
    .getByLabel('Outcome event / measurement time (local)')
    .fill(local(event));
  await form
    .getByLabel('Outcome data available at (local)')
    .fill(local(available));
  await form
    .getByLabel('Manual observation source reference (never fetched)')
    .fill('synthetic:manual-browser-observation');
  await form
    .getByLabel('Observation / missingness explanation')
    .fill('Explicit fictional resolution only');
  await form
    .getByLabel('External changes (or explicit none)')
    .fill('No external changes asserted');
  await form
    .getByLabel('Outcome implementation deviations (or explicit none)')
    .fill('No deviations asserted');
  await form
    .getByLabel('Observation / correction reason')
    .fill('Explicit fictional outcome entry');
  await form
    .getByRole('checkbox', {
      name: 'This is fictional manual outcome data, not an authoritative fact or evidence of causality.',
    })
    .check();
}
