import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiError, type Role } from './case-api';
import { councilApi } from './council-api';
import { decisionApi, type CommitmentView } from './decision-api';
import { safeCommitment, useCommitments } from './useCommitments';

// Deliberately narrow transport fixtures for request/display ownership, not
// factual-authority evidence. Backend integration tests validate complete DTOs,
// exact eligibility, historical references and server-side authorization.
function view(id = 'comparison-a', caseId = 'case-a'): CommitmentView {
  const record = {
    id,
    kind: 'comparison',
    version: 1,
    case_id: caseId,
    authority: 'unverified',
    factual_support_eligible: false,
    lineage: { case: { record_id: caseId, version: 1 } },
    data: { dissent: 'FICTIONAL_PRIVATE_TRANSPORT_CONTENT' },
  };
  return {
    summary: {
      id,
      kind: 'comparison',
      version: 1,
      case_version: 1,
      created_at: '2026-11-17T10:00:00Z',
    },
    record,
    comparison: record,
    historical_execution: 'passed',
    current_content_eligibility: 'eligible',
    checked_at: '2026-11-17T10:00:00Z',
    notice: 'Transport fixture',
  } as unknown as CommitmentView;
}
function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (error: Error) => void;
  const promise = new Promise<T>((r, j) => {
    resolve = r;
    reject = j;
  });
  return { promise, resolve, reject };
}
beforeEach(() => {
  vi.spyOn(councilApi, 'runs').mockResolvedValue([]);
  vi.spyOn(decisionApi, 'history').mockResolvedValue([view().summary]);
  vi.spyOn(decisionApi, 'inspect').mockImplementation(
    async (_role, _case, id) => view(id, _case),
  );
});
afterEach(() => vi.restoreAllMocks());

it('refresh reconciles selected content against the latest withheld response without rewriting the original', async () => {
  const { result } = renderHook(() => useCommitments('analyst', 'case-a'));
  await waitFor(() => expect(result.current.busy).toBe(false));
  await act(() => result.current.inspect('comparison-a'));
  const original = result.current.view;
  expect(original?.record).toBeTruthy();
  vi.mocked(decisionApi.inspect).mockResolvedValue({
    ...view(),
    current_content_eligibility: 'withheld',
  });
  act(() => result.current.refresh());
  expect(result.current.view).toBeNull();
  await waitFor(() => expect(result.current.busy).toBe(false));
  expect(result.current.view?.record).toBeNull();
  expect(result.current.view?.comparison).toBeNull();
  expect(result.current.view?.historical_execution).toBe('passed');
  expect(original?.record).toBeTruthy();
});

it.each([403, 404, 503])(
  'fails closed for current read failure %s and clears the alert only after successful recovery',
  async (status) => {
    const { result } = renderHook(() => useCommitments('analyst', 'case-a'));
    await waitFor(() => expect(result.current.busy).toBe(false));
    await act(() => result.current.inspect('comparison-a'));
    vi.mocked(decisionApi.inspect).mockRejectedValue(
      new ApiError(status, 'Current history unavailable'),
    );
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.view).toBeNull();
    expect(result.current.history).toEqual([]);
    expect(result.current.error).toBe('Current history unavailable');
    vi.mocked(decisionApi.inspect).mockResolvedValue(view());
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.view?.record).toBeTruthy());
    expect(result.current.error).toBe('');
  },
);

it('ignores an older allowed response after a newer denial, even when transport ignores abort', async () => {
  const { result } = renderHook(() => useCommitments('analyst', 'case-a'));
  await waitFor(() => expect(result.current.busy).toBe(false));
  const old = deferred<CommitmentView>();
  vi.mocked(decisionApi.inspect).mockImplementationOnce(() => old.promise);
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.inspect('comparison-a');
  });
  await act(() =>
    result.current.perform(async () => {
      throw new ApiError(403, 'New denial');
    }),
  );
  await act(async () => {
    old.resolve(view());
    await pending;
  });
  expect(result.current.view).toBeNull();
  expect(result.current.error).toBe('New denial');
  expect(result.current.busy).toBe(false);
});

it('ignores an old failed response after a newer successful read', async () => {
  const { result } = renderHook(() => useCommitments('analyst', 'case-a'));
  await waitFor(() => expect(result.current.busy).toBe(false));
  const old = deferred<CommitmentView>();
  vi.mocked(decisionApi.inspect).mockImplementationOnce(() => old.promise);
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.inspect('comparison-a');
  });
  await act(() => result.current.perform(async () => view('comparison-b')));
  await act(async () => {
    old.reject(new Error('Obsolete outage'));
    await pending;
  });
  expect(result.current.view?.summary.id).toBe('comparison-b');
  expect(result.current.error).toBe('');
});

it('does not use a successful write response as permission to publish without a fresh authorized read', async () => {
  const { result } = renderHook(() => useCommitments('analyst', 'case-a'));
  await waitFor(() => expect(result.current.busy).toBe(false));
  vi.mocked(decisionApi.inspect).mockRejectedValue(
    new ApiError(404, 'Access revoked after write'),
  );
  await act(() => result.current.perform(async () => view()));
  expect(result.current.view).toBeNull();
  expect(result.current.error).toBe('Access revoked after write');
});

it('masks old role/case content immediately and does not select an old ID under the new scope', async () => {
  const { result, rerender } = renderHook(
    ({ role, caseId }: { role: Role; caseId: string }) =>
      useCommitments(role, caseId),
    { initialProps: { role: 'analyst' as Role, caseId: 'case-a' } },
  );
  await waitFor(() => expect(result.current.busy).toBe(false));
  await act(() => result.current.inspect('comparison-a'));
  const old = deferred<CommitmentView>();
  vi.mocked(decisionApi.inspect).mockImplementationOnce(() => old.promise);
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.inspect('comparison-a');
  });
  vi.mocked(decisionApi.history).mockResolvedValue([]);
  rerender({ role: 'viewer', caseId: 'case-b' });
  expect(result.current.view).toBeNull();
  expect(result.current.history).toEqual([]);
  await waitFor(() => expect(result.current.busy).toBe(false));
  await act(async () => {
    old.resolve(view());
    await pending;
  });
  expect(result.current.view).toBeNull();
  expect(result.current.error).toBe('');
  expect(
    vi
      .mocked(decisionApi.inspect)
      .mock.calls.some((call) => call[1] === 'case-b'),
  ).toBe(false);
});

it('reuses an idempotency key only for the identical explicit body', async () => {
  const { result } = renderHook(() => useCommitments('analyst', 'case-a'));
  await waitFor(() => expect(result.current.busy).toBe(false));
  const a = result.current.key({
    parent: 'comparison-a',
    option: 'Stay',
    reason: 'Explicit choice',
  });
  expect(
    result.current.key({
      parent: 'comparison-a',
      option: 'Stay',
      reason: 'Explicit choice',
    }),
  ).toBe(a);
  expect(
    result.current.key({
      parent: 'comparison-a',
      option: 'Expand',
      reason: 'Explicit choice',
    }),
  ).not.toBe(a);
});

it.each([
  'unknown_eligibility',
  'missing_check_time',
  'wrong_case',
  'promoted_record',
] as const)(
  'withholds malformed or ineligible transport content: %s',
  (kind) => {
    const data = view();
    const malformed =
      kind === 'unknown_eligibility'
        ? { ...data, current_content_eligibility: 'not_assessed' }
        : kind === 'missing_check_time'
          ? { ...data, checked_at: undefined }
          : kind === 'wrong_case'
            ? view('comparison-a', 'case-b')
            : {
                ...data,
                record: {
                  ...data.record,
                  authority: 'authoritative',
                  factual_support_eligible: true,
                },
              };
    const safe = safeCommitment(
      malformed as unknown as CommitmentView,
      'case-a',
    );
    expect(safe.record).toBeNull();
    expect(safe.comparison).toBeNull();
  },
);
