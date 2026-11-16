import { afterEach, expect, it, vi } from 'vitest';
import { quantApi, type QuantInputData } from './quant-api';
import { fictionalExample } from './QuantitativeEditor';

afterEach(() => vi.unstubAllGlobals());

it('explains numeric syntax validation in plain language rather than exposing regex or input', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            detail: [
              {
                type: 'string_pattern_mismatch',
                loc: ['body', 'specification', 'prior'],
                msg: 'String should match pattern internal-regex',
                input: 'rejected-value',
              },
            ],
          }),
          { status: 422 },
        ),
    ),
  );
  await expect(
    quantApi.save('analyst', 'case', {
      title: 'Fictional',
      assumption_statement: 'Explicit',
      assumptions_acknowledged: true,
      evidence: [],
      access_class: 'internal',
      specification: fictionalExample('bayesian'),
    }),
  ).rejects.toMatchObject({
    status: 422,
    message:
      'Enter an ordinary decimal with at most 12 fractional places; no exponents or non-finite values.',
  });
});

it('sends exact input versions and reasons without caller identity or inferred numeric values', async () => {
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response('{}', { status: 200 }),
  );
  vi.stubGlobal('fetch', fetcher);
  await quantApi.run(
    'analyst',
    'case',
    { record_id: 'input', version: 1 },
    'Rerun exact v1',
  );
  const body = JSON.parse(fetcher.mock.calls[0][1]?.body as string);
  expect(body).toEqual({
    input: { record_id: 'input', version: 1 },
    reason: 'Rerun exact v1',
  });
  expect(body).not.toHaveProperty('role');
  expect(body).not.toHaveProperty('tenant_id');
  await quantApi.input('viewer', 'case', 'input', 1);
  expect(fetcher.mock.calls[1][0]).toBe(
    '/api/cases/case/quantitative-inputs/input?version=1',
  );
});

it('preserves explicit decimal strings and seed zero when saving simulation inputs', async () => {
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response('{}', { status: 200 }),
  );
  vi.stubGlobal('fetch', fetcher);
  const spec = fictionalExample('monte_carlo');
  if (spec.engine !== 'monte_carlo') throw new Error('Wrong example');
  const data: QuantInputData = {
    title: 'Fictional',
    assumption_statement: 'Explicit assumptions',
    assumptions_acknowledged: true,
    access_class: 'internal',
    evidence: [],
    specification: {
      ...spec,
      seed: 0,
      variables: [
        {
          ...spec.variables[0],
          low: { ...spec.variables[0].low, value: '0.123456789012' },
        },
      ],
    },
  };
  await quantApi.save('analyst', 'case', data);
  const body = JSON.parse(fetcher.mock.calls[0][1]?.body as string);
  expect(body.specification.seed).toBe(0);
  expect(body.specification.variables[0].low.value).toBe('0.123456789012');
});

it('shows applicability errors without echoing rejected input contents and exposes version conflicts', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            detail: [
              {
                msg: 'Value error, Weights must sum exactly to 1',
                input: 'private-rejected-value',
              },
            ],
          }),
          { status: 422 },
        ),
    ),
  );
  await expect(
    quantApi.save('analyst', 'case', {
      title: 'Fictional',
      assumption_statement: 'Assumptions',
      assumptions_acknowledged: true,
      evidence: [],
      access_class: 'internal',
      specification: fictionalExample('weighted'),
    }),
  ).rejects.toMatchObject({
    status: 422,
    message: 'Weights must sum exactly to 1',
  });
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
    quantApi.run(
      'analyst',
      'case',
      { record_id: 'input', version: 1 },
      'Explicit run',
    ),
  ).rejects.toMatchObject({
    status: 409,
    message: expect.stringContaining('Reload'),
  });
});
