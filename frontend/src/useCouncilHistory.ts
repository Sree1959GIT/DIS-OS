import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, type Role } from './case-api';
import {
  councilApi,
  type Plan,
  type Registry,
  type RunView,
} from './council-api';
import { quantApi, type Summary } from './quant-api';

const terminal = new Set([
  'completed',
  'partial',
  'blocked',
  'failed',
  'cancelled',
  'timed_out',
  'budget_exhausted',
]);
type Selection = {
  id: string;
  version: number;
  status: RunView['run']['status'];
};
type RequestOwner = {
  epoch: number;
  controller: AbortController;
  kind: 'load' | 'poll' | 'action';
  inFlight: boolean;
};

export function releasable(view: RunView): boolean {
  return (
    view.disclosure_allowed &&
    view.execution_verification_status === 'passed' &&
    view.current_eligibility === 'eligible' &&
    view.current_verification?.passed === true
  );
}

function safeView(view: RunView): RunView {
  const normalized = {
    ...view,
    execution_verification_status:
      view.execution_verification_status ?? 'unrecorded',
    current_eligibility: view.current_eligibility ?? 'not_assessed',
  };
  return releasable(normalized)
    ? normalized
    : {
        ...normalized,
        run: {
          ...normalized.run,
          outputs: [],
          advisor: null,
          round_results: [],
        },
      };
}

export function useCouncilHistory(role: Role, caseId: string) {
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [history, setHistory] = useState<RunView[]>([]);
  const [calculations, setCalculations] = useState<Summary[]>([]);
  const [run, storeRun] = useState<RunView | null>(null);
  const [selection, storeSelection] = useState<Selection | null>(null);
  const selected = useRef<Selection | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [readError, setReadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const owner = useRef<RequestOwner | null>(null);
  const epoch = useRef(0);

  const claim = useCallback((kind: RequestOwner['kind']) => {
    owner.current?.controller.abort();
    const token = {
      epoch: ++epoch.current,
      controller: new AbortController(),
      kind,
      inFlight: true,
    };
    owner.current = token;
    return token;
  }, []);
  const begin = useCallback(
    (kind: 'poll' | 'action') => {
      const token = claim(kind);
      setChecking(true);
      // Strip released content immediately; keep only the frame needed for progress/cancel.
      storeRun((old) =>
        old
          ? {
              ...old,
              disclosure_allowed: false,
              current_eligibility: 'not_assessed',
              current_verification: null,
              run: {
                ...old.run,
                outputs: [],
                advisor: null,
                round_results: [],
              },
            }
          : null,
      );
      return token;
    },
    [claim],
  );
  const current = useCallback(
    (token: { epoch: number; controller: AbortController }) =>
      owner.current?.epoch === token.epoch && !token.controller.signal.aborted,
    [],
  );
  const setRun = useCallback((view: RunView | null) => {
    if (
      view &&
      selected.current?.id === view.run.id &&
      view.run.version < selected.current.version
    )
      throw new Error(
        'An older run response was withheld. Refresh to check current access.',
      );
    const meta = view
      ? { id: view.run.id, version: view.run.version, status: view.run.status }
      : null;
    selected.current = meta;
    storeSelection(meta);
    storeRun(view ? safeView(view) : null);
  }, []);
  const failClosed = useCallback((error: unknown) => {
    storeRun(null);
    setHistory([]);
    setPlans([]);
    setCalculations([]);
    setRegistry(null);
    if (
      error instanceof ApiError &&
      (error.status === 403 || error.status === 404 || error.status === 401)
    ) {
      selected.current = null;
      storeSelection(null);
    }
  }, []);
  const refresh = useCallback(() => {
    owner.current?.controller.abort();
    ++epoch.current;
    storeRun(null);
    setHistory([]);
    setPlans([]);
    setCalculations([]);
    setRegistry(null);
    setChecking(true);
    setLoading(true);
    setBusy(false);
    setAttempt((x) => x + 1);
  }, []);

  useEffect(
    () => () => {
      owner.current?.controller.abort();
      ++epoch.current;
    },
    [],
  );
  useEffect(() => {
    const token = claim('load');
    const signal = token.controller.signal;
    void (async () => {
      try {
        const [r, t, h, c] = await Promise.all([
          councilApi.registry(role, caseId, signal),
          councilApi.teams(role, caseId, signal),
          councilApi.runs(role, caseId, signal),
          quantApi.results(role, caseId, signal),
        ]);
        if (!current(token)) return;
        // Fetch the selected run after the list responses, not from a potentially older list entry.
        const id = selected.current?.id;
        const latest = id
          ? await councilApi.run(role, caseId, id, signal)
          : null;
        if (!current(token)) return;
        setRegistry(r);
        setPlans(t);
        setCalculations(c);
        setHistory(
          h.map((v) => safeView(latest?.run.id === v.run.id ? latest : v)),
        );
        setRun(latest);
        setReadError('');
      } catch (error) {
        if (current(token)) {
          token.inFlight = false;
          failClosed(error);
          setReadError(
            error instanceof Error
              ? error.message
              : 'Council history unavailable. Current access could not be established.',
          );
        }
      } finally {
        if (current(token)) {
          token.inFlight = false;
          setLoading(false);
          setChecking(false);
        }
      }
    })();
    return () => token.controller.abort();
  }, [role, caseId, attempt, claim, current, failClosed, setRun]);

  const active = !!selection && !terminal.has(selection.status);
  const runId = selection?.id;
  useEffect(() => {
    if (!active || !runId || loading || busy) return;
    let stopped = false;
    let token: ReturnType<typeof begin> | null = null;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (owner.current?.inFlight && owner.current.kind !== 'poll') return;
      token = begin('poll');
      try {
        const latest = await councilApi.run(
          role,
          caseId,
          runId,
          token.controller.signal,
        );
        if (stopped || !current(token)) return;
        setRun(latest);
        setHistory((old) =>
          old.map((v) => (v.run.id === latest.run.id ? safeView(latest) : v)),
        );
        setReadError('');
        if (!terminal.has(latest.run.status)) timer = setTimeout(poll, 250);
      } catch (error) {
        if (!stopped && current(token)) {
          failClosed(error);
          setReadError(
            error instanceof Error
              ? error.message
              : 'Progress unavailable. Refresh to check current access.',
          );
        }
      } finally {
        if (!stopped && current(token)) {
          token.inFlight = false;
          setChecking(false);
        }
      }
    };
    timer = setTimeout(poll, 250);
    return () => {
      stopped = true;
      clearTimeout(timer);
      token?.controller.abort();
    };
  }, [
    active,
    runId,
    role,
    caseId,
    loading,
    busy,
    attempt,
    begin,
    current,
    failClosed,
    setRun,
  ]);

  const perform = useCallback(
    async (
      operation: (signal: AbortSignal) => Promise<void>,
      kind: 'read' | 'write' = 'write',
    ) => {
      const token = begin('action');
      setBusy(true);
      if (kind === 'write') setActionError('');
      try {
        await operation(token.controller.signal);
        if (!current(token)) return;
        if (selected.current) {
          const latest = await councilApi.run(
            role,
            caseId,
            selected.current.id,
            token.controller.signal,
          );
          if (!current(token)) return;
          setRun(latest);
          setHistory((old) => [
            safeView(latest),
            ...old.filter((v) => v.run.id !== latest.run.id),
          ]);
        }
        setReadError('');
      } catch (error) {
        if (current(token)) {
          failClosed(error);
          const message =
            error instanceof Error
              ? error.message
              : 'Current access could not be established.';
          if (kind === 'read') setReadError(message);
          else setActionError(message);
        }
      } finally {
        if (current(token)) {
          token.inFlight = false;
          setBusy(false);
          setChecking(false);
          setLoading(false);
        }
      }
    },
    [begin, current, failClosed, role, caseId, setRun],
  );
  return {
    registry,
    plans,
    setPlans,
    history,
    setHistory,
    calculations,
    run,
    setRun,
    active,
    loading,
    busy,
    checking,
    error: readError || actionError,
    refresh,
    perform,
  };
}
