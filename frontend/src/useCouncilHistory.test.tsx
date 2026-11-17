import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './case-api';
import { councilApi, type Registry, type RunView } from './council-api';
import { quantApi } from './quant-api';
import { useCouncilHistory } from './useCouncilHistory';

// A transport fixture for the read coordinator. API/schema and genuine policy
// integration are exercised separately; only fields the coordinator reads live here.
function view(id = 'run-a'): RunView {
  const output = {
    specialist: 'evidence_librarian',
    claims: [
      { id: 'quote', statement: 'FICTIONAL_SELECTED_QUOTATION', citations: [] },
    ],
    assumptions: [],
    calculations: [],
    uncertainties: [],
    counterarguments: [],
    next_actions: [],
  };
  return {
    run: {
      id,
      version: 5,
      status: 'completed',
      outputs: [output],
      advisor: { ...output, specialist: 'advisor' },
      verification: {
        passed: true,
        checked_at: '2026-11-17T10:00:00Z',
        issues: [],
      },
    },
    disclosure_allowed: true,
    execution_verification_status: 'passed',
    current_eligibility: 'eligible',
    current_verification: {
      passed: true,
      checked_at: '2026-11-17T10:00:00Z',
      issues: [],
    },
    notice: 'Fictional transport fixture',
  } as unknown as RunView;
}
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<T>((r, j) => {
    resolve = r;
    reject = j;
  });
  return { promise, resolve, reject };
}
beforeEach(() => {
  vi.spyOn(councilApi, 'registry').mockResolvedValue({
    definitions: [],
  } as unknown as Registry);
  vi.spyOn(councilApi, 'teams').mockResolvedValue([]);
  vi.spyOn(councilApi, 'runs').mockResolvedValue([view()]);
  vi.spyOn(councilApi, 'run').mockImplementation(async (_r, _c, id) =>
    view(id),
  );
  vi.spyOn(quantApi, 'results').mockResolvedValue([]);
});
afterEach(() => vi.restoreAllMocks());

describe('current council history ownership and eligibility', () => {
  it('refresh replaces selected quotations and Advisor while preserving the historical pass', async () => {
    const { result } = renderHook(() => useCouncilHistory('analyst', 'case-a'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setRun(view()));
    const original = view();
    const withheld: RunView = {
      ...original,
      disclosure_allowed: false,
      current_eligibility: 'withheld',
      current_verification: {
        ...original.current_verification!,
        passed: false,
      },
      run: { ...original.run, outputs: [], advisor: null },
    };
    vi.mocked(councilApi.run).mockResolvedValue(withheld);
    act(() => result.current.refresh());
    expect(result.current.run).toBeNull();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.run?.run.outputs).toEqual([]);
    expect(result.current.run?.run.advisor).toBeNull();
    expect(result.current.run?.execution_verification_status).toBe('passed');
    expect(result.current.run?.current_eligibility).toBe('withheld');
    expect(original.run.advisor?.claims).toHaveLength(1);
  });
  it.each([403, 404, 503])(
    'fails closed on refresh/reopen failure %s',
    async (status) => {
      const { result } = renderHook(() =>
        useCouncilHistory('analyst', 'case-a'),
      );
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => result.current.setRun(view()));
      vi.mocked(councilApi.run).mockRejectedValue(
        new ApiError(status, 'Current access unavailable'),
      );
      act(() => result.current.refresh());
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.run).toBeNull();
      expect(result.current.history).toEqual([]);
      expect(result.current.plans).toEqual([]);
      expect(result.current.error).toBe('Current access unavailable');
      await act(() =>
        result.current.perform(async (signal) => {
          const v = await councilApi.run('analyst', 'case-a', 'run-a', signal);
          if (!signal.aborted) result.current.setRun(v);
        }, 'read'),
      );
      expect(result.current.run).toBeNull();
    },
  );
  it('withholds output when a response cannot establish current eligibility', async () => {
    const { result } = renderHook(() => useCouncilHistory('viewer', 'case-a'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setRun({ ...view(), current_verification: null }));
    expect(result.current.run?.run.outputs).toEqual([]);
    expect(result.current.run?.run.advisor).toBeNull();
  });
  it('clears an obsolete history outage only when the current retry succeeds', async () => {
    vi.mocked(councilApi.runs).mockRejectedValue(new Error('Old outage'));
    const { result } = renderHook(() => useCouncilHistory('analyst', 'case-a'));
    await waitFor(() => expect(result.current.error).toBe('Old outage'));
    vi.mocked(councilApi.runs).mockResolvedValue([view()]);
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('');
    expect(result.current.history).toHaveLength(1);
  });
  it.each(['success', 'failure'] as const)(
    'ignores an older %s after a newer denied read',
    async (outcome) => {
      const old = deferred<RunView>();
      const { result } = renderHook(() =>
        useCouncilHistory('analyst', 'case-a'),
      );
      await waitFor(() => expect(result.current.loading).toBe(false));
      act(() => result.current.setRun(view()));
      vi.mocked(councilApi.run).mockImplementation(async (_r, _c, id) =>
        id === 'run-a'
          ? old.promise
          : Promise.reject(new ApiError(403, 'Current denial')),
      );
      act(() => result.current.refresh());
      await waitFor(() =>
        expect(councilApi.run).toHaveBeenCalledWith(
          'analyst',
          'case-a',
          'run-a',
          expect.any(AbortSignal),
        ),
      );
      await act(() =>
        result.current.perform(async (signal) => {
          const v = await councilApi.run('analyst', 'case-a', 'run-b', signal);
          if (!signal.aborted) result.current.setRun(v);
        }, 'read'),
      );
      await act(async () => {
        if (outcome === 'success') old.resolve(view());
        else old.reject(new Error('Obsolete outage'));
        await Promise.resolve();
      });
      expect(result.current.run).toBeNull();
      expect(result.current.error).toBe('Current denial');
    },
  );
  it('ignores an older failed read after a newer successful selection', async () => {
    const old = deferred<RunView>();
    const { result } = renderHook(() => useCouncilHistory('analyst', 'case-a'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setRun(view()));
    vi.mocked(councilApi.run).mockImplementation(async (_r, _c, id) =>
      id === 'run-a' ? old.promise : view(id),
    );
    act(() => result.current.refresh());
    await waitFor(() =>
      expect(councilApi.run).toHaveBeenCalledWith(
        'analyst',
        'case-a',
        'run-a',
        expect.any(AbortSignal),
      ),
    );
    await act(() =>
      result.current.perform(async (signal) => {
        const v = await councilApi.run('analyst', 'case-a', 'run-b', signal);
        if (!signal.aborted) result.current.setRun(v);
      }, 'read'),
    );
    await act(async () => {
      old.reject(new Error('Obsolete outage'));
      await Promise.resolve();
    });
    expect(result.current.run?.run.id).toBe('run-b');
    expect(result.current.error).toBe('');
  });
});
