import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiError, type Role } from './case-api';
import { reviewApi, type ReviewWorkspaceData } from './review-api';
import { safeReview, useReview } from './useReview';

// Narrow transport fixtures prove client ownership/clearing, not factual authority.
// Full schemas, ACLs and evidence eligibility are independently tested via the API.
function data(
  caseId = 'case-a',
  selectionId = 'selection-a',
  recordId?: string,
): ReviewWorkspaceData {
  const comparison = { id: 'comparison-a', case_id: caseId, version: 1 };
  const selected = {
    id: selectionId,
    kind: 'selection',
    case_id: caseId,
    version: 1,
    authority: 'unverified',
    factual_support_eligible: false,
    lineage: { case: { record_id: caseId, version: 1 } },
    comparison: { record_id: 'comparison-a', version: 1 },
  };
  const parent = {
    summary: { id: selectionId, kind: 'selection', version: 1 },
    record: selected,
    comparison,
    historical_execution: 'passed',
    current_content_eligibility: 'eligible',
    checked_at: '2026-11-21T10:00:00Z',
  };
  const record = {
    id: recordId,
    version: 1,
    kind: 'roadmap',
    case_id: caseId,
    authority: 'unverified',
    factual_support_eligible: false,
    selection: { record_id: selectionId, version: 1 },
    comparison: { record_id: 'comparison-a', version: 1 },
    data: { title: 'PRIVATE_DRAFT_CONTEXT' },
  };
  return {
    revision: 'revision-a',
    case_version: 1,
    history: [],
    commitments: [],
    anchor: recordId ? null : parent,
    anchor_is_current_selection: true,
    detail: recordId
      ? {
          summary: { id: recordId, version: 1 },
          record,
          selection: selected,
          parent,
          plan: record,
          current_status: 'draft',
        }
      : null,
    outcomes: { rows: [], groups: [] },
    checked_at: '2026-11-21T10:00:00Z',
  } as unknown as ReviewWorkspaceData;
}
function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (reason: Error) => void;
  const promise = new Promise<T>((r, j) => {
    resolve = r;
    reject = j;
  });
  return { promise, resolve, reject };
}
beforeEach(() => {
  vi.spyOn(reviewApi, 'load').mockImplementation(async (_role, id, query) =>
    data(id, query.anchor ?? 'selection-a', query.record),
  );
});
afterEach(() => vi.restoreAllMocks());

it('retains the same authorized parent after422 and clears the error after corrected success', async () => {
  const { result } = renderHook(() => useReview('analyst', 'case-a', 1));
  await waitFor(() => expect(result.current.busy).toBe(false));
  await act(() => result.current.load({ anchor: 'selection-a' }));
  await act(() =>
    result.current.perform(async () => {
      throw new ApiError(422, 'Invalid milestone date');
    }, true),
  );
  expect(result.current.data?.anchor?.record?.id).toBe('selection-a');
  expect(result.current.error).toBe('Invalid milestone date');
  await act(() =>
    result.current.perform(
      async () => ({ kind: 'record', id: 'plan-new' }),
      true,
    ),
  );
  expect(result.current.data?.detail?.record?.id).toBe('plan-new');
  expect(result.current.error).toBe('');
  expect(result.current.status).toContain('Saved a new immutable record');
});

it.each([401, 403, 404, 503])(
  'clears all protected content when422 reauthorization fails with%s',
  async (status) => {
    const { result } = renderHook(() => useReview('analyst', 'case-a', 1));
    await waitFor(() => expect(result.current.busy).toBe(false));
    await act(() => result.current.load({ record: 'plan-a' }));
    vi.mocked(reviewApi.load).mockRejectedValueOnce(
      new ApiError(status, 'Recheck unavailable'),
    );
    await act(() =>
      result.current.perform(async () => {
        throw new ApiError(422, 'Invalid date');
      }),
    );
    expect(result.current.data).toBeNull();
    expect(result.current.status).toBe('');
    expect(result.current.error).toBe('Recheck unavailable');
  },
);

it('fails closed on withheld, mismatched or unknown context', () => {
  const withheld = data('case-a', 'selection-a', 'plan-a');
  if (withheld.detail) withheld.detail.record = null;
  expect(() => safeReview(withheld, 'case-a', { record: 'plan-a' })).toThrow(
    /withheld/,
  );
  expect(() =>
    safeReview(data('other-case'), 'case-a', { anchor: 'selection-a' }),
  ).toThrow(/withheld/);
  expect(() =>
    safeReview(data(), 'case-a', { anchor: 'different-selection' }),
  ).toThrow(/withheld/);
  expect(() =>
    safeReview({ ...data(), checked_at: 'not-a-date' }, 'case-a', {}),
  ).toThrow(/unavailable/);
});

it('ignores an old allowed recheck after a newer denial even if transport ignores abort', async () => {
  const { result } = renderHook(() => useReview('analyst', 'case-a', 1));
  await waitFor(() => expect(result.current.busy).toBe(false));
  await act(() => result.current.load({ record: 'plan-a' }));
  const old = deferred<ReviewWorkspaceData>();
  vi.mocked(reviewApi.load).mockImplementationOnce(() => old.promise);
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.perform(async () => {
      throw new ApiError(422, 'Old error');
    });
  });
  await waitFor(() => expect(reviewApi.load).toHaveBeenCalledTimes(3));
  vi.mocked(reviewApi.load).mockRejectedValueOnce(
    new ApiError(403, 'Access revoked'),
  );
  await act(() => result.current.load({ record: 'plan-a' }));
  await act(async () => {
    old.resolve(data('case-a', 'selection-a', 'plan-a'));
    await pending;
  });
  expect(result.current.data).toBeNull();
  expect(result.current.error).toBe('Access revoked');
  expect(result.current.status).toBe('');
});

it.each(['case', 'role'] as const)(
  'masks an in-flight draft immediately on%s changes',
  async (change) => {
    const { result, rerender } = renderHook(
      ({ role, id }: { role: Role; id: string }) => useReview(role, id, 1),
      { initialProps: { role: 'analyst' as Role, id: 'case-a' } },
    );
    await waitFor(() => expect(result.current.busy).toBe(false));
    await act(() => result.current.load({ anchor: 'selection-a' }));
    const old = deferred<{ id: string; kind: 'record' }>();
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.perform(() => old.promise);
    });
    rerender({
      role: change === 'role' ? 'viewer' : 'analyst',
      id: change === 'case' ? 'case-b' : 'case-a',
    });
    expect(result.current.data).toBeNull();
    await waitFor(() => expect(result.current.busy).toBe(false));
    await act(async () => {
      old.resolve({ id: 'old-plan', kind: 'record' });
      await pending;
    });
    expect(result.current.data?.detail).toBeNull();
    expect(result.current.status).toBe('');
  },
);

it('successful retry clears an outage and an obsolete failure cannot restore it', async () => {
  const { result } = renderHook(() => useReview('analyst', 'case-a', 1));
  await waitFor(() => expect(result.current.busy).toBe(false));
  const old = deferred<ReviewWorkspaceData>();
  vi.mocked(reviewApi.load).mockImplementationOnce(() => old.promise);
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.load();
  });
  await act(() => result.current.load({ anchor: 'selection-new' }));
  await act(async () => {
    old.reject(new ApiError(503, 'Old outage'));
    await pending;
  });
  expect(result.current.error).toBe('');
  expect(result.current.data?.anchor?.summary.id).toBe('selection-new');
});

it('selection changes trigger an authorized reload and remove old approval content immediately', async () => {
  const { result } = renderHook(() => useReview('analyst', 'case-a', 1));
  await waitFor(() => expect(result.current.busy).toBe(false));
  await act(() => result.current.load({ record: 'plan-a' }));
  const refreshed = deferred<ReviewWorkspaceData>();
  vi.mocked(reviewApi.load).mockImplementationOnce(() => refreshed.promise);
  act(() =>
    window.dispatchEvent(
      new CustomEvent('dis-os:selection-changed', {
        detail: { caseId: 'case-a' },
      }),
    ),
  );
  expect(result.current.data).toBeNull();
  expect(result.current.busy).toBe(true);
  const next = data('case-a', 'selection-a', 'plan-a');
  if (next.detail) next.detail.current_status = 'stale';
  await act(async () => {
    refreshed.resolve(next);
  });
  await waitFor(() => expect(result.current.busy).toBe(false));
  expect(result.current.data?.detail?.current_status).toBe('stale');
});
