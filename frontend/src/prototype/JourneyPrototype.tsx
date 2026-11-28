import { useRef, useState, type FormEvent } from 'react';

const stages = [
  'Case overview',
  'Evidence',
  'Compare options',
  'Your choice',
  'Roadmap review',
] as const;
type Stage = (typeof stages)[number];
type Choice = { option: string; reason: string; version: number };
const options = ['Run a small pilot', 'Expand the workshop'] as const;
const excerpts = {
  '1': {
    text: 'A small trial could use the existing room, subject to an owner checking availability.',
    source: '1',
    date: '24 Nov 2026',
  },
  '3': {
    text: 'Room availability remains unconfirmed. A named owner must check before any trial.',
    source: '2',
    date: '28 Nov 2026',
  },
} as const;
type Version = keyof typeof excerpts;

export function JourneyPrototype() {
  const analytical =
    new URLSearchParams(location.search).get('direction') === 'analytical';
  const [stage, setStage] = useState<Stage>('Case overview');
  const [role, setRole] = useState('analyst');
  const [selectedVersion, setSelectedVersion] = useState<Version | ''>('');
  const [linkedVersion, setLinkedVersion] = useState<Version | null>(null);
  const [inspecting, setInspecting] = useState<Version>('1');
  const [draftOption, setDraftOption] = useState('');
  const [reason, setReason] = useState('');
  const [choices, setChoices] = useState<Choice[]>([]);
  const [reviewed, setReviewed] = useState(false);
  const [status, setStatus] = useState(
    'Fictional fixture loaded. Nothing has been written to the API.',
  );
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const latest = choices.at(-1);
  const readOnly = role === 'viewer';
  const dirty = Boolean(reason || draftOption || selectedVersion);

  function go(next: Stage) {
    setStage(next);
    setError('');
    requestAnimationFrame(() => heading.current?.focus());
  }
  function inspect(version: Version) {
    setInspecting(version);
    dialog.current?.showModal();
  }
  function choose(event: FormEvent) {
    event.preventDefault();
    if (!draftOption || reason.trim().length < 3) {
      setError(
        'Select an option and explain your choice in at least 3 characters. Your draft is retained.',
      );
      reasonField.current?.focus();
      return;
    }
    if (readOnly) return;
    setChoices([
      ...choices,
      {
        option: draftOption,
        reason: reason.trim(),
        version: choices.length + 1,
      },
    ]);
    setReason('');
    setDraftOption('');
    setError('');
    setReviewed(false);
    setStatus(
      'Choice recorded in this prototype tab only. The recommendation has not changed.',
    );
  }

  return (
    <div
      className={`journey ${analytical ? 'journey-analytical' : 'journey-editorial'}`}
    >
      <a className="journey-skip" href="#journey-main">
        Skip to current task
      </a>
      <div
        className="prototype-banner"
        role="region"
        aria-label="Prototype boundary"
      >
        <strong>Local prototype</strong>
        <span>Fictional data · no API writes · resets on reload</span>
        <a href="/">Open existing application</a>
      </div>
      <header className="journey-topbar">
        <a className="journey-brand" href="/prototype.html">
          <span aria-hidden="true">
            D<span className="brand-dot">·</span>
          </span>
          DIS-OS <small>Decision workspace</small>
        </a>
        <div className="direction-picker" aria-label="Visual alternatives">
          <a
            aria-current={!analytical ? 'page' : undefined}
            href="/prototype.html?direction=editorial"
          >
            A · Editorial
          </a>
          <a
            aria-current={analytical ? 'page' : undefined}
            href="/prototype.html?direction=analytical"
          >
            B · Analytical
          </a>
        </div>
        <label className="role-control">
          Prototype role
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setReason('');
              setDraftOption('');
              setSelectedVersion('');
              setError('');
              dialog.current?.close();
              setStatus(
                'Role preview changed. Unsaved inputs cleared; permitted fictional history remains.',
              );
            }}
          >
            <option value="analyst">Analyst preview</option>
            <option value="viewer">Viewer preview</option>
          </select>
        </label>
      </header>
      <div className="journey-layout">
        <aside
          className="journey-navigation"
          aria-label="Case and decision stages"
        >
          <p className="eyebrow">Workspace / fictional business</p>
          <div className="active-case">
            <span className="case-icon" aria-hidden="true">
              M
            </span>
            <div>
              <strong>Meridian workshops</strong>
              <small>Capacity decision · case v1</small>
            </div>
          </div>
          <p className="eyebrow nav-label">Decision journey</p>
          <nav aria-label="Decision stages">
            {stages.map((name, i) => (
              <button
                key={name}
                aria-current={stage === name ? 'step' : undefined}
                onClick={() => go(name)}
              >
                <span className="stage-number">0{i + 1}</span>
                <span>{name}</span>
                {stage === name && (
                  <span className="stage-arrow" aria-hidden="true">
                    →
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="journey-nav-note">
            <span className="tiny-rule" />
            <strong>Your choice stays yours.</strong>
            <p>
              A recommendation is a proposal. You can choose another option and
              record why.
            </p>
          </div>
          <div className="admin-note">
            <span aria-hidden="true">◇</span>
            <div>
              <strong>Evaluation & release</strong>
              <p>
                Administration stays outside this journey. Use the existing
                application with its server permissions.
              </p>
            </div>
          </div>
        </aside>
        <main id="journey-main" className="journey-main" tabIndex={-1}>
          <div className="journey-breadcrumb">
            Cases <span aria-hidden="true">/</span> Meridian workshops{' '}
            <span aria-hidden="true">/</span> {stage}
          </div>
          <div className="task-heading">
            <div>
              <p className="eyebrow">Decision in progress</p>
              <h1 ref={heading} tabIndex={-1}>
                {stage === 'Case overview'
                  ? 'Make room for the next step.'
                  : stage}
              </h1>
            </div>
            <span className="status-tag">
              {dirty ? 'Unsaved local draft' : 'Local fixture only'}
            </span>
          </div>
          <p className="journey-intro">
            Should Meridian expand its workshop, or test demand with a smaller
            pilot first?
          </p>
          <p className="alternative-notice">
            Direction{' '}
            {analytical ? 'B — precise analytical' : 'A — calm editorial'} ·
            awaiting founder selection. Switching direction reloads this local
            fixture.
          </p>
          <div className="journey-status" role="status">
            {status}
          </div>
          {readOnly && (
            <p className="callout">
              Viewer preview: inspect fictional records and history. Add, choose
              and review controls are hidden. This preview is not production
              authorization.
            </p>
          )}
          {stage === 'Case overview' && (
            <>
              <section className="next-action" aria-labelledby="next-heading">
                <div>
                  <p className="eyebrow">Next useful action</p>
                  <h2 id="next-heading">
                    Review what the evidence actually says.
                  </h2>
                  <p>
                    One fictional excerpt is available. Check its source and
                    exact version before linking it to this case.
                  </p>
                </div>
                <button className="primary" onClick={() => go('Evidence')}>
                  Review evidence <span aria-hidden="true">→</span>
                </button>
              </section>
              <section className="case-brief" aria-labelledby="brief-heading">
                <div className="section-label">
                  <span>01 / Brief</span>
                  <span>Owner: Fictional Maya</span>
                </div>
                <h2 id="brief-heading">
                  A reversible step before a bigger commitment
                </h2>
                <p>
                  The objective is to explore workshop capacity while keeping
                  the decision reversible. The brief is a fictional user
                  statement, not a verified business assessment.
                </p>
                <dl className="brief-grid">
                  <div>
                    <dt>Decision to make</dt>
                    <dd>Pilot first or expand now</dd>
                  </div>
                  <div>
                    <dt>Constraint</dt>
                    <dd>Do not commit unconfirmed capacity</dd>
                  </div>
                  <div>
                    <dt>Missing information</dt>
                    <dd>Room availability and supplier costs</dd>
                  </div>
                  <div>
                    <dt>Review trigger</dt>
                    <dd>A capacity check or a supplier quote</dd>
                  </div>
                </dl>
              </section>
              <section aria-labelledby="options-heading">
                <div className="section-label">
                  <span>02 / Alternatives</span>
                  <span>No option selected automatically</span>
                </div>
                <h2 id="options-heading">Two paths, different commitments</h2>
                <div className="option-overview">
                  {options.map((o, i) => (
                    <article key={o}>
                      <span className="option-letter">{i ? 'B' : 'A'}</span>
                      <h3>{o}</h3>
                      <p>
                        {i
                          ? 'More room, with greater commitment. Capacity and cost evidence are still missing.'
                          : 'A bounded trial with a smaller commitment. Demand may remain uncertain.'}
                      </p>
                      <span className="text-status">
                        Feasibility: unconfirmed
                      </span>
                    </article>
                  ))}
                </div>
              </section>
              <div className="journey-footnote">
                No real forecasts, probabilities or quantitative risk estimates
                have been supplied.
              </div>
            </>
          )}
          {stage === 'Evidence' && (
            <section aria-labelledby="evidence-heading">
              <div className="section-label">
                <span>Exact version linking</span>
                <span>Synthetic source</span>
              </div>
              <h2 id="evidence-heading">Capacity review note</h2>
              <p className="callout">
                Illustrative, unassessed evidence. It cannot establish factual
                support, even if reviewed in the demo.
              </p>
              <blockquote>{excerpts['3'].text}</blockquote>
              <p className="metadata">
                Current excerpt v3 · captured source v2 · owner Fictional Maya
              </p>
              <div className="inline-actions">
                <button onClick={() => inspect('3')}>Inspect current v3</button>
                <button onClick={() => inspect('1')}>
                  Inspect historical v1
                </button>
              </div>
              {linkedVersion && (
                <div className="saved-record">
                  <strong>Linked excerpt v{linkedVersion}</strong>
                  <p>
                    {linkedVersion === '1'
                      ? 'Historical link retained. Current excerpt is v3; it has not replaced your link.'
                      : 'Explicitly linked current excerpt v3.'}
                  </p>
                  <button onClick={() => inspect(linkedVersion)}>
                    Inspect saved linked version
                  </button>
                </div>
              )}
              {!readOnly && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!selectedVersion) return;
                    setLinkedVersion(selectedVersion);
                    setSelectedVersion('');
                    setStatus(
                      'Exact excerpt version linked locally. Evidence remains illustrative and ineligible for factual support.',
                    );
                  }}
                >
                  <label>
                    Choose an excerpt version
                    <select
                      value={selectedVersion}
                      required
                      onChange={(e) =>
                        setSelectedVersion(e.target.value as Version | '')
                      }
                    >
                      <option value="">Select a version explicitly</option>
                      <option value="1">v1 · historical · source v1</option>
                      <option value="3">v3 · current · source v2</option>
                    </select>
                  </label>
                  <button className="primary" type="submit">
                    Link selected version
                  </button>
                </form>
              )}
              <button
                className="text-button"
                onClick={() => go('Compare options')}
              >
                Continue to comparison →
              </button>
            </section>
          )}
          {stage === 'Compare options' && (
            <section aria-labelledby="compare-heading">
              <div className="section-label">
                <span>User-entered qualitative judgments</span>
                <span>No computed winner</span>
              </div>
              <h2 id="compare-heading">Compare commitments, not confidence.</h2>
              <p>
                These fictional assessments illustrate the review structure. No
                engine scores or probabilities are invented.
              </p>
              <div className="comparison-grid">
                {options.map((o, i) => (
                  <article key={o}>
                    <p className="eyebrow">Option {i ? 'B' : 'A'}</p>
                    <h3>{o}</h3>
                    <dl>
                      <div>
                        <dt>Feasibility</dt>
                        <dd>Unknown until capacity review</dd>
                      </div>
                      <div>
                        <dt>Resources & dependencies</dt>
                        <dd>
                          {i
                            ? 'Additional space, supplier quote and capacity owner'
                            : 'Existing room, a named reviewer and availability check'}
                        </dd>
                      </div>
                      <div>
                        <dt>Qualitative risk</dt>
                        <dd>
                          {i
                            ? 'Larger commitment before demand is understood'
                            : 'A small trial may not represent future demand'}
                        </dd>
                      </div>
                      <div>
                        <dt>Mitigation & residual risk</dt>
                        <dd>
                          {i
                            ? 'Stage the expansion; costs may still change'
                            : 'Bound the trial; uncertainty remains afterwards'}
                        </dd>
                      </div>
                      <div>
                        <dt>Mitigation cost / risk probability</dt>
                        <dd>Unknown / not estimated</dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
              <div className="recommendation">
                <p className="eyebrow">
                  Simulated recommendation · immutable fixture
                </p>
                <h3>Run a small pilot</h3>
                <p>
                  Prefer a reversible trial while capacity is unconfirmed. This
                  is a fixed example, not independent expert judgment.
                </p>
                <p>
                  <strong>Dissent:</strong> A pilot may delay access to needed
                  space. Reconsider if a capacity review supports expansion.
                </p>
              </div>
              <button className="primary" onClick={() => go('Your choice')}>
                Review your choice →
              </button>
            </section>
          )}
          {stage === 'Your choice' && (
            <section aria-labelledby="choice-heading">
              <h2 id="choice-heading">You make the decision.</h2>
              <p>
                The simulated recommendation remains{' '}
                <strong>Run a small pilot</strong>. You may choose differently.
              </p>
              {latest && (
                <article className="saved-record">
                  <span className="eyebrow">
                    Local choice v{latest.version}
                  </span>
                  <h3>{latest.option}</h3>
                  <p>{latest.reason}</p>
                  <p>
                    Actor: Fictional analyst · no backend record or approval
                  </p>
                </article>
              )}
              {!readOnly && (
                <form noValidate onSubmit={choose}>
                  <fieldset>
                    <legend>Choose an option explicitly</legend>
                    {options.map((o) => (
                      <label className="radio-row" key={o}>
                        <input
                          type="radio"
                          name="choice"
                          checked={draftOption === o}
                          value={o}
                          onChange={(e) => setDraftOption(e.target.value)}
                        />
                        {o}
                      </label>
                    ))}
                  </fieldset>
                  <label>
                    Why this choice?
                    <textarea
                      ref={reasonField}
                      name="reason"
                      value={reason}
                      maxLength={600}
                      onChange={(e) => setReason(e.target.value)}
                      aria-describedby={error ? 'choice-error' : 'reason-help'}
                      aria-invalid={Boolean(error)}
                      rows={4}
                    />
                  </label>
                  <p id="reason-help" className="metadata">
                    Explain the trade-off. Drafts stay in this tab while you
                    move between stages; reload resets everything.
                  </p>
                  {error && (
                    <p id="choice-error" role="alert" className="error">
                      {error}
                    </p>
                  )}
                  <button className="primary" type="submit">
                    Record prototype choice
                  </button>
                </form>
              )}
              {choices.length > 0 && (
                <details>
                  <summary>Local choice history ({choices.length})</summary>
                  {choices.map((c) => (
                    <p key={c.version}>
                      <strong>
                        v{c.version} · {c.option}
                      </strong>{' '}
                      — {c.reason}
                    </p>
                  ))}
                </details>
              )}
              <button
                className="text-button"
                onClick={() => go('Roadmap review')}
              >
                Review roadmap risks →
              </button>
            </section>
          )}
          {stage === 'Roadmap review' && (
            <section aria-labelledby="roadmap-heading">
              <h2 id="roadmap-heading">Check the risks before approval.</h2>
              {!latest ? (
                <div className="callout">
                  <p>No explicit choice has been recorded in this prototype.</p>
                  <button onClick={() => go('Your choice')}>
                    Record your choice first
                  </button>
                </div>
              ) : (
                <>
                  <p>
                    Chosen option: <strong>{latest.option}</strong> · local
                    choice v{latest.version}. The simulated recommendation is
                    still Run a small pilot.
                  </p>
                  <article className="roadmap-item">
                    <span className="option-letter">01</span>
                    <div>
                      <h3>Confirm capacity and collect a supplier quote</h3>
                      <p>
                        Proposed owner: Fictional Maya · owner acceptance
                        unconfirmed
                      </p>
                      <p>
                        <strong>Acceptance:</strong> a written capacity check
                        and quote, reviewed against the chosen option.
                      </p>
                      <p>
                        <strong>Deadline & budget:</strong> not agreed. Detailed
                        SMART planning is unavailable in this prototype.
                      </p>
                    </div>
                  </article>
                  <div className="risk-review">
                    <h3>What changed with this choice?</h3>
                    <p>
                      {latest.option === options[1]
                        ? 'Expansion introduces a larger commitment than the proposed pilot. Space, supplier cost and timing remain unresolved.'
                        : 'The pilot limits commitment, but may delay expansion and may not represent later demand.'}
                    </p>
                    <p>
                      <strong>Mitigation:</strong> seek a named capacity review
                      before spending. Mitigation cost remains unknown.
                    </p>
                    <p>
                      <strong>Residual risk:</strong> demand can remain
                      uncertain after review.
                    </p>
                    <p>
                      <strong>Hold when:</strong> capacity, accountable owner,
                      deadline or budget is unresolved.
                    </p>
                  </div>
                  {!readOnly && (
                    <button
                      className="primary"
                      onClick={() => {
                        setReviewed(true);
                        setStatus(
                          'Risk review noted locally. No roadmap was approved and no action was executed.',
                        );
                      }}
                    >
                      Mark risks reviewed in prototype
                    </button>
                  )}
                  {reviewed && (
                    <p className="text-status">
                      Risk review noted locally · approval still required
                    </p>
                  )}
                  <p className="callout">
                    <strong>Approval unavailable here.</strong> A complete
                    roadmap needs exact choice/risk versions, explicit
                    confirmation and a separate authorized approval in the
                    existing application.
                  </p>
                </>
              )}
            </section>
          )}
        </main>
        <aside
          className="journey-context"
          aria-label="Context for this decision"
        >
          <div className="context-heading">
            <h2>Keep in view</h2>
            <span aria-hidden="true">↗</span>
          </div>
          <section>
            <p className="eyebrow">Evidence</p>
            <h3>
              {linkedVersion
                ? `Excerpt v${linkedVersion} linked`
                : 'No excerpt linked yet'}
            </h3>
            <p>Capacity review note · synthetic</p>
            <button
              className="text-button"
              onClick={() =>
                linkedVersion ? inspect(linkedVersion) : go('Evidence')
              }
            >
              {linkedVersion
                ? 'Inspect exact version →'
                : 'Review available excerpt →'}
            </button>
          </section>
          <section>
            <p className="eyebrow">Explicit assumption</p>
            <p>A smaller commitment is preferable while capacity is unknown.</p>
            <span className="text-status neutral">
              User judgment · unverified
            </span>
          </section>
          <section>
            <p className="eyebrow">Unresolved risk</p>
            <h3>Capacity is not confirmed</h3>
            <p>
              Collect a capacity check and supplier quote. Costs, likelihood and
              delivery dates remain unknown.
            </p>
          </section>
          <section>
            <p className="eyebrow">Activity in this tab</p>
            <ol className="activity">
              <li>Fictional case v1 opened</li>
              {linkedVersion && (
                <li>Excerpt v{linkedVersion} linked locally</li>
              )}
              {latest && (
                <li>
                  Choice v{latest.version}: {latest.option}
                </li>
              )}
              {reviewed && <li>Risk review noted; no approval</li>}
            </ol>
          </section>
          <p className="context-footnote">
            This is a visual workflow preview. Role switching is illustrative.
            Backend authorization, audit and release controls remain in the
            existing application.
          </p>
        </aside>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="excerpt-title"
        className="excerpt-dialog"
      >
        <div className="dialog-top">
          <span className="eyebrow">Exact captured version</span>
          <button onClick={() => dialog.current?.close()}>
            Close inspection
          </button>
        </div>
        <h2 id="excerpt-title">Capacity excerpt v{inspecting}</h2>
        <p className="text-status">
          {inspecting === '1'
            ? 'Historical content · current excerpt is v3'
            : 'Current content · v3'}
        </p>
        <blockquote>{excerpts[inspecting].text}</blockquote>
        <dl>
          <div>
            <dt>Captured source</dt>
            <dd>Fictional capacity note v{excerpts[inspecting].source}</dd>
          </div>
          <div>
            <dt>Captured date</dt>
            <dd>{excerpts[inspecting].date} · fictional fixture</dd>
          </div>
          <div>
            <dt>Owner</dt>
            <dd>Fictional Maya</dd>
          </div>
          <div>
            <dt>Source reference</dt>
            <dd>synthetic:meridian/capacity</dd>
          </div>
        </dl>
        <p className="callout">
          Synthetic and unassessed. No factual support eligibility or authority
          is conferred by inspection or linking.
        </p>
      </dialog>
    </div>
  );
}
