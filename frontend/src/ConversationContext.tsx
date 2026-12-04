import { useEffect, useRef, useState } from 'react';
import { casesApi, type Case, type Workspace, type Role } from './case-api';
import {
  advisorApi,
  type ContextSelection,
  type Understanding,
  type PlanSummary,
} from './advisor-api';
import { contextMatches } from './advisor-dialogue';

export function selectedUnderstanding(
  workspace: Workspace,
  fields: ContextSelection['fields'],
): Understanding {
  const c = workspace.case;
  const all: Understanding = {
    question: c.question,
    goal: c.intent?.desired_outcome,
    timing: c.intent?.timing,
    constraints: c.constraints,
    assumptions: c.intent?.assumptions,
    uncertainties: c.intent?.uncertainties,
  };
  return Object.fromEntries(
    Object.entries(all).filter(
      ([name, value]) =>
        fields.includes(name as ContextSelection['fields'][number]) &&
        value != null &&
        (!Array.isArray(value) || value.length),
    ),
  );
}

export function ConversationContext({
  role,
  question,
  authenticated,
  onUse,
  onOpen,
  onWithhold,
}: {
  role: Role;
  question: string;
  authenticated: boolean;
  onUse: (selection: ContextSelection[], values: Understanding) => void;
  onOpen: (id: string) => void;
  onWithhold: () => void;
}) {
  const [cases, setCases] = useState<Case[]>([]);
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [selected, setSelected] = useState<Workspace | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const owner = useRef({ ticket: 0 });
  useEffect(() => {
    const counter = owner.current,
      ticket = ++counter.ticket,
      controller = new AbortController();
    Promise.all([
      casesApi.list(role, controller.signal),
      advisorApi.list(role, controller.signal),
    ]).then(
      ([decisions, saved]) => {
        if (ticket === counter.ticket) {
          setCases(decisions);
          setPlans(saved);
          setError('');
          setLoading(false);
        }
      },
      (cause: unknown) => {
        if (ticket === counter.ticket) {
          setCases([]);
          setPlans([]);
          setSelected(null);
          setError(
            cause instanceof Error
              ? cause.message
              : 'Saved context unavailable',
          );
          setLoading(false);
          onWithhold();
        }
      },
    );
    return () => {
      ++counter.ticket;
      controller.abort();
    };
  }, [role, retry, onWithhold]);
  async function inspect(id: string) {
    const ticket = ++owner.current.ticket;
    setSelected(null);
    setError('');
    setLoading(true);
    onUse([], {});
    try {
      const value = await casesApi.open(role, id);
      if (ticket === owner.current.ticket) {
        setSelected(value);
        setError('');
      }
    } catch (cause) {
      if (ticket === owner.current.ticket) {
        setCases([]);
        setPlans([]);
        setError(
          cause instanceof Error ? cause.message : 'Context unavailable',
        );
        onWithhold();
      }
    } finally {
      if (ticket === owner.current.ticket) setLoading(false);
    }
  }
  const candidates = cases.filter((c) =>
    contextMatches(question, `${c.title} ${c.question}`),
  );
  return (
    <details
      className="conversation-context"
      open={selected ? true : undefined}
    >
      <summary>
        {authenticated
          ? 'Your permitted saved context'
          : 'Fictional workspace context · public demo identity'}
      </summary>
      <p>
        {authenticated
          ? 'Your current server session and workspace determine this list.'
          : 'This demo workspace is not a remembered anonymous profile.'}{' '}
        Suggestions use simple word matches, not semantic retrieval. No decision
        or document is used until you select its fields and confirm currentness.
        No name/email matching.
      </p>
      {loading && (
        <p role="status">
          Checking permitted decisions and saved plan conversations…
        </p>
      )}
      {error && <p role="alert">{error} Saved context is withheld.</p>}
      <button
        type="button"
        className="secondary"
        onClick={() => {
          ++owner.current.ticket;
          setCases([]);
          setPlans([]);
          setSelected(null);
          setLoading(true);
          setRetry((v) => v + 1);
          onWithhold();
        }}
      >
        Reload permitted context
      </button>
      {!loading && !error && (
        <>
          <h3>Potentially relevant decisions · not yet used</h3>
          {!candidates.length && (
            <p>
              No matching permitted decision is available. You can supply
              details here instead.
            </p>
          )}
          {candidates.map((c) => (
            <button
              type="button"
              className="secondary"
              key={c.id}
              onClick={() => void inspect(c.id)}
            >
              Inspect saved decision: {c.title}
            </button>
          ))}
          <h3>Saved plan conversations</h3>
          {!plans.length && (
            <p>
              No saved plan conversations in this workspace. No remembered
              profile is assumed.
            </p>
          )}
          {plans
            .filter((p) => contextMatches(question, p.question))
            .map((p) => (
              <button
                type="button"
                className="secondary"
                key={p.id}
                onClick={() => onOpen(p.id)}
              >
                Reopen plan conversation: {p.question} · v{p.version}
              </button>
            ))}
        </>
      )}
      {selected && (
        <form
          className="case-form"
          key={`${selected.case.id}:${selected.case.version}`}
          aria-label="Review selected saved context"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const fields = f
              .getAll('context-field')
              .map(String) as ContextSelection['fields'];
            if (!fields.length) {
              setError(
                'Choose at least one context field or exclude this decision.',
              );
              return;
            }
            const memory = f.getAll('context-memory').map((value) => {
              const [record_id, version] = String(value).split(':');
              return { record_id, version: Number(version) };
            });
            onUse(
              [
                {
                  case: {
                    record_id: selected.case.id,
                    version: selected.case.version,
                  },
                  fields,
                  memory,
                  current_confirmed: true,
                  correction: String(f.get('correction') ?? '').trim() || null,
                },
              ],
              selectedUnderstanding(selected, fields),
            );
          }}
        >
          <h3>
            Review {selected.case.title} · exact v{selected.case.version}
          </h3>
          <p>
            Updated {selected.case.updated_at}. Case context is a user
            statement, not a certified fact. Check whether it is still current
            before using it.
          </p>
          {(
            [
              'question',
              'goal',
              'constraints',
              'timing',
              'assumptions',
              'uncertainties',
            ] as const
          ).map((field) => {
            const value = selectedUnderstanding(selected, [field])[field];
            return (
              <label key={field}>
                <input type="checkbox" name="context-field" value={field} />
                Use saved {field}:{' '}
                {Array.isArray(value)
                  ? value.join(' · ') || 'Unknown'
                  : value || 'Unknown'}
              </label>
            );
          })}
          <h4>Manual sources/excerpts · no fetching</h4>
          {!selected.memory.length && (
            <p>No supplied source records. No research has been performed.</p>
          )}
          {selected.memory.map((m) => (
            <details key={m.record.id}>
              <summary>
                {m.record.title} · v{m.record.version} · {m.freshness}
              </summary>
              <p>
                Reference:{' '}
                {m.record.source?.reference ??
                  m.record.source_record?.record_id}
                ; owner {m.record.owner_name}; {m.record.lifecycle}; authority{' '}
                {m.record.authority}; review {m.record.freshness.review_at};
                expiry {m.record.freshness.expires_at}. Planning references are
                not factual support. Synthetic material remains ineligible.
              </p>
              {m.record.excerpt && (
                <p>Exact supplied excerpt: {m.record.excerpt}</p>
              )}
              <label>
                <input
                  type="checkbox"
                  name="context-memory"
                  value={`${m.record.id}:${m.record.version}`}
                />
                Include this exact planning reference
              </label>
            </details>
          ))}
          <label>
            Your correction or qualification (user statement, not a source edit)
            <textarea name="correction" maxLength={500} />
          </label>
          <label>
            <input type="checkbox" required />I reviewed these selected fields
            and checked whether material context is still current.
          </label>
          <button>Use only this reviewed context</button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              ++owner.current.ticket;
              setSelected(null);
              onUse([], {});
            }}
          >
            Exclude saved context
          </button>
        </form>
      )}
    </details>
  );
}
