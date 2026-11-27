import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiError, type Role } from './case-api';
import {
  evaluationApi,
  type EvalWorkspace,
  type EvalView,
} from './evaluation-api';
import { useEvaluations } from './useEvaluations';
const data = (): EvalWorkspace => ({
  records: [
    {
      id: 'dataset-a',
      version: 1,
      kind: 'dataset',
      title: 'PRIVATE SNAPSHOT',
      created_at: '2026-11-26T10:00:00Z',
    },
  ],
  forecasts: [{ record_id: 'forecast-a', version: 1 }],
  active: null,
  notice: 'fixture',
  checked_at: '2026-11-26T10:00:00Z',
});
const view = (): EvalView =>
  ({
    summary: data().records[0],
    record: { case_id: 'case-a' },
    state: 'available',
    pair: null,
    checked_at: data().checked_at,
    notice: 'fixture',
  }) as unknown as EvalView;
function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
beforeEach(() => {
  vi.spyOn(evaluationApi, 'load').mockImplementation(async () => data());
  vi.spyOn(evaluationApi, 'read').mockImplementation(async () => view());
});
afterEach(() => vi.restoreAllMocks());
it('reports a committed mutation truthfully when subsequent inspection fails', async () => {
  const { result } = renderHook(() => useEvaluations('analyst', 'case-a', 1));
  await waitFor(() => expect(result.current.busy).toBe(false));
  vi.spyOn(evaluationApi, 'create').mockResolvedValue(view());
  vi.mocked(evaluationApi.load).mockRejectedValueOnce(
    new ApiError(503, 'Audit read unavailable'),
  );
  await act(() =>
    result.current.save('datasets', {
      title: 'Fictional snapshot',
      forecasts: [],
      include_goldens: true,
      reason: 'Explicit intent',
    }),
  );
  expect(result.current.status).toContain('was committed');
  expect(result.current.data).toBeNull();
  expect(result.current.view).toBeNull();
  await act(() => result.current.refresh());
  expect(result.current.view?.summary.id).toBe(view().summary.id);
});
it('preserves drafts/selection on recoverable422 and clears obsolete errors on corrected success', async () => {
  const { result } = renderHook(() => useEvaluations('analyst', 'case-a', 1));
  await waitFor(() => expect(result.current.busy).toBe(false));
  await act(() => result.current.refresh('dataset-a'));
  const epoch = result.current.epoch;
  const create = vi
    .spyOn(evaluationApi, 'create')
    .mockRejectedValueOnce(new ApiError(422, 'Invalid split dates'))
    .mockResolvedValueOnce(view());
  await act(() =>
    result.current.save('datasets', {
      include_goldens: true,
      title: 'PRIVATE DRAFT',
      forecasts: [{ record_id: 'forecast-a', version: 1 }],
      reason: 'explicit intent',
    }),
  );
  expect(result.current.error).toBe('Invalid split dates');
  expect(result.current.epoch).toBe(epoch);
  expect(result.current.view?.summary.id).toBe('dataset-a');
  await act(() =>
    result.current.save('datasets', {
      include_goldens: true,
      title: 'Corrected',
      forecasts: [],
      reason: 'corrected intent',
    }),
  );
  expect(create).toHaveBeenCalledTimes(2);
  expect(result.current.error).toBe('');
  expect(result.current.epoch).toBeGreaterThan(epoch);
});
it.each([401, 403, 404, 503])(
  'clears protected state on denial/unavailable%s and recovers only from a new authorized refresh',
  async (status) => {
    const { result } = renderHook(() => useEvaluations('analyst', 'case-a', 1));
    await waitFor(() => expect(result.current.busy).toBe(false));
    await act(() => result.current.refresh('dataset-a'));
    vi.mocked(evaluationApi.load).mockRejectedValueOnce(
      new ApiError(status, 'Denied now'),
    );
    await act(() => result.current.refresh());
    expect(result.current.data).toBeNull();
    expect(result.current.view).toBeNull();
    expect(result.current.error).toBe('Denied now');
    await act(() => result.current.refresh());
    expect(result.current.error).toBe('');
    expect(result.current.view?.summary.id).toBe('dataset-a');
  },
);
it('checks nested selected forecast references after422 before retaining a draft', async () => {
  const { result } = renderHook(() => useEvaluations('analyst', 'case-a', 1));
  await waitFor(() => expect(result.current.busy).toBe(false));
  vi.spyOn(evaluationApi, 'create').mockRejectedValueOnce(
    new ApiError(422, 'Invalid snapshot'),
  );
  vi.mocked(evaluationApi.load).mockResolvedValueOnce({
    ...data(),
    forecasts: [],
  });
  await act(() =>
    result.current.save('datasets', {
      include_goldens: true,
      title: 'PRIVATE',
      forecasts: [{ record_id: 'forecast-a', version: 1 }],
      reason: 'intent',
    }),
  );
  expect(result.current.data).toBeNull();
  expect(result.current.error).toContain('withheld');
  expect(result.current.epoch).toBeGreaterThan(0);
});
it('late allowed history cannot replace a newer denial even when transport ignores abort', async () => {
  const { result } = renderHook(() => useEvaluations('analyst', 'case-a', 1));
  await waitFor(() => expect(result.current.busy).toBe(false));
  const old = deferred<EvalWorkspace>();
  vi.mocked(evaluationApi.load)
    .mockReturnValueOnce(old.promise)
    .mockRejectedValueOnce(new ApiError(403, 'Current denial'));
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.refresh('dataset-a');
  });
  await act(() => result.current.refresh('dataset-a'));
  await act(async () => {
    old.resolve(data());
    await pending;
  });
  expect(result.current.view).toBeNull();
  expect(result.current.data).toBeNull();
  expect(result.current.error).toBe('Current denial');
});
it('scope/role changes immediately hide protected data and discard an old write response', async () => {
  const { result, rerender } = renderHook(
    ({ role, id }: { role: Role; id: string }) => useEvaluations(role, id, 1),
    { initialProps: { role: 'analyst' as Role, id: 'case-a' } },
  );
  await waitFor(() => expect(result.current.busy).toBe(false));
  const old = deferred<EvalView>();
  vi.spyOn(evaluationApi, 'create').mockReturnValueOnce(old.promise);
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.save('datasets', {
      include_goldens: true,
      title: 'PRIVATE',
      forecasts: [],
      reason: 'intent',
    });
  });
  const newLoad = deferred<EvalWorkspace>();
  vi.mocked(evaluationApi.load).mockReturnValueOnce(newLoad.promise);
  rerender({ role: 'viewer', id: 'case-b' });
  expect(result.current.data).toBeNull();
  expect(result.current.view).toBeNull();
  await act(async () => {
    old.resolve(view());
    await pending;
  });
  expect(result.current.view).toBeNull();
  await act(async () => newLoad.resolve({ ...data(), records: [] }));
  expect(result.current.view).toBeNull();
  expect(result.current.status).toBe('');
});
it('an explicit retry can replace the initial pending load without getting stuck', async () => {
  const initial = deferred<EvalWorkspace>();
  vi.mocked(evaluationApi.load).mockReturnValueOnce(initial.promise);
  const { result } = renderHook(() => useEvaluations('analyst', 'case-a', 1));
  await act(() => result.current.refresh());
  expect(result.current.busy).toBe(false);
  expect(result.current.data?.records[0].id).toBe('dataset-a');
  await act(async () => initial.resolve({ ...data(), records: [] }));
  expect(result.current.data?.records).toHaveLength(1);
});
