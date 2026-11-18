import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, type Role } from './case-api';
import { councilApi } from './council-api';
import { releasable } from './useCouncilHistory';
import {
  decisionApi,
  type CommitmentSummary,
  type CommitmentView,
} from './decision-api';

export type RunChoice = {
  id: string;
  version: number;
  status: string;
  caseVersion: number;
};
export function safeCommitment(
  view: CommitmentView,
  caseId?: string,
): CommitmentView {
  const record = view.record,
    comparison = view.comparison;
  return view.current_content_eligibility === 'eligible' &&
    view.historical_execution === 'passed' &&
    Number.isFinite(Date.parse(view.checked_at)) &&
    !!record &&
    !!comparison &&
    record.id === view.summary.id &&
    record.kind === view.summary.kind &&
    record.version === view.summary.version &&
    record.authority === 'unverified' &&
    record.factual_support_eligible === false &&
    record.lineage.case.record_id === comparison.case_id &&
    record.case_id === comparison.case_id &&
    (!caseId || record.case_id === caseId)
    ? view
    : { ...view, record: null, comparison: null };
}

export function useCommitments(role: Role, caseId: string) {
  const [history, setHistory] = useState<CommitmentSummary[]>([]);
  const [runs, setRuns] = useState<RunChoice[]>([]);
  const [view, setView] = useState<CommitmentView | null>(null);
  const [busy, setBusy] = useState(true);
  const [checkingForecast, setCheckingForecast] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const current = useRef<AbortController | null>(null);
  const selected = useRef<string | null>(null);
  const keys = useRef(new Map<string, string>());
  const scope = `${role}:${caseId}`;
  const [publishedScope, publishScope] = useState(scope);
  const inputScope = useRef(scope);
  const owns = useCallback(
    (token: AbortController) =>
      current.current === token && !token.signal.aborted,
    [],
  );
  const lists = useCallback(
    async (token: AbortController) => {
      const [h, r] = await Promise.all([
        decisionApi.history(role, caseId, token.signal),
        councilApi.runs(role, caseId, token.signal),
      ]);
      return {
        h,
        r: r.filter(releasable).map((v) => ({
          id: v.run.id,
          version: v.run.version,
          status: v.run.status,
          caseVersion: v.run.team.snapshot.case.version,
        })),
      };
    },
    [role, caseId],
  );

  useEffect(() => {
    if (inputScope.current !== scope) {
      selected.current = null;
      keys.current.clear();
      inputScope.current = scope;
    }
    const token = new AbortController();
    current.current?.abort();
    current.current = token;
    void (async () => {
      try {
        const data = await lists(token);
        const result = selected.current
          ? await decisionApi.inspect(
              role,
              caseId,
              selected.current,
              token.signal,
            )
          : null;
        if (!owns(token)) return;
        publishScope(scope);
        setHistory(data.h);
        setRuns(data.r);
        setView(result ? safeCommitment(result, caseId) : null);
        setError('');
      } catch (cause) {
        if (!owns(token)) return;
        publishScope(scope);
        setView(null);
        setHistory([]);
        setRuns([]);
        setError(
          cause instanceof Error
            ? cause.message
            : 'History unavailable. Retry to establish current access.',
        );
      } finally {
        if (owns(token)) {
          setBusy(false);
          setCheckingForecast(false);
        }
      }
    })();
    return () => token.abort();
  }, [attempt, caseId, lists, owns, role, scope]);

  function refresh() {
    current.current?.abort();
    setView(null);
    setHistory([]);
    setRuns([]);
    setBusy(true);
    setCheckingForecast(false);
    setAttempt((a) => a + 1);
  }
  async function perform(
    work: (signal: AbortSignal) => Promise<CommitmentView>,
    forecastSelectionId?: string,
  ) {
    const retainedSelection =
      publishedScope === scope &&
      view?.record?.kind === 'selection' &&
      view.record.id === forecastSelectionId
        ? view.record.id
        : null;
    const token = new AbortController();
    current.current?.abort();
    current.current = token;
    setBusy(true);
    // Retain the mounted form only for this exact selection. Its whole article
    // is hidden while checking; no cached server content is released on a422.
    setCheckingForecast(retainedSelection !== null);
    if (!retainedSelection) setView(null);
    setError('');
    try {
      const created = await work(token.signal);
      if (!owns(token)) return;
      const data = await lists(token);
      const latest = await decisionApi.inspect(
        role,
        caseId,
        created.summary.id,
        token.signal,
      );
      if (!owns(token)) return;
      selected.current = latest.summary.id;
      publishScope(scope);
      setHistory(data.h);
      setRuns(data.r);
      setView(safeCommitment(latest, caseId));
      setError('');
    } catch (cause) {
      if (!owns(token)) return;
      let failure = cause;
      if (
        retainedSelection &&
        cause instanceof ApiError &&
        cause.status === 422
      ) {
        try {
          const latest = safeCommitment(
            await decisionApi.inspect(
              role,
              caseId,
              retainedSelection,
              token.signal,
            ),
            caseId,
          );
          if (!owns(token)) return;
          const reviewAt = Date.parse(
            latest.comparison?.freshness?.review_at ?? '',
          );
          if (
            latest.record?.kind !== 'selection' ||
            latest.record.id !== retainedSelection ||
            !latest.comparison ||
            !Number.isFinite(reviewAt) ||
            reviewAt <= Date.parse(latest.checked_at)
          ) {
            throw new ApiError(
              403,
              'Current selection eligibility could not be established. Draft cleared; inspect current authorized history before retrying.',
            );
          }
          publishScope(scope);
          setView(latest);
          setError(cause.message);
          return;
        } catch (recheckFailure) {
          if (!owns(token)) return;
          failure = recheckFailure;
        }
      }
      publishScope(scope);
      setView(null);
      setHistory([]);
      setRuns([]);
      setError(
        failure instanceof Error
          ? failure.message
          : 'Action failed. Reload and retry.',
      );
    } finally {
      if (owns(token)) {
        setBusy(false);
        setCheckingForecast(false);
      }
    }
  }
  function key(body: unknown) {
    const hash = JSON.stringify(body);
    const found = keys.current.get(hash);
    if (found) return found;
    const id = crypto.randomUUID();
    keys.current.set(hash, id);
    return id;
  }
  return {
    history: publishedScope === scope ? history : [],
    runs: publishedScope === scope ? runs : [],
    view: publishedScope === scope ? view : null,
    busy: publishedScope !== scope || busy,
    checkingForecast: publishedScope === scope && checkingForecast,
    error: publishedScope === scope ? error : '',
    refresh,
    perform,
    key,
    inspect: (id: string) =>
      perform((signal) => decisionApi.inspect(role, caseId, id, signal)),
  };
}
