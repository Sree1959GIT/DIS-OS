import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CouncilWorkspace } from './CouncilWorkspace';
import { BusinessAnalyst } from './BusinessAnalyst';
import { DecisionWorkspace } from './DecisionWorkspace';
import { ReviewWorkspace } from './ReviewWorkspace';
import { EvaluationWorkspace } from './EvaluationWorkspace';
import { QuantitativeWorkspace } from './QuantitativeWorkspace';
import {
  EvidencePicker,
  LinkedEvidence,
  readEvidenceSelection,
} from './EvidenceLinks';
import {
  casesApi,
  ApiError,
  type Case,
  type Workspace,
  type MemoryView,
  type Role,
  type Audit,
  type ClaimView,
} from './case-api';

const text = (data: FormData, key: string) =>
  String(data.get(key) ?? '').trim();
const lines = (value: string) =>
  value
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean);
const message = (error: unknown) =>
  error instanceof Error
    ? error.message
    : 'The action failed. Please try again.';
const date = (value: string) =>
  new Date(value).toLocaleString('en', { timeZone: 'UTC' }) + ' UTC';

function Field({
  label,
  name,
  initial = '',
  multiline = false,
  required = true,
  type = 'text',
  max = 500,
}: {
  label: string;
  name: string;
  initial?: string;
  multiline?: boolean;
  required?: boolean;
  type?: string;
  max?: number;
}) {
  return (
    <label>
      {label}
      {multiline ? (
        <textarea
          name={name}
          defaultValue={initial}
          required={required}
          maxLength={max}
          rows={3}
        />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={initial}
          required={required}
          maxLength={max}
        />
      )}
    </label>
  );
}

function ActionForm({
  label,
  submit,
  children,
  onSave,
}: {
  label: string;
  submit: string;
  children: ReactNode;
  onSave: (data: FormData) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  return (
    <form
      aria-label={label}
      className="case-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const data = new FormData(event.currentTarget);
        setBusy(true);
        setError('');
        setSaved(false);
        try {
          await onSave(data);
          setSaved(true);
        } catch (cause) {
          setError(message(cause));
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        <legend>{label}</legend>
        {children}
        <button type="submit">{busy ? 'Saving…' : submit}</button>
      </fieldset>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {saved && <p role="status">Saved. The current version is shown below.</p>}
    </form>
  );
}

function CaseFields({ value }: { value?: Case }) {
  return (
    <>
      <Field label="Case title" name="title" initial={value?.title} />
      <Field
        label="Decision question"
        name="question"
        initial={value?.question}
        multiline
      />
      <Field
        label="Options (one per line)"
        name="options"
        initial={value?.options?.join('\n')}
        multiline
        required={false}
        max={10000}
      />
      <p>
        Up to30 option labels. Labels must be unique after Unicode NFKC
        normalization, case folding and collapsed Unicode whitespace. Saved
        display labels and earlier case versions are preserved.
      </p>
      <Field
        label="Constraints (one per line)"
        name="constraints"
        initial={value?.constraints?.join('\n')}
        multiline
        required={false}
        max={10000}
      />
    </>
  );
}

function MemoryCard({
  item,
  workspace,
  role,
  refresh,
}: {
  item: MemoryView;
  workspace: Workspace;
  role: Role;
  refresh: () => Promise<void>;
}) {
  const r = item.record;
  const heading = useId();
  const editable =
    workspace.can_edit && ['draft', 'extracted'].includes(r.lifecycle);
  return (
    <article className="case-memory" aria-labelledby={heading}>
      <div className="section-heading">
        <h3 id={heading}>{r.title}</h3>
        <span className="badge">
          {r.record_type} · {r.lifecycle} · v{r.version}
        </span>
      </div>
      {r.excerpt && (
        <blockquote>
          {r.excerpt}
          <small>Location: {r.locator}</small>
        </blockquote>
      )}
      <p>
        <strong>
          {item.factual_support_eligible
            ? 'Eligible evidence'
            : 'Not eligible for factual support'}
        </strong>{' '}
        · {item.freshness.replace('_', ' ')}
      </p>
      <p className="hint">
        Expiry: {item.expiry_status === 'due' ? 'date reached' : 'not yet due'}.
      </p>
      <p className="hint">{item.next_action}</p>
      <details>
        <summary>Source and review details</summary>
        <dl className="metadata">
          <div>
            <dt>Source</dt>
            <dd>
              {r.source.title} · {r.source.reference}
            </dd>
          </div>
          <div>
            <dt>Owner</dt>
            <dd>{r.owner_name}</dd>
          </div>
          <div>
            <dt>Review by</dt>
            <dd>{date(r.freshness.review_at)}</dd>
          </div>
          <div>
            <dt>Expires</dt>
            <dd>{date(r.freshness.expires_at)}</dd>
          </div>
          <div>
            <dt>Consent reference</dt>
            <dd>
              {r.consent.reference} · {date(r.consent.recorded_at)}
            </dd>
          </div>
          <div>
            <dt>Authority</dt>
            <dd>{r.authority} · Demo only</dd>
          </div>
          {r.source_record && (
            <div>
              <dt>Captured source version</dt>
              <dd>
                {r.source_record.record_id} · v{r.source_record.version}
              </dd>
            </div>
          )}
          {r.approval && (
            <div>
              <dt>Demo review approval</dt>
              <dd>
                {date(r.approval.approved_at)} · v{r.approval.record_version}
              </dd>
            </div>
          )}
        </dl>
        {r.relationships.length > 0 && (
          <p>
            Relationships:{' '}
            {r.relationships
              .map((x) => `${x.relation} ${x.record_id} v${x.version}`)
              .join('; ')}
          </p>
        )}
      </details>
      {item.available_transitions.length > 0 && (
        <ActionForm
          key={`review-${r.version}`}
          label={`Review ${r.title}`}
          submit="Apply lifecycle action"
          onSave={async (data) => {
            const target = item.available_transitions.find(
              (t) => t === text(data, 'target'),
            );
            if (!target) throw new Error('Choose an available action.');
            await casesApi.transition(role, workspace.case.id, r.id, {
              target,
              expected_version: r.version,
              reason: text(data, 'reason'),
            });
            await refresh();
          }}
        >
          <label>
            Lifecycle action
            <select name="target" defaultValue={item.available_transitions[0]}>
              {item.available_transitions.map((target) => (
                <option key={target} value={target}>
                  Mark {target}
                </option>
              ))}
            </select>
          </label>
          <Field label="Review reason" name="reason" />
        </ActionForm>
      )}
      {editable && (
        <details>
          <summary>Edit draft details</summary>
          <ActionForm
            key={`edit-${r.version}`}
            label={`Edit ${r.title}`}
            submit="Save record revision"
            onSave={async (data) => {
              const related = workspace.memory.find(
                (m) => m.record.id === text(data, 'related'),
              );
              const relation = text(data, 'relation') as
                'supports' | 'supersedes' | 'derived_from' | 'contradicts';
              await casesApi.memory(role, workspace.case.id, r.id, {
                expected_version: r.version,
                reason: text(data, 'reason'),
                title: text(data, 'title'),
                excerpt:
                  r.record_type === 'excerpt' ? text(data, 'excerpt') : null,
                locator:
                  r.record_type === 'excerpt' ? text(data, 'locator') : null,
                relationships: related
                  ? [
                      {
                        record_id: related.record.id,
                        version: related.record.version,
                        relation,
                      },
                    ]
                  : [],
              });
              await refresh();
            }}
          >
            <Field label="Record title" name="title" initial={r.title} />
            {r.record_type === 'excerpt' && (
              <>
                <Field
                  label="Excerpt text"
                  name="excerpt"
                  initial={r.excerpt ?? ''}
                  multiline
                  max={4000}
                />
                <Field
                  label="Excerpt location"
                  name="locator"
                  initial={r.locator ?? ''}
                />
              </>
            )}
            <label>
              Relationship
              <select
                name="relation"
                defaultValue={r.relationships[0]?.relation ?? 'supports'}
              >
                {['supports', 'supersedes', 'derived_from', 'contradicts'].map(
                  (t) => (
                    <option key={t}>{t}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Related record
              <select
                name="related"
                defaultValue={r.relationships[0]?.record_id ?? ''}
              >
                <option value="">None</option>
                {workspace.memory
                  .filter((m) => m.record.id !== r.id)
                  .map((m) => (
                    <option value={m.record.id} key={m.record.id}>
                      {m.record.title} · v{m.record.version}
                    </option>
                  ))}
              </select>
            </label>
            <Field label="Change reason" name="reason" />
          </ActionForm>
        </details>
      )}
    </article>
  );
}

function ClaimCard({
  item,
  workspace,
  role,
  refresh,
}: {
  item: ClaimView;
  workspace: Workspace;
  role: Role;
  refresh: () => Promise<void>;
}) {
  const c = item.claim;
  const [evidenceChanged, setEvidenceChanged] = useState(false);
  return (
    <article className="case-memory">
      <h3>{item.display_label}</h3>
      <p>{c.text}</p>
      <p className="hint">
        Version {c.version} · {c.evidence.length} versioned evidence link(s)
      </p>
      {c.evidence.length > 0 && (
        <ul>
          {c.evidence.map((ref) => (
            <li key={`${ref.record_id}:${ref.version}`}>
              <LinkedEvidence
                role={role}
                caseId={workspace.case.id}
                claimId={c.id}
                reference={ref}
                title={
                  workspace.memory.find((m) => m.record.id === ref.record_id)
                    ?.record.title ?? 'Evidence'
                }
              />
            </li>
          ))}
        </ul>
      )}
      {workspace.can_edit && (
        <details>
          <summary>Revise claim or assumption</summary>
          <ActionForm
            label="Revise claim"
            submit="Save claim revision"
            onSave={async (data) => {
              await casesApi.updateClaim(role, workspace.case.id, c.id, {
                text: text(data, 'text'),
                kind:
                  text(data, 'kind') === 'factual' ? 'factual' : 'assumption',
                evidence_change: evidenceChanged
                  ? {
                      previous: c.evidence,
                      replacement: readEvidenceSelection(
                        data,
                        workspace.memory,
                        c.evidence,
                      ),
                    }
                  : null,
                expected_version: c.version,
                reason: text(data, 'reason'),
              });
              await refresh();
            }}
          >
            <Field
              label="Claim or assumption text"
              name="text"
              initial={c.text}
              multiline
            />
            <label>
              Classification
              <select name="kind" defaultValue={c.kind}>
                <option value="assumption">Explicit assumption</option>
                <option value="factual">
                  Factual claim — requires eligible evidence
                </option>
              </select>
            </label>
            <EvidencePicker
              memory={workspace.memory}
              selected={c.evidence}
              onChange={() => setEvidenceChanged(true)}
            />
            <Field label="Change reason" name="reason" />
          </ActionForm>
        </details>
      )}
    </article>
  );
}

function CaseSession({ role }: { role: Role }) {
  const [defaultDates] = useState(() => {
    const now = Date.now();
    return {
      review: new Date(now + 7 * 86400000).toISOString().slice(0, 16),
      expires: new Date(now + 30 * 86400000).toISOString().slice(0, 16),
    };
  });
  const [cases, setCases] = useState<Case[]>([]);
  const [current, setCurrent] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);
  const [audit, setAudit] = useState<Audit[] | null>(null);
  const [auditError, setAuditError] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);
  const auditRequest = useRef<AbortController | null>(null);
  const [attempt, setAttempt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusAfterOpen = useRef(false);
  const selected = useRef(
    new URLSearchParams(window.location.search).get('case'),
  );
  const canCreate = role === 'analyst' || role === 'steward';
  async function open(id: string) {
    auditRequest.current?.abort();
    setAuditLoading(false);
    setAuditError('');
    focusAfterOpen.current = true;
    setLoading(true);
    setCurrent(null);
    setAudit(null);
    setError('');
    setDenied(false);
    const url = new URL(window.location.href);
    if (selected.current !== id) url.searchParams.delete('calculation');
    selected.current = id;
    url.searchParams.set('case', id);
    window.history.replaceState(null, '', url);
    try {
      setCurrent(await casesApi.open(role, id));
    } catch (cause) {
      setError(message(cause));
      setDenied(cause instanceof ApiError && [403, 404].includes(cause.status));
    } finally {
      setLoading(false);
    }
  }
  async function refresh() {
    auditRequest.current?.abort();
    setAuditLoading(false);
    setAuditError('');
    const [list, detail] = await Promise.all([
      casesApi.list(role),
      selected.current
        ? casesApi.open(role, selected.current)
        : Promise.resolve(null),
    ]);
    setCases(list);
    setCurrent(detail);
    setAudit(null);
  }
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      casesApi.list(role, controller.signal),
      selected.current
        ? casesApi.open(role, selected.current, controller.signal)
        : Promise.resolve(null),
    ]).then(
      ([list, detail]) => {
        if (!controller.signal.aborted) {
          setCases(list);
          setCurrent(detail);
          setLoading(false);
        }
      },
      (cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(message(cause));
          setDenied(
            cause instanceof ApiError && [403, 404].includes(cause.status),
          );
          setLoading(false);
        }
      },
    );
    return () => {
      controller.abort();
      auditRequest.current?.abort();
    };
  }, [role, attempt]);
  useEffect(() => {
    if (!loading && current && focusAfterOpen.current) {
      heading.current?.focus();
      focusAfterOpen.current = false;
    }
  }, [loading, current]);
  return (
    <>
      {loading && (
        <p role="status" className="status-panel">
          Loading decision cases…
        </p>
      )}
      {error && (
        <div role="alert" className="status-panel">
          <h2>{denied ? 'Case access unavailable' : 'Cases unavailable'}</h2>
          <p>{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              setError('');
              setAttempt(attempt + 1);
            }}
          >
            Retry cases
          </button>
          {denied && (
            <button
              className="secondary"
              onClick={() => {
                selected.current = null;
                const url = new URL(window.location.href);
                url.searchParams.delete('case');
                window.history.replaceState(null, '', url);
                setCurrent(null);
                setError('');
                setDenied(false);
                setLoading(true);
                setAttempt(attempt + 1);
              }}
            >
              Show accessible cases
            </button>
          )}
        </div>
      )}
      {!loading && !error && (
        <div className="case-layout">
          <section aria-label="Case list" className="case-list">
            <h2>Your cases</h2>
            {cases.length ? (
              <ul>
                {cases.map((c) => (
                  <li key={c.id}>
                    <button
                      className={
                        current?.case.id === c.id
                          ? 'selected-case'
                          : 'secondary'
                      }
                      onClick={() => void open(c.id)}
                    >
                      {c.title}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No cases yet. Create a case to begin.</p>
            )}
            {canCreate && (
              <details>
                <summary>Create a decision case</summary>
                <ActionForm
                  label="Create case"
                  submit="Create case"
                  onSave={async (data) => {
                    const created = await casesApi.create(role, {
                      title: text(data, 'title'),
                      question: text(data, 'question'),
                      options: lines(text(data, 'options')),
                      constraints: lines(text(data, 'constraints')),
                      access_class:
                        text(data, 'access') === 'restricted'
                          ? 'restricted'
                          : 'internal',
                    });
                    await open(created.id);
                    setCases(await casesApi.list(role));
                  }}
                >
                  <CaseFields />
                  <label>
                    Case access
                    <select name="access">
                      <option value="internal">All permitted demo roles</option>
                      <option value="restricted">
                        Analyst, steward and auditor only
                      </option>
                    </select>
                  </label>
                </ActionForm>
              </details>
            )}
          </section>
          <section className="case-detail" aria-label="Current case">
            {!current && (
              <p className="status-panel">
                Choose a case to review, or create one.
              </p>
            )}
            {current && (
              <>
                <p className="eyebrow">
                  CURRENT CASE · VERSION {current.case.version}
                </p>
                <h2 ref={heading} tabIndex={-1}>
                  {current.case.title}
                </h2>
                <p>{current.case.question}</p>
                <button
                  className="secondary"
                  onClick={() => void open(current.case.id)}
                >
                  Reload case
                </button>
                <div className="case-plan">
                  <div>
                    <h3>Options</h3>
                    {current.case.options.length ? (
                      <ul>
                        {current.case.options.map((o, i) => (
                          <li key={i}>{o}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>No options recorded.</p>
                    )}
                  </div>
                  <div>
                    <h3>Constraints</h3>
                    {current.case.constraints.length ? (
                      <ul>
                        {current.case.constraints.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>No constraints recorded.</p>
                    )}
                  </div>
                </div>
                {current.missing_information.length > 0 && (
                  <aside
                    className="case-missing"
                    aria-label="Missing information"
                  >
                    <h3>What to add next</h3>
                    <ul>
                      {current.missing_information.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </aside>
                )}
                {!current.can_edit && (
                  <p className="case-notice">
                    Read access. Editing requires an analyst or steward; review
                    actions require a steward.
                  </p>
                )}
                {current.can_edit && (
                  <details>
                    <summary>Edit question, options and constraints</summary>
                    <ActionForm
                      key={current.case.version}
                      label="Edit case"
                      submit="Save case changes"
                      onSave={async (data) => {
                        await casesApi.update(role, current.case.id, {
                          title: text(data, 'title'),
                          question: text(data, 'question'),
                          options: lines(text(data, 'options')),
                          constraints: lines(text(data, 'constraints')),
                          access_class: current.case.access_class,
                          expected_version: current.case.version,
                          reason: text(data, 'reason'),
                        });
                        await refresh();
                      }}
                    >
                      <CaseFields value={current.case} />
                      <Field label="Change reason" name="reason" />
                    </ActionForm>
                  </details>
                )}
                <QuantitativeWorkspace workspace={current} role={role} />
                <CouncilWorkspace workspace={current} role={role} />
                <BusinessAnalyst
                  key={`${current.case.id}:${current.case.version}:${role}`}
                  workspace={current}
                  role={role}
                />
                <DecisionWorkspace workspace={current} role={role} />
                <ReviewWorkspace workspace={current} role={role} />
                <EvaluationWorkspace workspace={current} role={role} />
                <section className="section" aria-label="Sources and evidence">
                  <h2>Sources & evidence</h2>
                  <p className="hint">
                    Manual entries only. References are recorded as text; no
                    URLs are fetched. Review actions never run automatically.
                  </p>
                  {current.can_edit && (
                    <details>
                      <summary>Add a manual source</summary>
                      <ActionForm
                        label="Add source"
                        submit="Save source"
                        onSave={async (data) => {
                          await casesApi.source(role, current.case.id, {
                            title: text(data, 'title'),
                            reference: text(data, 'reference'),
                            kind:
                              text(data, 'kind') === 'synthetic'
                                ? 'synthetic'
                                : 'human',
                            consent_reference: text(data, 'consent'),
                            review_at: new Date(
                              text(data, 'review') + 'Z',
                            ).toISOString(),
                            expires_at: new Date(
                              text(data, 'expires') + 'Z',
                            ).toISOString(),
                            access_class:
                              text(data, 'access') === 'restricted'
                                ? 'restricted'
                                : 'internal',
                          });
                          await refresh();
                        }}
                      >
                        <Field label="Source title" name="title" />
                        <Field
                          label="Source reference (not fetched)"
                          name="reference"
                        />
                        <label>
                          Source origin
                          <select name="kind">
                            <option value="human">
                              Manually supplied reference
                            </option>
                            <option value="synthetic">Synthetic example</option>
                          </select>
                        </label>
                        <Field
                          label="Consent or permission reference"
                          name="consent"
                        />
                        <Field
                          label="Review by (UTC)"
                          name="review"
                          type="datetime-local"
                          initial={defaultDates.review}
                        />
                        <Field
                          label="Expires (UTC)"
                          name="expires"
                          type="datetime-local"
                          initial={defaultDates.expires}
                        />
                        <label>
                          Source access
                          <select name="access">
                            <option value="internal">
                              All permitted case roles
                            </option>
                            <option value="restricted">
                              Analyst, steward and auditor only
                            </option>
                          </select>
                        </label>
                      </ActionForm>
                    </details>
                  )}
                  {current.can_edit &&
                    current.memory.some(
                      (m) => m.record.record_type === 'source',
                    ) && (
                      <details>
                        <summary>Capture an evidence excerpt</summary>
                        <ActionForm
                          label="Capture excerpt"
                          submit="Save excerpt"
                          onSave={async (data) => {
                            const source = current.memory.find(
                              (m) => m.record.id === text(data, 'source'),
                            );
                            if (!source) throw new Error('Select a source.');
                            await casesApi.excerpt(role, current.case.id, {
                              title: text(data, 'title'),
                              source_record: {
                                record_id: source.record.id,
                                version: source.record.version,
                              },
                              excerpt: text(data, 'excerpt'),
                              locator: text(data, 'locator'),
                              access_class: source.record.access_class,
                            });
                            await refresh();
                          }}
                        >
                          <label>
                            Source and version
                            <select name="source" required>
                              {current.memory
                                .filter(
                                  (m) => m.record.record_type === 'source',
                                )
                                .map((m) => (
                                  <option value={m.record.id} key={m.record.id}>
                                    {m.record.title} · v{m.record.version}
                                  </option>
                                ))}
                            </select>
                          </label>
                          <Field label="Excerpt title" name="title" />
                          <Field
                            label="Excerpt text"
                            name="excerpt"
                            multiline
                            max={4000}
                          />
                          <Field
                            label="Page, section or location"
                            name="locator"
                          />
                        </ActionForm>
                      </details>
                    )}
                  {current.memory.length ? (
                    current.memory.map((item) => (
                      <MemoryCard
                        key={item.record.id}
                        item={item}
                        workspace={current}
                        role={role}
                        refresh={refresh}
                      />
                    ))
                  ) : (
                    <p>No sources yet. Add a reference and its review dates.</p>
                  )}
                </section>
                <section
                  className="section"
                  aria-label="Claims and assumptions"
                >
                  <h2>Claims & assumptions</h2>
                  <p className="case-notice">
                    This demo cannot establish real factual claims. Save
                    uncertain statements as explicit assumptions, even after a
                    demo review.
                  </p>
                  {current.can_edit && (
                    <details>
                      <summary>Add a claim or assumption</summary>
                      <ActionForm
                        label="Add claim"
                        submit="Save claim"
                        onSave={async (data) => {
                          await casesApi.claim(role, current.case.id, {
                            text: text(data, 'text'),
                            kind:
                              text(data, 'kind') === 'factual'
                                ? 'factual'
                                : 'assumption',
                            evidence: readEvidenceSelection(
                              data,
                              current.memory,
                            ),
                          });
                          await refresh();
                        }}
                      >
                        <Field
                          label="Claim or assumption text"
                          name="text"
                          multiline
                        />
                        <label>
                          Classification
                          <select name="kind">
                            <option value="assumption">
                              Explicit assumption
                            </option>
                            <option value="factual">
                              Factual claim — requires eligible evidence
                            </option>
                          </select>
                        </label>
                        <EvidencePicker memory={current.memory} />
                      </ActionForm>
                    </details>
                  )}
                  {current.claims.length ? (
                    current.claims.map((item) => (
                      <ClaimCard
                        key={`${item.claim.id}-${item.claim.version}`}
                        item={item}
                        workspace={current}
                        role={role}
                        refresh={refresh}
                      />
                    ))
                  ) : (
                    <p>
                      No statements recorded. Label assumptions before relying
                      on them.
                    </p>
                  )}
                </section>
                <section className="section" aria-label="Case audit history">
                  <h2>Case audit history</h2>
                  {current.can_audit ? (
                    <>
                      <button
                        className="secondary"
                        disabled={auditLoading}
                        onClick={async () => {
                          auditRequest.current?.abort();
                          const controller = new AbortController();
                          auditRequest.current = controller;
                          const caseId = current.case.id;
                          setAuditLoading(true);
                          setAuditError('');
                          try {
                            const events = await casesApi.audit(
                              role,
                              caseId,
                              controller.signal,
                            );
                            if (
                              !controller.signal.aborted &&
                              selected.current === caseId
                            ) {
                              setAudit(events);
                            }
                          } catch (cause) {
                            if (
                              !controller.signal.aborted &&
                              selected.current === caseId
                            ) {
                              setAuditError(message(cause));
                            }
                          } finally {
                            if (
                              !controller.signal.aborted &&
                              selected.current === caseId
                            ) {
                              setAuditLoading(false);
                            }
                          }
                        }}
                      >
                        Load case audit
                      </button>
                      {auditLoading && <p role="status">Loading case audit…</p>}
                      {auditError && (
                        <p role="alert">
                          {auditError} Use Load case audit to retry.
                        </p>
                      )}
                      {audit && (
                        <ol className="audit-list">
                          {audit.map((e) => (
                            <li key={e.id}>
                              <strong>{e.action.replaceAll('_', ' ')}</strong> ·{' '}
                              {e.resource_version
                                ? `v${e.resource_version}`
                                : 'access'}
                              <p>{e.reason}</p>
                              {e.evidence_change && (
                                <p>
                                  Evidence links changed from{' '}
                                  {e.evidence_change.previous
                                    .map(
                                      (ref) =>
                                        `${ref.record_id} v${ref.version}`,
                                    )
                                    .join(', ') || 'none'}{' '}
                                  to{' '}
                                  {e.evidence_change.replacement
                                    .map(
                                      (ref) =>
                                        `${ref.record_id} v${ref.version}`,
                                    )
                                    .join(', ') || 'none'}
                                  .
                                </p>
                              )}
                              <small>
                                {date(e.occurred_at)} · actor {e.actor_id}
                                {e.from_lifecycle &&
                                  ` · ${e.from_lifecycle} → ${e.to_lifecycle}`}
                              </small>
                            </li>
                          ))}
                        </ol>
                      )}
                    </>
                  ) : (
                    <p>
                      Audit access requires a steward or auditor demo session.
                    </p>
                  )}
                </section>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}

export function CaseWorkspace({
  authenticatedRole,
}: { authenticatedRole?: Role } = {}) {
  const [demoRole, setRole] = useState<Role>('analyst');
  const role = authenticatedRole ?? demoRole;
  return (
    <>
      <div className="section-heading">
        <div>
          <p className="eyebrow">BUSINESS DECISIONS · SPRINT 4A</p>
          <h1>Decision cases</h1>
        </div>
        {!authenticatedRole && (
          <label className="session-picker">
            Local demo session
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              <option value="analyst">Analyst · prepare</option>
              <option value="steward">Steward · review</option>
              <option value="viewer">Viewer · read</option>
              <option value="auditor">Auditor · inspect</option>
            </select>
          </label>
        )}
      </div>
      <p className="demo-notice">
        {authenticatedRole
          ? 'Fictional authenticated subjects; no production identity service.'
          : 'Local demo identities, not production authentication.'}{' '}
        All entered data is demo-only; restart behavior follows the storage mode
        above. Do not enter confidential data.
      </p>
      <CaseSession key={role} role={role} />
    </>
  );
}
