import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthenticatedAccess } from './AuthenticatedAccess';
import { ApiError, type Role } from './case-api';
import { BrandSymbol } from './prototype/BrandSymbol';
import { ConversationContext } from './ConversationContext';
import {
  advisorApi,
  wireUnderstanding,
  type AdvisorInput,
  type AdvisorPlan,
  type AdvisorProposal,
  type ContextSelection,
  type Understanding,
  type Specialist,
} from './advisor-api';
import {
  emptyDialogue,
  prompts,
  promptFor,
  reply,
  simpleIntent,
  complexIntent,
  suggestedRoles,
  type Dialogue,
} from './advisor-dialogue';
import './advisor.css';

const names: Record<Specialist | 'conversation_advisor', string> = {
  evidence_librarian: 'Evidence Librarian',
  quantitative_analyst: 'Quantitative Analyst',
  business_analyst: 'Business Analyst',
  risk_advocate: 'Risk / Devil’s Advocate',
  decision_planner: 'Decision Planner',
  verifier: 'Verifier',
  advisor: 'Concise Advisor',
  domain_sme: 'Domain SME (software, not a professional)',
  adversarial_reviewer: 'Adversarial Reviewer',
  geopolitical_analyst: 'Neutral supplied-source Geopolitical Analyst',
  conversation_advisor: 'One-to-one advisor (offline)',
};
const mandatory = new Set<Specialist>(['risk_advocate', 'verifier', 'advisor']);
const message = (e: unknown) =>
  e instanceof Error ? e.message : 'Workspace request unavailable.';
type Preferences = AdvisorInput['preferences'];
const defaults: Preferences = {
  breadth: 'balanced',
  requested: [],
  excluded: [],
};
function known(u: Understanding): Understanding {
  return Object.fromEntries(
    Object.entries(u).filter(
      ([, v]) => v != null && (!Array.isArray(v) || v.length),
    ),
  );
}
function unknownFields(d: Dialogue): AdvisorInput['unknown_fields'] {
  const cleared = new Set(d.explicitUnknowns ?? []);
  return (
    [
      'question',
      'goal',
      'constraints',
      'timing',
      'assumptions',
      'uncertainties',
    ] as const
  ).filter((field) => cleared.has(field));
}

function Summary({ value }: { value: Understanding }) {
  return (
    <dl className="advisor-summary">
      {(
        [
          'question',
          'goal',
          'constraints',
          'timing',
          'assumptions',
          'uncertainties',
        ] as const
      ).map((name) => (
        <div key={name}>
          <dt>
            {name === 'assumptions' ? 'Explicit assumptions · not facts' : name}
          </dt>
          <dd>
            {Array.isArray(value[name])
              ? value[name].join(' · ') || 'Unknown'
              : value[name] || 'Unknown'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Flow({
  role,
  authenticated = false,
  initial,
  onPublicChange,
  onAccess,
}: {
  role?: Role;
  authenticated?: boolean;
  initial: Dialogue;
  onPublicChange?: (draft: Dialogue) => void;
  onAccess: (draft: Dialogue) => void;
}) {
  const [dialogue, setDialogue] = useState(initial);
  const [text, setText] = useState('');
  const [contexts, setContexts] = useState<ContextSelection[]>([]);
  const [contextValues, setContextValues] = useState<Understanding>({});
  const [confirmed, setConfirmed] = useState(initial.confirmed ?? false);
  const [correcting, setCorrecting] = useState(false);
  const [prefs, setPrefs] = useState<Preferences>(defaults);
  const [assignments, setAssignments] = useState<AdvisorInput['assignments']>(
    [],
  );
  const [proposal, setProposal] = useState<AdvisorProposal | null>(null);
  const [plan, setPlan] = useState<AdvisorPlan | null>(null);
  const [historical, setHistorical] = useState<AdvisorPlan | null>(null);
  const [valid, setValid] = useState(false);
  const [dirty, setDirty] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const request = useRef({ ticket: 0 });
  const abort = useRef<AbortController | null>(null);
  const key = useRef({ body: '', id: '' });
  const composer = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const counter = request.current;
    return () => {
      ++counter.ticket;
      abort.current?.abort();
    };
  }, []);
  const withhold = useCallback(() => {
    ++request.current.ticket;
    abort.current?.abort();
    setContexts([]);
    setContextValues({});
    setProposal(null);
    setPlan(null);
    setHistorical(null);
    setDialogue(emptyDialogue());
    setConfirmed(false);
    setValid(false);
    setDirty(true);
    setBusy(false);
    setAssignments([]);
    setPrefs(defaults);
    setStatus('');
    key.current = { body: '', id: '' };
  }, []);
  function touch(clear = false) {
    ++request.current.ticket;
    abort.current?.abort();
    setBusy(false);
    setValid(false);
    setDirty(true);
    setHistorical(null);
    setError('');
    if (clear) setProposal(null);
  }
  const combined = {
    ...known(contextValues),
    ...known(dialogue.understanding),
  };
  for (const field of unknownFields(dialogue) ?? [])
    if (
      field === 'constraints' ||
      field === 'assumptions' ||
      field === 'uncertainties'
    )
      combined[field] = [];
    else combined[field] = null;
  const current = promptFor({ ...dialogue, understanding: combined });
  function answer(value: string, impact?: AdvisorInput['impact']) {
    touch(true);
    setConfirmed(false);
    const next = reply(dialogue, value, impact, contextValues);
    setDialogue(next);
    onPublicChange?.(next);
    setText('');
    requestAnimationFrame(() => composer.current?.focus());
  }
  function input(): AdvisorInput {
    return {
      understanding: wireUnderstanding(dialogue.understanding),
      impact: dialogue.impact ?? 'uncertain',
      transcript: dialogue.turns,
      unknown_fields: unknownFields(dialogue),
      confirmed: true,
      contexts,
      preferences: prefs,
      assignments,
    };
  }
  function requestKey(body: unknown) {
    const serialized = JSON.stringify(body);
    if (key.current.body !== serialized)
      key.current = { body: serialized, id: crypto.randomUUID() };
    return key.current.id;
  }
  const perform = useCallback(
    async <T,>(
      work: (signal: AbortSignal) => Promise<T>,
      accept: (value: T) => void,
    ) => {
      const own = ++request.current.ticket,
        controller = new AbortController();
      abort.current?.abort();
      abort.current = controller;
      setBusy(true);
      setError('');
      setStatus('');
      try {
        const value = await work(controller.signal);
        if (own === request.current.ticket) accept(value);
      } catch (cause) {
        if (own === request.current.ticket) {
          if (
            !(cause instanceof ApiError) ||
            ![409, 422].includes(cause.status)
          )
            withhold();
          setError(message(cause));
        }
      } finally {
        if (own === request.current.ticket) setBusy(false);
      }
    },
    [withhold],
  );
  const openPlan = useCallback(
    (id: string, version?: number) => {
      if (!role) return;
      // Full protected state is withheld until this exact read completes.
      setProposal(null);
      setHistorical(null);
      setValid(false);
      setPlan(null);
      setDialogue(emptyDialogue());
      setContexts([]);
      setContextValues({});
      setConfirmed(false);
      void perform(
        (signal) => advisorApi.get(role, id, version, signal),
        (value) => {
          if (version) {
            setHistorical(value);
            return;
          }
          setPlan(value);
          setProposal(value.proposal);
          setPrefs(value.input.preferences ?? defaults);
          setAssignments(value.input.assignments ?? []);
          setDialogue({
            understanding: value.input.understanding,
            explicitUnknowns: value.input.unknown_fields,
            impact: value.input.impact,
            turns: value.input.transcript,
            answered: (value.input.unknown_fields ?? []).flatMap((field) =>
              field === 'uncertainties'
                ? ['uncertainty' as const]
                : field === 'goal' ||
                    field === 'constraints' ||
                    field === 'timing'
                  ? [field]
                  : [],
            ),
          });
          setContexts(value.input.contexts ?? []);
          setConfirmed(true);
          setValid(false);
          setDirty(false);
          setContextValues(
            value.proposal.contexts.reduce<Understanding>(
              (current, source) => ({ ...current, ...known(source.values) }),
              {},
            ),
          );
          setStatus(
            'Reopened exact saved conversation and plan. Approval is historical for that version; recheck context and preview before any new approval or edit. No work has executed.',
          );
        },
      );
    },
    [role, perform],
  );
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('plan');
    let active = true;
    void Promise.resolve().then(() => {
      if (active && id && role) openPlan(id);
    });
    return () => {
      active = false;
    };
  }, [role, openPlan]);
  const applyReviewedContext = useCallback(
    (selected: ContextSelection[], values: Understanding) => {
      ++request.current.ticket;
      abort.current?.abort();
      setBusy(false);
      setContexts(selected);
      setContextValues(values);
      setConfirmed(false);
      setProposal(null);
      setValid(false);
      setDirty(true);
      setHistorical(null);
      if (selected.length)
        setDialogue((d) => ({
          ...d,
          turns: [
            ...d.turns,
            {
              speaker: 'user',
              kind: 'user_statement',
              text: 'Use only the selected saved fields after reviewing their currentness.',
            },
          ],
        }));
    },
    [],
  );
  const canWrite = role === 'analyst' || role === 'steward';
  return (
    <>
      <p className="case-notice">
        Offline advisor · deterministic, answer-dependent rules, not a live
        conversational model. No specialist executes here. Fictional business
        decisions only.
      </p>
      {!role && (
        <p>
          You can explore without signing in. I have no remembered profile for
          you. If context would help,{' '}
          <button
            type="button"
            className="secondary"
            onClick={() => onAccess(dialogue)}
          >
            Use permitted saved context or sign in
          </button>
          , or provide the relevant details here.
        </p>
      )}
      {role && (
        <>
          <p>
            {authenticated
              ? 'Your signed-in workspace is available. Select relevant context before using it.'
              : 'Explicit fictional demo workspace access; this is not sign-in or a remembered anonymous profile.'}{' '}
            Saved plans follow existing shared-workspace role access, not
            private-profile storage.
          </p>
          <ConversationContext
            role={role}
            question={dialogue.understanding.question ?? ''}
            authenticated={authenticated}
            onUse={applyReviewedContext}
            onOpen={openPlan}
            onWithhold={withhold}
          />
          {contexts.length > 0 && (
            <p>
              Using only reviewed context from{' '}
              {contexts
                .map((c) => `${c.case.record_id} v${c.case.version}`)
                .join(' · ')}
              .{' '}
              <button
                className="secondary"
                onClick={() => applyReviewedContext([], {})}
              >
                Exclude all saved context
              </button>
            </p>
          )}
        </>
      )}
      {error && (
        <p role="alert">
          {error} No specialist has executed. If a save response was lost,
          reopen saved plans before retrying.
        </p>
      )}
      {status && <p role="status">{status}</p>}
      {busy && (
        <p role="status">
          Checking this exact proposal and current access…{' '}
          <button
            onClick={() => {
              ++request.current.ticket;
              abort.current?.abort();
              setBusy(false);
              setStatus(
                'Stopped waiting. Accepted saves may remain; no remote computation or rollback is implied.',
              );
            }}
          >
            Stop waiting
          </button>
        </p>
      )}
      <ol className="conversation-transcript" aria-label="Advisor conversation">
        {dialogue.turns.map((turn, index) => (
          <li key={index} className={turn.speaker}>
            <strong>
              {turn.speaker === 'user'
                ? 'You · user statement'
                : 'Advisor · offline prompt'}
            </strong>
            <p>{turn.text}</p>
          </li>
        ))}
      </ol>
      {!confirmed && !correcting && (
        <section aria-label="Current advisor question">
          <p aria-live="polite">{prompts[current]}</p>
          {current === 'opening' && (
            <div className="advisor-actions">
              <button onClick={() => answer(simpleIntent)}>
                Try a simple fictional decision
              </button>
              <button onClick={() => answer(complexIntent)}>
                Try a complex fictional decision
              </button>
            </div>
          )}
          {current === 'impact' ? (
            <div className="advisor-actions">
              <button
                onClick={() => answer('A small reversible decision', 'simple')}
              >
                Small and reversible
              </button>
              <button
                onClick={() =>
                  answer('Costs, people or lasting consequences', 'complex')
                }
              >
                Costs, people or lasting risks
              </button>
              <button
                onClick={() => answer('Impact is not yet clear', 'uncertain')}
              >
                I’m not sure yet
              </button>
            </div>
          ) : (
            current !== 'reflect' && (
              <form
                className="case-form"
                aria-label="Reply to advisor"
                onSubmit={(e) => {
                  e.preventDefault();
                  answer(text);
                }}
              >
                <label>
                  Your reply
                  <textarea
                    ref={composer}
                    value={text}
                    maxLength={500}
                    required
                    onChange={(e) => setText(e.target.value)}
                  />
                </label>
                <button disabled={dialogue.turns.length > 36}>
                  Send reply
                </button>
                {['goal', 'constraints', 'uncertainty', 'timing'].includes(
                  current,
                ) && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => answer('Leave unknown')}
                  >
                    Leave unknown
                  </button>
                )}
              </form>
            )
          )}
          {current === 'reflect' && (
            <>
              <h2>Does this capture your decision?</h2>
              <Summary value={combined} />
              {contexts.map(
                (c) =>
                  c.correction && (
                    <p key={c.case.record_id}>
                      Your saved-context correction (not a source edit):{' '}
                      {c.correction}
                    </p>
                  ),
              )}
              <button
                onClick={() => {
                  const next = {
                    ...dialogue,
                    confirmed: true,
                    turns: [
                      ...dialogue.turns,
                      {
                        speaker: 'advisor' as const,
                        kind: 'offline_prompt' as const,
                        text: prompts.reflect,
                      },
                      {
                        speaker: 'user' as const,
                        kind: 'user_statement' as const,
                        text: 'Yes, that captures my decision. Propose the team, but do not execute it.',
                      },
                    ],
                  };
                  setDialogue(next);
                  onPublicChange?.(next);
                  setConfirmed(true);
                }}
              >
                Yes, that captures my decision
              </button>
              <button className="secondary" onClick={() => setCorrecting(true)}>
                Correct the understanding
              </button>
            </>
          )}
        </section>
      )}
      {correcting && (
        <form
          className="case-form"
          aria-label="Correct understood decision"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const edited: Understanding = {};
            for (const field of ['question', 'goal', 'timing'] as const)
              edited[field] = String(f.get(field) ?? '').trim() || null;
            for (const field of [
              'constraints',
              'assumptions',
              'uncertainties',
            ] as const)
              edited[field] = String(f.get(field) ?? '')
                .split('\n')
                .map((v) => v.trim())
                .filter(Boolean);
            let u = { ...dialogue.understanding };
            const cleared = new Set(dialogue.explicitUnknowns ?? []);
            for (const field of Object.keys(
              edited,
            ) as (keyof Understanding)[]) {
              const fallback = [
                'constraints',
                'assumptions',
                'uncertainties',
              ].includes(field)
                ? []
                : null;
              if (
                JSON.stringify(edited[field] ?? fallback) ===
                JSON.stringify(combined[field] ?? fallback)
              )
                continue;
              // Unchanged saved values remain derived references, not silently
              // copied user statements. An explicit clear defeats fallback.
              u = { ...u, [field]: edited[field] };
              const value = edited[field];
              if (value == null || (Array.isArray(value) && !value.length))
                cleared.add(field);
              else cleared.delete(field);
            }
            const next = {
              ...dialogue,
              confirmed: false,
              understanding: u,
              explicitUnknowns: [...cleared],
              answered: [
                ...new Set([
                  ...dialogue.answered,
                  'goal' as const,
                  'constraints' as const,
                  'uncertainty' as const,
                  'timing' as const,
                ]),
              ],
            };
            touch(true);
            setDialogue(next);
            onPublicChange?.(next);
            setConfirmed(false);
            setCorrecting(false);
          }}
        >
          <h2>Correct your understanding · user statements</h2>
          {(
            [
              'question',
              'goal',
              'constraints',
              'timing',
              'assumptions',
              'uncertainties',
            ] as const
          ).map((field) => (
            <label key={field}>
              Correct {field}
              <textarea
                name={field}
                defaultValue={
                  Array.isArray(combined[field])
                    ? combined[field].join('\n')
                    : (combined[field] ?? '')
                }
                required={field === 'question'}
                maxLength={
                  ['constraints', 'assumptions', 'uncertainties'].includes(
                    field,
                  )
                    ? 5000
                    : 500
                }
              />
            </label>
          ))}
          <button>Review corrected understanding</button>
        </form>
      )}
      {confirmed && (
        <section aria-label="Proposed discussion room">
          <h2>
            {proposal?.mode === 'specialist_team' ||
            dialogue.impact === 'complex'
              ? 'Proposed discussion room'
              : 'A one-to-one discussion may be enough'}
          </h2>
          <Summary value={proposal && valid ? proposal.summary : combined} />
          <p>
            The first saved outcome is this proposed team and scope. It is not a
            decision or execution approval. Provider time and cost estimates are
            unknown.
          </p>
          <button
            className="secondary"
            onClick={() => {
              touch(true);
              setConfirmed(false);
              setCorrecting(true);
            }}
          >
            Correct intent before planning
          </button>
          <div className="advisor-actions">
            <button
              className="secondary"
              onClick={() => {
                touch();
                setPrefs({ ...prefs, breadth: 'fewer' });
              }}
            >
              Fewer perspectives
            </button>
            <button
              className="secondary"
              onClick={() => {
                touch();
                setPrefs({ ...prefs, breadth: 'more' });
              }}
            >
              More perspectives
            </button>
          </div>
          <details>
            <summary>Choose particular perspectives</summary>
            {(
              Object.keys(names).filter(
                (r) => r !== 'conversation_advisor',
              ) as Specialist[]
            ).map((id) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={
                    mandatory.has(id)
                      ? true
                      : !!prefs.requested?.includes(id) ||
                        (!!proposal?.perspectives.some((p) => p.role === id) &&
                          !prefs.excluded?.includes(id))
                  }
                  disabled={mandatory.has(id)}
                  onChange={(e) => {
                    touch();
                    setPrefs({
                      ...prefs,
                      requested: e.target.checked
                        ? [...new Set([...(prefs.requested ?? []), id])]
                        : prefs.requested?.filter((r) => r !== id),
                      excluded: e.target.checked
                        ? prefs.excluded?.filter((r) => r !== id)
                        : [...new Set([...(prefs.excluded ?? []), id])],
                    });
                  }}
                />
                {names[id]}
                {mandatory.has(id)
                  ? ' · mandatory for any specialist team'
                  : ''}
              </label>
            ))}
            <p>
              One-to-one clarification does not create an executing council. Any
              expanded team must retain Risk, Verifier and Advisor. Removing
              optional perspectives reduces coverage; no tools or professional
              qualifications are granted.
            </p>
          </details>
          {!role ? (
            <>
              <p>
                Provisional offline suggestion:{' '}
                {suggestedRoles(dialogue.impact, prefs.breadth === 'more')
                  .map((r) => names[r as keyof typeof names])
                  .join(' · ')}
                . Permissions and exact scope require workspace validation.
              </p>
              <button onClick={() => onAccess(dialogue)}>
                Review and save the proposal in a workspace
              </button>
            </>
          ) : (
            <>
              <button
                disabled={busy}
                onClick={() =>
                  void perform(
                    (signal) => advisorApi.preview(role, input(), signal),
                    (value) => {
                      setProposal(value);
                      setValid(true);
                      setDirty(true);
                      setStatus(
                        'Preview checked. Review the exact team, context and omissions before saving. Nothing has executed.',
                      );
                    },
                  )
                }
              >
                Update team proposal
              </button>
              {proposal && (
                <>
                  {!valid && (
                    <p role="status">
                      Changes invalidate this preview and any earlier approval.
                      Update and save the proposal before approving.
                    </p>
                  )}
                  <p>{proposal.explanation}</p>
                  <p>
                    Understanding combines labelled user statements with only
                    the reviewed saved fields below. No factual claims are
                    established here; source references and assumptions do not
                    become authoritative through planning approval.
                  </p>
                  {proposal.contexts.length > 0 && (
                    <section aria-label="Exact proposed saved context">
                      <h3>Exactly which saved context is used</h3>
                      {proposal.contexts.map((c) => (
                        <article key={c.case.record_id}>
                          <p>
                            {c.title} · exact decision v{c.case.version};
                            selected fields: {c.selected_fields.join(', ')}.
                            Updated {c.updated_at}. Currentness is your recorded
                            review, not a factual certification.
                          </p>
                          {c.user_correction && (
                            <p>User qualification: {c.user_correction}</p>
                          )}
                          {c.memory.map((m) => (
                            <p key={m.record.id}>
                              {m.record.title} v{m.record.version}; source{' '}
                              {m.captured_source?.title ??
                                m.record.source?.reference}{' '}
                              v{m.captured_source?.version ?? m.record.version};{' '}
                              {m.freshness}. Planning reference only, not
                              factual support.
                            </p>
                          ))}
                        </article>
                      ))}
                    </section>
                  )}
                  {proposal.perspectives.map((p) => (
                    <article className="conversation-perspective" key={p.role}>
                      <h3>
                        {p.name}
                        {p.required ? ' · required' : ''}
                      </h3>
                      <p>Why: {p.reason}</p>
                      <label>
                        Question for {p.name}
                        <textarea
                          maxLength={500}
                          value={
                            assignments?.find((a) => a.role === p.role)
                              ?.question ?? p.question
                          }
                          onChange={(e) => {
                            touch();
                            setAssignments([
                              ...(assignments ?? []).filter(
                                (a) => a.role !== p.role,
                              ),
                              { role: p.role, question: e.target.value },
                            ]);
                          }}
                        />
                      </label>
                      <p>
                        Permitted context domains: {p.domains.join(' · ')}.
                        Expected contribution: {p.expected_contribution}. No
                        tools granted by this plan.
                      </p>
                    </article>
                  ))}
                  <h3>Missing information and omissions</h3>
                  <ul>
                    {[
                      ...proposal.missing_information,
                      ...proposal.omissions,
                    ].map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                  <p>
                    Later execution remains disabled. Existing whole-run
                    ceiling: {proposal.limits.duration_ms}ms;{' '}
                    {proposal.limits.token_units} simulated units;{' '}
                    {proposal.limits.cost_microusd} simulated micro USD. These
                    are limits, not measured price/time. No units are reserved
                    or spent here; a later executable schedule and approval
                    would still be required.
                  </p>
                  {canWrite && (
                    <form
                      aria-label="Save proposed team"
                      className="case-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const reason = String(
                          new FormData(e.currentTarget).get('reason'),
                        );
                        const body = {
                          input: input(),
                          preview_digest: proposal.digest,
                          expected_version: plan?.version ?? 0,
                          reason,
                        };
                        void perform(
                          (signal) =>
                            advisorApi.save(
                              role,
                              { ...body, idempotency_key: requestKey(body) },
                              plan?.id,
                              signal,
                            ),
                          (value) => {
                            setPlan(value);
                            setProposal(value.proposal);
                            setValid(true);
                            setDirty(false);
                            setStatus(
                              'Saved proposed team and exact conversation/context. No decision or council run was created.',
                            );
                            const url = new URL(location.href);
                            url.searchParams.set('plan', value.id);
                            history.replaceState(null, '', url);
                          },
                        );
                      }}
                    >
                      <label>
                        Why save or revise this proposed team?
                        <input name="reason" required maxLength={500} />
                      </label>
                      <button disabled={!valid || busy}>
                        {plan
                          ? 'Save revised proposed team'
                          : 'Save proposed team'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </>
          )}
          {plan && (
            <>
              <p>
                Saved plan v{plan.version} · {plan.id}.{' '}
                {dirty
                  ? 'The current draft has changes and is unapproved.'
                  : plan.approval
                    ? 'Planning approval recorded for this exact saved scope. Execution is disabled.'
                    : 'Proposed; not yet approved.'}
              </p>
              {plan.approval && !dirty && (
                <p>
                  Approved by {plan.approval.actor_id} at{' '}
                  {plan.approval.occurred_at}; reason: {plan.approval.reason}.
                  Approval binds proposal v{plan.approval.proposal_version},
                  digest {plan.approval.proposal_digest}. It grants no
                  execution.
                </p>
              )}
              {canWrite && !dirty && !plan.approval && (
                <form
                  className="case-form"
                  aria-label="Approve exact proposed team"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!role) return;
                    const reason = String(
                      new FormData(e.currentTarget).get('reason'),
                    );
                    const body = {
                      expected_version: plan.version,
                      proposal_digest: plan.proposal.digest,
                      approved: true as const,
                      reason,
                    };
                    void perform(
                      (signal) =>
                        advisorApi.approve(
                          role,
                          plan.id,
                          { ...body, idempotency_key: requestKey(body) },
                          signal,
                        ),
                      (value) => {
                        setPlan(value);
                        setDirty(false);
                        setStatus(
                          'Exact team and scope approved for planning only. No specialist has executed.',
                        );
                      },
                    );
                  }}
                >
                  <label>
                    <input type="checkbox" required />I approve this exact saved
                    team and scope for planning only, and have reviewed current
                    context. Nothing will execute.
                  </label>
                  <label>
                    Planning approval reason
                    <input name="reason" required maxLength={500} />
                  </label>
                  <button disabled={busy}>
                    Approve exact proposed team · do not execute
                  </button>
                </form>
              )}
              <button
                className="secondary"
                disabled={busy}
                onClick={() => {
                  if (!role) return;
                  void perform(
                    (signal) => advisorApi.get(role, plan.id, 1, signal),
                    (value) => setHistorical(value),
                  );
                }}
              >
                Inspect original proposal v1
              </button>
            </>
          )}
          {role && !canWrite && (
            <p>
              Read-only access. Saving, editing and approval require an analyst
              or steward. No execution controls are available.
            </p>
          )}
          {historical && (
            <article aria-label="Historical planning version">
              <h3>
                Historical proposal v{historical.version} · not the current
                draft
              </h3>
              <Summary value={historical.proposal.summary} />
              <p>
                Recorded {historical.created_at}; actor {historical.actor_id};
                reason {historical.reason}. Current read authorization has been
                checked; original snapshots are unchanged.
              </p>
            </article>
          )}
        </section>
      )}
      <p className="hint">
        Voice is not configured. No microphone access or audio transmission
        occurs. Type, review and correct your words throughout. A trustworthy
        transcription/provider path needs separate configuration and privacy
        approval.
      </p>
    </>
  );
}

export function ConversationEntry() {
  const [publicDraft, setPublicDraft] = useState(emptyDialogue);
  const [demo, setDemo] = useState(false);
  const [demoRole, setDemoRole] = useState<Role>('analyst');
  const access = useCallback((draft: Dialogue) => {
    setPublicDraft(draft);
    if (
      document
        .querySelector('meta[name="dis-os-identity"]')
        ?.getAttribute('content') === 'local_authenticated'
    ) {
      const details =
        document.querySelector<HTMLDetailsElement>('.advisor-account');
      if (details) details.open = true;
    } else setDemo(true);
  }, []);
  const publicChange = useCallback(
    (value: Dialogue) => setPublicDraft(value),
    [],
  );
  const publicFlow = (
    <Flow
      key="public"
      initial={publicDraft}
      onPublicChange={publicChange}
      onAccess={access}
    />
  );
  return (
    <div className="advisor-entry conversation-entry">
      <a className="skip-link" href="#conversation-main">
        Skip to advisor conversation
      </a>
      <header className="advisor-header">
        <a
          className="advisor-brand"
          href="/?view=conversation"
          aria-label="DIS-OS advisor Home"
        >
          <BrandSymbol theme="light" />
          DIS-OS
        </a>
        <a href="/?view=cases">Existing decisions</a>
      </header>
      <main id="conversation-main" tabIndex={-1}>
        <p className="eyebrow">ONE-TO-ONE ADVISOR → PROPOSED DISCUSSION ROOM</p>
        <h1>What decision are you facing?</h1>
        <AuthenticatedAccess compact publicContent={publicFlow}>
          {(role) =>
            role ? (
              <Flow
                role={role}
                authenticated
                initial={publicDraft}
                onAccess={access}
              />
            ) : demo ? (
              <>
                <label>
                  Fictional workspace role
                  <select
                    value={demoRole}
                    onChange={(e) => setDemoRole(e.target.value as Role)}
                  >
                    <option value="analyst">Analyst</option>
                    <option value="steward">Steward</option>
                    <option value="viewer">Viewer</option>
                    <option value="auditor">Auditor</option>
                  </select>
                </label>
                <Flow
                  key={demoRole}
                  role={demoRole}
                  initial={publicDraft}
                  onAccess={access}
                />
              </>
            ) : (
              publicFlow
            )
          }
        </AuthenticatedAccess>
      </main>
    </div>
  );
}
