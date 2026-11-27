import { useEffect, useRef, useState } from 'react';
import { ApiError, type Role } from './case-api';
import {
  evaluationApi,
  type EvalWorkspace,
  type EvalView,
  type Inputs,
  type Values,
} from './evaluation-api';

function references(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(references);
  if (value && typeof value === 'object') {
    if ('record_id' in value && typeof value.record_id === 'string')
      return [value.record_id];
    return Object.values(value).flatMap(references);
  }
  return [];
}

function safeView(
  data: EvalWorkspace,
  view: EvalView | null,
  caseId: string,
  id: string | null,
) {
  if (
    view &&
    (view.state !== 'available' ||
      view.summary.id !== id ||
      !data.records.some((r) => r.id === id) ||
      (view.record && view.record.case_id !== caseId))
  )
    throw new ApiError(403, 'Current evaluation access is withheld.');
  return view;
}

export function useEvaluations(
  role: Role,
  caseId: string,
  caseVersion: number,
) {
  const [data, setData] = useState<EvalWorkspace | null>(null),
    [view, setView] = useState<EvalView | null>(null);
  const [busy, setBusy] = useState(true),
    [error, setError] = useState(''),
    [status, setStatus] = useState(''),
    [epoch, setEpoch] = useState(0);
  const scope = role + ':' + caseId + ':' + caseVersion;
  const [loadedScope, setLoadedScope] = useState('');
  const current = useRef<AbortController | null>(null),
    selected = useRef<string | null>(null),
    keys = useRef(new Map<string, string>());
  const begin = () => {
    current.current?.abort();
    const token = new AbortController();
    current.current = token;
    setBusy(true);
    setError('');
    setStatus('');
    return token;
  };
  const owns = (token: AbortController) =>
    current.current === token && !token.signal.aborted;
  async function refresh(record = selected.current) {
    const token = begin();
    setData(null);
    setView(null);
    setEpoch((x) => x + 1);
    try {
      const fresh = await evaluationApi.load(role, caseId, token.signal);
      const detail = record
        ? await evaluationApi.read(role, caseId, record, token.signal)
        : null;
      if (!owns(token)) return;
      safeView(fresh, detail, caseId, record);
      selected.current = record;
      setData(fresh);
      setView(detail);
    } catch (cause) {
      if (owns(token)) {
        setData(null);
        setView(null);
        setError(
          cause instanceof Error
            ? cause.message
            : 'Evaluation unavailable. Retry.',
        );
      }
    } finally {
      if (owns(token)) {
        setLoadedScope(scope);
        setBusy(false);
      }
    }
  }
  useEffect(() => {
    const token = new AbortController();
    current.current = token;
    void evaluationApi
      .load(role, caseId, token.signal)
      .then((fresh) => {
        if (current.current === token && !token.signal.aborted) {
          setData(fresh);
          setView(null);
          setError('');
          setStatus('');
          setLoadedScope(role + ':' + caseId + ':' + caseVersion);
          setBusy(false);
        }
      })
      .catch((cause) => {
        if (current.current === token && !token.signal.aborted) {
          setData(null);
          setView(null);
          setError(
            cause instanceof Error ? cause.message : 'Evaluation unavailable',
          );
          setLoadedScope(role + ':' + caseId + ':' + caseVersion);
          setBusy(false);
        }
      });
    return () => token.abort();
  }, [role, caseId, caseVersion]);
  async function save<K extends keyof Inputs>(kind: K, values: Values<K>) {
    const token = begin();
    const signature = kind + JSON.stringify(values);
    let key = keys.current.get(signature);
    if (!key) {
      key = crypto.randomUUID();
      keys.current.set(signature, key);
    }
    const body = {
      ...values,
      expected_case_version: caseVersion,
      idempotency_key: key,
    } as Inputs[K];
    let committed = false;
    try {
      const created = await evaluationApi.create(
        role,
        caseId,
        kind,
        body,
        token.signal,
      );
      committed = true;
      if (!owns(token)) return;
      selected.current = created.summary.id;
      const fresh = await evaluationApi.load(role, caseId, token.signal);
      const detail = await evaluationApi.read(
        role,
        caseId,
        created.summary.id,
        token.signal,
      );
      if (!owns(token)) return;
      safeView(fresh, detail, caseId, created.summary.id);
      selected.current = created.summary.id;
      setData(fresh);
      setView(detail);
      setEpoch((x) => x + 1);
      setStatus('Saved a new immutable evaluation record.');
    } catch (cause) {
      if (!owns(token)) return;
      let failure = cause;
      if (cause instanceof ApiError && cause.status === 422) {
        try {
          const fresh = await evaluationApi.load(role, caseId, token.signal);
          const refs = references(values);
          if (
            refs.some(
              (id) =>
                !fresh.records.some((x) => x.id === id) &&
                !fresh.forecasts.some((x) => x.record_id === id),
            )
          )
            throw new ApiError(
              403,
              'Referenced evaluation is withheld. Draft cleared.',
            );
          const detail = selected.current
            ? await evaluationApi.read(
                role,
                caseId,
                selected.current,
                token.signal,
              )
            : null;
          if (!owns(token)) return;
          safeView(fresh, detail, caseId, selected.current);
          setData(fresh);
          setView(detail);
          setError(cause.message);
          return;
        } catch (recheck) {
          failure = recheck;
        }
      }
      if (!owns(token)) return;
      setData(null);
      setView(null);
      setEpoch((x) => x + 1);
      setStatus(
        committed
          ? 'The evaluation was committed. Current inspection is unavailable. Retry / refresh evaluations to inspect it safely.'
          : '',
      );
      setError(
        failure instanceof Error
          ? failure.message
          : 'Action failed. Refresh current access.',
      );
    } finally {
      if (owns(token)) {
        setLoadedScope(scope);
        setBusy(false);
      }
    }
  }
  const matches = scope === loadedScope;
  return {
    data: matches ? data : null,
    view: matches ? view : null,
    busy: matches ? busy : true,
    error: matches ? error : '',
    status: matches ? status : '',
    epoch,
    refresh,
    save,
  };
}
