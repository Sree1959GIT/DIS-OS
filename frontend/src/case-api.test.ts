import { afterEach, expect, it, vi } from 'vitest';
import { casesApi, request } from './case-api';

it('reports roadmap validation guidance without echoing submitted values', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            detail: [
              {
                loc: ['body', 'data'],
                msg: 'Value error, Milestone dependencies contain a cycle',
                input: { owner: 'PRIVATE_SUBMITTED_INPUT' },
              },
            ],
          }),
          { status: 422 },
        ),
    ),
  );
  await expect(
    request('analyst', '/case-a/roadmaps', 'POST', {}),
  ).rejects.toMatchObject({
    status: 422,
    message: 'Milestone dependencies contain a cycle',
  });
});

afterEach(() => vi.unstubAllGlobals());

it('uses explicit evidence replacement and exact versioned history routes', async () => {
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response('{}', { status: 200 }),
  );
  vi.stubGlobal('fetch', fetcher);
  const original = [{ record_id: 'excerpt', version: 1 }];
  const revised = [{ record_id: 'excerpt', version: 4 }];
  await casesApi.updateClaim('analyst', 'case', 'claim', {
    text: 'Wording only',
    kind: 'assumption',
    expected_version: 1,
    reason: 'Clarify',
    evidence_change: null,
  });
  expect(JSON.parse(fetcher.mock.calls[0][1]?.body as string)).toMatchObject({
    evidence_change: null,
  });
  expect(
    JSON.parse(fetcher.mock.calls[0][1]?.body as string),
  ).not.toHaveProperty('evidence');
  await casesApi.updateClaim('analyst', 'case', 'claim', {
    text: 'Explicit selection',
    kind: 'assumption',
    expected_version: 2,
    reason: 'Select v4',
    evidence_change: { previous: original, replacement: revised },
  });
  expect(
    JSON.parse(fetcher.mock.calls[1][1]?.body as string).evidence_change,
  ).toEqual({ previous: original, replacement: revised });
  await casesApi.inspectEvidence('viewer', 'case', 'claim', original[0]);
  expect(fetcher.mock.calls[2][0]).toBe(
    '/api/cases/case/claims/claim/evidence/excerpt?version=1',
  );
});

it('sends case revisions and server-resolved demo identity without tenant/role body fields', async () => {
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response('{}', { status: 200 }),
  );
  vi.stubGlobal('fetch', fetcher);
  await casesApi.update('analyst', 'case-one', {
    title: 'Revised',
    question: 'Which option?',
    options: ['First', 'Second'],
    constraints: [],
    access_class: 'internal',
    expected_version: 2,
    reason: 'Clarify options',
  });
  expect(fetcher).toHaveBeenCalledWith(
    '/api/cases/case-one',
    expect.objectContaining({
      method: 'PUT',
      headers: expect.objectContaining({
        Authorization: 'Bearer demo-analyst',
      }),
      body: expect.stringContaining('"expected_version":2'),
    }),
  );
  const data = JSON.parse(fetcher.mock.calls[0][1]?.body as string);
  expect(data).not.toHaveProperty('role');
  expect(data).not.toHaveProperty('tenant_id');
});

it('retains version-conflict diagnostics for an explicit reload rather than silent retry', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            detail: 'This item changed. Reload it before saving again',
          }),
          { status: 409 },
        ),
    ),
  );
  await expect(
    casesApi.update('steward', 'case', {
      title: 'Stale',
      question: 'Question',
      expected_version: 1,
      access_class: 'internal',
      options: [],
      constraints: [],
      reason: 'Edit',
    }),
  ).rejects.toMatchObject({
    status: 409,
    message: expect.stringContaining('Reload'),
  });
});

it('reports field validation without dumping input values and handles network failure', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            detail: [{ input: 'sensitive-content', msg: 'invalid' }],
          }),
          { status: 422 },
        ),
    ),
  );
  await expect(
    casesApi.create('analyst', {
      title: 'Case',
      question: 'Question',
      access_class: 'internal',
      options: [],
      constraints: [],
    }),
  ).rejects.toMatchObject({
    status: 422,
    message: 'Check the required fields, dates and text lengths.',
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }),
  );
  await expect(casesApi.list('viewer')).rejects.toMatchObject({
    status: 0,
    message: expect.stringContaining('local API is unavailable'),
  });
});
