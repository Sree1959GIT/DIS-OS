import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, type Role } from './case-api';
import { safeCommitment } from './useCommitments';
import {
  reviewApi,
  type ReviewQuery,
  type ReviewWorkspaceData,
} from './review-api';

export function safeReview(
  data: ReviewWorkspaceData,
  caseId: string,
  query: ReviewQuery,
): ReviewWorkspaceData {
  if (!Number.isFinite(Date.parse(data.checked_at)))
    throw new ApiError(503, 'Current workflow eligibility is unavailable.');
  if (
    query.anchor &&
    (!data.anchor ||
      data.anchor.summary.id !== query.anchor ||
      !safeCommitment(data.anchor, caseId).record)
  )
    throw new ApiError(
      403,
      'Current decision eligibility is withheld. Protected content and drafts cleared.',
    );
  if (
    query.record &&
    (!data.detail ||
      data.detail.summary.id !== query.record ||
      !data.detail.record ||
      !data.detail.selection ||
      data.detail.record.case_id !== caseId ||
      data.detail.record.authority !== 'unverified' ||
      data.detail.record.factual_support_eligible !== false ||
      !safeCommitment(data.detail.parent, caseId).record)
  )
    throw new ApiError(
      403,
      'Current roadmap/outcome eligibility is withheld. Protected content and drafts cleared.',
    );
  if (
    data.detail?.record &&
    (data.detail.record.id !== data.detail.summary.id ||
      data.detail.record.version !== data.detail.summary.version ||
      data.detail.record.selection.record_id !== data.detail.selection?.id ||
      data.detail.record.selection.version !== data.detail.selection?.version ||
      data.detail.record.comparison.record_id !==
        data.detail.parent.comparison?.id)
  )
    throw new ApiError(
      403,
      'Exact decision context could not be established. Protected content cleared.',
    );
  if (
    query.anchor &&
    data.anchor?.record?.kind === 'forecast' &&
    data.outcomes.rows.some(
      (r) => r.forecast.record_id === query.anchor && r.state === 'withheld',
    )
  )
    throw new ApiError(
      403,
      'Current outcome context is withheld. Protected content and drafts cleared.',
    );
  return data;
}

export function useReview(role: Role, caseId: string, caseVersion: number) {
  const scope = `${role}:${caseId}:${caseVersion}`;
  const [publishedScope, setPublishedScope] = useState(scope);
  const [data, setData] = useState<ReviewWorkspaceData | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const current = useRef<AbortController | null>(null);
  const query = useRef<ReviewQuery>({});
  const keys = useRef(new Map<string, string>());
  const owns = useCallback(
    (token: AbortController) =>
      current.current === token && !token.signal.aborted,
    [],
  );
  const begin = () => {
    current.current?.abort();
    const token = new AbortController();
    current.current = token;
    return token;
  };
  const load = useCallback(
    async (next: ReviewQuery = {}) => {
      current.current?.abort();
      const token = new AbortController();
      current.current = token;
      query.current = next;
      setBusy(true);
      setData(null);
      setError('');
      setStatus('');
      try {
        const result = safeReview(
          await reviewApi.load(role, caseId, next, token.signal),
          caseId,
          next,
        );
        if (!owns(token)) return;
        setPublishedScope(scope);
        setData(result);
      } catch (cause) {
        if (!owns(token)) return;
        setPublishedScope(scope);
        setData(null);
        setError(
          cause instanceof Error
            ? cause.message
            : 'Workflow unavailable. Retry.',
        );
      } finally {
        if (owns(token)) setBusy(false);
      }
    },
    [caseId, role, scope, owns],
  );
  useEffect(() => {
    query.current = {};
    keys.current.clear();
    current.current?.abort();
    const token = new AbortController();
    current.current = token;
    void (async () => {
      try {
        const result = safeReview(
          await reviewApi.load(role, caseId, {}, token.signal),
          caseId,
          {},
        );
        if (!owns(token)) return;
        setPublishedScope(scope);
        setData(result);
        setError('');
        setStatus('');
      } catch (cause) {
        if (!owns(token)) return;
        setPublishedScope(scope);
        setData(null);
        setError(
          cause instanceof Error
            ? cause.message
            : 'Workflow unavailable. Retry.',
        );
      } finally {
        if (owns(token)) setBusy(false);
      }
    })();
    return () => token.abort();
  }, [role, caseId, scope, owns]);
  useEffect(() => {
    const changed = (event: Event) => {
      if ((event as CustomEvent<{ caseId: string }>).detail?.caseId === caseId)
        void load(query.current);
    };
    window.addEventListener('dis-os:selection-changed', changed);
    return () =>
      window.removeEventListener('dis-os:selection-changed', changed);
  }, [caseId, load]);

  async function perform(
    work: (
      signal: AbortSignal,
    ) => Promise<{ id: string; kind: 'record' | 'anchor' }>,
    requireCurrent = false,
  ) {
    const token = begin(),
      retained = query.current;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const created = await work(token.signal);
      if (!owns(token)) return;
      const next: ReviewQuery =
        created.kind === 'record'
          ? { record: created.id }
          : { anchor: created.id };
      const result = safeReview(
        await reviewApi.load(role, caseId, next, token.signal),
        caseId,
        next,
      );
      if (!owns(token)) return;
      query.current = next;
      setPublishedScope(scope);
      setData(result);
      setStatus(
        'Saved a new immutable record. Previous records are unchanged.',
      );
    } catch (cause) {
      if (!owns(token)) return;
      let failure = cause;
      if (
        cause instanceof ApiError &&
        cause.status === 422 &&
        (retained.record || retained.anchor)
      ) {
        try {
          const checked = safeReview(
            await reviewApi.load(role, caseId, retained, token.signal),
            caseId,
            retained,
          );
          if (!owns(token)) return;
          if (checked.case_version !== caseVersion)
            throw new ApiError(
              409,
              'Case changed; reopen the current decision before saving.',
            );
          if (
            requireCurrent &&
            ((checked.anchor?.summary.kind === 'selection' &&
              !checked.anchor_is_current_selection) ||
              (checked.detail?.plan &&
                ['stale', 'superseded', 'reconsideration_requested'].includes(
                  checked.detail.current_status ?? '',
                )))
          )
            throw new ApiError(
              409,
              'Decision or plan changed; explicitly reopen the current revision. Draft cleared.',
            );
          setPublishedScope(scope);
          setData(checked);
          setError(cause.message);
          return;
        } catch (recheck) {
          if (!owns(token)) return;
          failure = recheck;
        }
      }
      setPublishedScope(scope);
      setData(null);
      setStatus('');
      setError(
        failure instanceof Error
          ? failure.message
          : 'Action failed. Recheck current access.',
      );
    } finally {
      if (owns(token)) setBusy(false);
    }
  }
  function key(body: unknown) {
    const signature = JSON.stringify(body),
      old = keys.current.get(signature);
    if (old) return old;
    const value = crypto.randomUUID();
    keys.current.set(signature, value);
    return value;
  }
  return {
    data: publishedScope === scope ? data : null,
    busy: publishedScope !== scope || busy,
    error: publishedScope === scope ? error : '',
    status: publishedScope === scope ? status : '',
    load,
    perform,
    key,
  };
}
