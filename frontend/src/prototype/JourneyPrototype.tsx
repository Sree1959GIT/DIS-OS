import { BrandSymbol } from './BrandSymbol';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  appearanceKey,
  cases,
  caseURL,
  parseRoute,
  referenceURL,
  stages,
  type Appearance,
  type CaseId,
  type Stage,
  type Version,
} from './fixtures';

type Choice = { option: string; reason: string; version: number };
type CaseState = {
  linked: Version | null;
  selected: Version | '';
  draftOption: string;
  reason: string;
  choices: Choice[];
  reviewed: boolean;
  error: string;
};
type Event = {
  id: string;
  caseId: CaseId;
  kind: 'Evidence' | 'Choice' | 'Review' | 'Run';
  text: string;
  href: string;
  time: string;
};
const emptyCase = (): CaseState => ({
  linked: null,
  selected: '',
  draftOption: '',
  reason: '',
  choices: [],
  reviewed: false,
  error: '',
});
const initialEvents: Event[] = cases.flatMap((c) => [
  {
    id: `${c.id}-review`,
    caseId: c.id,
    kind: 'Review' as const,
    text: 'Fictional review acknowledged; separate approval remains pending.',
    href: caseURL(c.id, 'roadmap'),
    time: '28 Nov 2026 · fixture',
  },
  {
    id: `${c.id}-run`,
    caseId: c.id,
    kind: 'Run' as const,
    text: 'Simulated council example assembled. No provider was called.',
    href: caseURL(c.id, 'analysis'),
    time: '27 Nov 2026 · fixture',
  },
  {
    id: `${c.id}-evidence`,
    caseId: c.id,
    kind: 'Evidence' as const,
    text: 'Excerpt v3 captured source v2; historical v1 retained.',
    href: referenceURL(c.id, '3'),
    time: '28 Nov 2026 · fixture',
  },
]);
const screens = [
  'Home',
  'Decisions',
  'References',
  'Activity',
  'Settings',
] as const;

function DecisionContext({
  current,
  data,
  onInspect,
}: {
  current: (typeof cases)[number];
  data: CaseState;
  onInspect: () => void;
}) {
  const latest = data.choices.at(-1);
  return (
    <>
      <h2>Decision context</h2>
      <p>{current?.name}</p>
      <section>
        <h3>Exact evidence link</h3>
        {data?.linked ? (
          <>
            <p>
              Excerpt v{data.linked} ·{' '}
              {data.linked === '1' ? 'Historical' : 'Current'} · ineligible
            </p>
            <button onClick={onInspect}>Inspect saved linked version</button>
          </>
        ) : (
          <p>No excerpt linked yet.</p>
        )}
      </section>
      <section>
        <h3>Explicit assumption</h3>
        <p>{current?.assumption}</p>
      </section>
      <section>
        <h3>Current choice</h3>
        <p>
          {latest
            ? `${latest.option} · local v${latest.version}`
            : 'No explicit choice recorded.'}
        </p>
      </section>
      <p className="metadata">
        Fictional, synthetic and unassessed. A readable record is not factual
        authority.
      </p>
    </>
  );
}

export function JourneyPrototype() {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  const [role, setRole] = useState('analyst');
  const [records, setRecords] = useState<Record<CaseId, CaseState>>({
    meridian: emptyCase(),
    harbour: emptyCase(),
  });
  const [events, setEvents] = useState(initialEvents);
  const [status, setStatus] = useState(
    'Fictional workspace loaded. No API writes.',
  );
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState('All');
  const [referenceFilter, setReferenceFilter] = useState('All');
  const [contextOpen, setContextOpen] = useState(true);
  const [inspecting, setInspecting] = useState<{
    caseId: CaseId;
    version: Version;
  } | null>(null);
  const [appearance, setAppearance] = useState<Appearance>(() => {
    try {
      const stored = localStorage.getItem(appearanceKey);
      return stored === 'light' || stored === 'dark' ? stored : 'system';
    } catch {
      return 'system';
    }
  });
  const [osDark, setOsDark] = useState(
    () => matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const [storageStatus, setStorageStatus] = useState('');
  const main = useRef<HTMLElement>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const evidenceDialog = useRef<HTMLDialogElement>(null);
  const navigationDialog = useRef<HTMLDialogElement>(null);
  const contextDialog = useRef<HTMLDialogElement>(null);
  const readOnly = role === 'viewer';
  const current = cases.find((c) => c.id === route?.caseId);
  const data = current ? records[current.id] : null;
  const latest = data?.choices.at(-1);
  const theme =
    appearance === 'system' ? (osDark ? 'dark' : 'light') : appearance;
  const stage = route?.stage;
  const screen = route?.screen;
  const inspectionCase = cases.find((c) => c.id === inspecting?.caseId);

  useEffect(() => {
    function changed() {
      setRoute(parseRoute(location.hash));
      evidenceDialog.current?.close();
      navigationDialog.current?.close();
      contextDialog.current?.close();
      requestAnimationFrame(() => main.current?.focus());
    }
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const changed = () => setOsDark(media.matches);
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);
  useEffect(() => {
    document.documentElement.style.colorScheme = theme;
    document.title = `${current?.name ?? (screen ? screen[0].toUpperCase() + screen.slice(1) : 'Page not found')} · DIS-OS prototype`;
  }, [theme, screen, current]);
  function update(patch: Partial<CaseState>) {
    if (!current || readOnly) return;
    setRecords((previous) => ({
      ...previous,
      [current.id]: { ...previous[current.id], ...patch },
    }));
  }
  function log(kind: Event['kind'], text: string, target: Stage) {
    if (!current) return;
    setEvents((previous) => [
      {
        id: `local-${previous.length}`,
        caseId: current.id,
        kind,
        text,
        href: caseURL(current.id, target),
        time: 'This tab · local action',
      },
      ...previous,
    ]);
  }
  function inspect(caseId: CaseId, version: Version) {
    setInspecting({ caseId, version });
    evidenceDialog.current?.showModal();
  }
  function choose(event: FormEvent) {
    event.preventDefault();
    if (!data || !current || readOnly) return;
    if (!data.draftOption || data.reason.trim().length < 3) {
      update({
        error:
          'Select an option and explain your choice in at least 3 characters. Your draft is retained.',
      });
      reasonField.current?.focus();
      return;
    }
    const choice = {
      option: data.draftOption,
      reason: data.reason.trim(),
      version: data.choices.length + 1,
    };
    update({
      choices: [...data.choices, choice],
      reason: '',
      draftOption: '',
      error: '',
      reviewed: false,
    });
    log(
      'Choice',
      `Local choice v${choice.version}: ${choice.option}. Recommendation unchanged.`,
      'choice',
    );
    setStatus(
      'Choice recorded in this prototype tab only. The recommendation has not changed.',
    );
  }
  function navigation() {
    return (
      <nav aria-label="Global navigation">
        {screens.map((name) => (
          <a
            key={name}
            href={`#/${name.toLowerCase()}`}
            aria-current={screen === name.toLowerCase() ? 'page' : undefined}
          >
            {name}
          </a>
        ))}
      </nav>
    );
  }
  function next(target: Stage, label: string) {
    return (
      <a className="action-link" href={caseURL(current!.id, target)}>
        {label} <span aria-hidden="true">→</span>
      </a>
    );
  }
  function referenceCard(id: CaseId, version: Version) {
    const c = cases.find((item) => item.id === id)!;
    return (
      <article className="reference-detail">
        <p className="eyebrow">
          {version === '1' ? 'Historical content' : 'Current content'} · exact
          excerpt v{version}
        </p>
        <h2>
          {c.source} v{version === '1' ? '1' : '2'}
        </h2>
        <blockquote>{c.excerpts[version]}</blockquote>
        <dl>
          <div>
            <dt>Captured source</dt>
            <dd>
              {c.source} v{version === '1' ? '1' : '2'}
            </dd>
          </div>
          <div>
            <dt>Owner</dt>
            <dd>{c.owner}</dd>
          </div>
          <div>
            <dt>Captured / as of</dt>
            <dd>{version === '1' ? '24' : '28'} Nov 2026 · fixture date</dd>
          </div>
          <div>
            <dt>Lifecycle / authority</dt>
            <dd>Extracted / non-authoritative</dd>
          </div>
          <div>
            <dt>Freshness / consent</dt>
            <dd>Unassessed; fictional source, no real personal data</dd>
          </div>
          <div>
            <dt>Factual support</dt>
            <dd>Ineligible: synthetic provenance, unassessed and unapproved</dd>
          </div>
        </dl>
        <p className="callout">
          Exact-version inspection is not factual verification. Historical
          content never silently replaces a saved link.
        </p>
      </article>
    );
  }

  return (
    <div className="journey journey-editorial multiscreen" data-theme={theme}>
      <a
        className="journey-skip"
        href="#journey-main"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to current task
      </a>
      <div
        className="prototype-banner"
        role="region"
        aria-label="Prototype boundary"
      >
        <strong>Interactive prototype</strong>
        <span>Fictional data · no API writes · work resets on reload</span>
        <a href="/">Open existing application</a>
      </div>
      <header className="journey-topbar">
        <a className="journey-brand" href="#/home" aria-label="DIS-OS Home">
          <BrandSymbol theme={theme} />
          <span className="brand-wordmark">DIS-OS</span>
        </a>
        <div className="desktop-global">{navigation()}</div>
        <button
          className="mobile-menu"
          onClick={() => navigationDialog.current?.showModal()}
        >
          Open navigation
        </button>
        <label className="role-control">
          Prototype role
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setRecords(
                (previous) =>
                  Object.fromEntries(
                    Object.entries(previous).map(([id, value]) => [
                      id,
                      {
                        ...value,
                        selected: '',
                        draftOption: '',
                        reason: '',
                        error: '',
                      },
                    ]),
                  ) as Record<CaseId, CaseState>,
              );
              evidenceDialog.current?.close();
              contextDialog.current?.close();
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
      <div
        className={`workspace-layout ${current && stage ? 'with-case' : ''} ${contextOpen ? '' : 'context-collapsed'}`}
      >
        {current && stage && (
          <aside
            className="journey-navigation"
            aria-label="Case and decision stages"
          >
            <a className="back-link" href="#/decisions">
              ← All decisions
            </a>
            <p className="eyebrow">{current.category} · case v1</p>
            <strong>{current.name}</strong>
            <nav aria-label="Decision stages">
              {stages.map(([id, name], i) => (
                <a
                  href={caseURL(current.id, id)}
                  key={id}
                  aria-current={stage === id ? 'step' : undefined}
                >
                  <span className="stage-number">0{i + 1}</span>
                  {name}
                </a>
              ))}
            </nav>
            <p className="metadata">
              Your choice stays yours. A recommendation is a proposal.
            </p>
          </aside>
        )}
        <main
          id="journey-main"
          className="journey-main"
          tabIndex={-1}
          ref={main}
        >
          <div className="task-heading">
            <div>
              {screen === 'home' && (
                <div className="home-identity">
                  <BrandSymbol theme={theme} />
                  <span className="brand-wordmark">DIS-OS</span>
                </div>
              )}
              <p className="eyebrow" hidden={screen === 'home'}>
                {current && stage
                  ? `${current.name} / ${stages.find((s) => s[0] === stage)?.[1]}`
                  : 'Fictional business workspace'}
              </p>
              <h1>
                {current && stage
                  ? current.question
                  : !route
                    ? 'Page not found'
                    : screen === 'home'
                      ? 'See the options. Choose with clarity.'
                      : screens.find((name) => name.toLowerCase() === screen)}
              </h1>
              {screen === 'home' && (
                <p className="screen-intro">
                  Bring evidence, risks and next steps into one clear decision
                  workspace.
                </p>
              )}
            </div>
            {current && stage && (
              <button
                className="context-toggle"
                aria-expanded={contextOpen}
                aria-controls="context-panel"
                onClick={() => {
                  setContextOpen(!contextOpen);
                }}
              >
                {contextOpen ? 'Hide context' : 'Show context'}
              </button>
            )}
          </div>
          {current && stage && (
            <button
              className="mobile-context"
              onClick={() => contextDialog.current?.showModal()}
            >
              Open decision context
            </button>
          )}
          <p className="local-status" role="status">
            {status}
          </p>
          {readOnly && (
            <p className="callout">
              Viewer preview: read-only fictional records. This demonstrates
              controls, not production authorization.
            </p>
          )}
          {!route && (
            <p>
              This prototype route is unavailable.{' '}
              <a href="#/home">Return Home</a>.
            </p>
          )}
          {screen === 'home' && (
            <>
              <section className="next-action">
                <p className="eyebrow">Next action · Meridian</p>
                <h2>Review the capacity evidence</h2>
                <p>
                  Room availability is still unconfirmed. Inspect the exact
                  source before choosing.
                </p>
                <a
                  className="action-link"
                  href={caseURL('meridian', 'evidence')}
                >
                  Review evidence →
                </a>
              </section>
              <section>
                <div className="section-label">
                  <h2>Resume a decision</h2>
                  <a href="#/decisions">All decisions</a>
                </div>
                <div className="option-overview">
                  {cases.map((c) => (
                    <article key={c.id}>
                      <p className="eyebrow">
                        {c.category} · {c.state}
                      </p>
                      <h3>
                        <a href={caseURL(c.id)}>{c.question}</a>
                      </h3>
                      <p>
                        {records[c.id].choices.at(-1)?.option ??
                          'No explicit choice yet'}
                      </p>
                      <a href={caseURL(c.id)}>Resume {c.name} →</a>
                    </article>
                  ))}
                </div>
              </section>
              <section>
                <h2>Pending reviews</h2>
                {cases.map((c) => (
                  <p key={c.id}>
                    <a href={caseURL(c.id, 'roadmap')}>
                      {c.name}: owner, timing and risk review
                    </a>{' '}
                    ·{' '}
                    {records[c.id].reviewed
                      ? 'Local review noted; approval unavailable'
                      : 'Pending · illustrative'}
                  </p>
                ))}
              </section>
            </>
          )}
          {screen === 'decisions' && !stage && (
            <>
              <p className="screen-intro">
                Two connected fictional decisions. Filter without changing their
                history.
              </p>
              <div className="filter-bar">
                <label>
                  Find a decision
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                <label>
                  Decision status
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {['All', 'Needs review', 'In progress'].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="decision-list">
                {cases
                  .filter(
                    (c) =>
                      (filter === 'All' || c.state === filter) &&
                      `${c.question} ${c.name}`
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  )
                  .map((c) => (
                    <article key={c.id}>
                      <span className="status-tag">{c.state}</span>
                      <h2>
                        <a href={caseURL(c.id)}>{c.question}</a>
                      </h2>
                      <p>
                        {c.name} · {c.owner} · case v1
                      </p>
                      <p>Missing: {c.unknown}</p>
                      <a href={caseURL(c.id)}>Open decision →</a>
                    </article>
                  ))}
              </div>
              {!cases.some(
                (c) =>
                  (filter === 'All' || c.state === filter) &&
                  `${c.question} ${c.name}`
                    .toLowerCase()
                    .includes(search.toLowerCase()),
              ) && (
                <div className="callout">
                  <p>No decisions match these filters.</p>
                  <button
                    onClick={() => {
                      setFilter('All');
                      setSearch('');
                    }}
                  >
                    Clear decision filters
                  </button>
                </div>
              )}
            </>
          )}
          {screen === 'references' && (
            <>
              <p className="screen-intro">
                Sources and captured excerpts, with exact versions. All fixtures
                are ineligible for factual support.
              </p>
              <label>
                Reference case
                <select
                  value={referenceFilter}
                  onChange={(e) => setReferenceFilter(e.target.value)}
                >
                  <option>All</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="reference-layout">
                <nav aria-label="Source versions">
                  {cases
                    .filter(
                      (c) =>
                        referenceFilter === 'All' || referenceFilter === c.id,
                    )
                    .map((c) => (
                      <section key={c.id}>
                        <h2>{c.name}</h2>
                        <p>{c.source} · synthetic</p>
                        {(['3', '1'] as const).map((v) => (
                          <a
                            key={v}
                            href={referenceURL(c.id, v)}
                            aria-current={
                              route?.caseId === c.id && route?.version === v
                                ? 'page'
                                : undefined
                            }
                          >
                            Excerpt v{v} ·{' '}
                            {v === '3' ? 'current' : 'historical'} · source v
                            {v === '3' ? '2' : '1'}
                          </a>
                        ))}
                        <p>
                          Saved link:{' '}
                          {records[c.id].linked
                            ? `v${records[c.id].linked}`
                            : 'none'}
                        </p>
                        <a href={caseURL(c.id, 'evidence')}>
                          Open case evidence →
                        </a>
                      </section>
                    ))}
                </nav>
                <section aria-label="Selected exact reference">
                  {current && route?.version ? (
                    <>
                      {referenceCard(current.id, route.version)}
                      <a href={caseURL(current.id, 'evidence')}>
                        Return to {current.name} evidence →
                      </a>
                    </>
                  ) : (
                    <p className="callout">
                      Choose a current or historical excerpt to inspect its
                      captured source.
                    </p>
                  )}
                </section>
              </div>
            </>
          )}
          {screen === 'activity' && (
            <>
              <p className="screen-intro">
                Fictional changes and this tab's actions. This is not a durable
                audit log.
              </p>
              <label>
                Activity type
                <select
                  value={activityFilter}
                  onChange={(e) => setActivityFilter(e.target.value)}
                >
                  {['All', 'Evidence', 'Choice', 'Review', 'Run'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <ol className="activity-list">
                {events
                  .filter(
                    (e) =>
                      activityFilter === 'All' || e.kind === activityFilter,
                  )
                  .map((e) => (
                    <li key={e.id}>
                      <p className="eyebrow">
                        {e.kind} · {e.time}
                      </p>
                      <h2>
                        <a href={e.href}>
                          {cases.find((c) => c.id === e.caseId)?.name}
                        </a>
                      </h2>
                      <p>{e.text}</p>
                    </li>
                  ))}
              </ol>
              {!events.some(
                (e) => activityFilter === 'All' || e.kind === activityFilter,
              ) && (
                <p className="callout">
                  No activity of this type yet. A local explicit choice will
                  appear here.
                </p>
              )}
            </>
          )}
          {screen === 'settings' && (
            <>
              <p className="screen-intro">
                Make the prototype comfortable to read.
              </p>
              <section className="settings-section">
                <h2>Appearance</h2>
                <fieldset>
                  <legend>Color theme</legend>
                  {(['light', 'dark', 'system'] as const).map((value) => (
                    <label className="radio-row" key={value}>
                      <input
                        type="radio"
                        name="appearance"
                        checked={appearance === value}
                        onChange={() => {
                          setAppearance(value);
                          try {
                            localStorage.setItem(appearanceKey, value);
                            setStorageStatus(
                              'Appearance preference saved on this browser only.',
                            );
                          } catch {
                            setStorageStatus(
                              'Browser storage is unavailable. Appearance works for this tab only.',
                            );
                          }
                        }}
                      />
                      {value[0].toUpperCase() + value.slice(1)}
                    </label>
                  ))}
                </fieldset>
                <p>
                  Current appearance: <strong>{theme}</strong>. System follows
                  your operating system, including changes while this tab is
                  open.
                </p>
                <p role="status">{storageStatus}</p>
                <p>
                  Only the non-sensitive appearance preference is stored
                  locally. Cases, evidence links, choices, drafts, filters and
                  role previews reset on reload.
                </p>
              </section>
              <section>
                <h2>Prototype boundaries</h2>
                <p>
                  Role preview is available in the header. Context visibility
                  and filters last only in this tab.
                </p>
                <p>
                  Account, membership, provider configuration and production
                  administration are not supported here. Evaluation and release
                  remain in the existing application, outside the everyday
                  journey.
                </p>
                <a href="/">Open existing application</a>
              </section>
            </>
          )}
          {current && stage && data && (
            <>
              <p className="callout persistent-warning">
                Synthetic, unassessed fixtures cannot support factual claims.
                Unknown: {current.unknown}. No action or approval is executed
                here.
              </p>
              {stage === 'overview' && (
                <>
                  <section className="next-action">
                    <p className="eyebrow">Next action</p>
                    <h2>Check the evidence before committing</h2>
                    <p>
                      Confirm ownership and missing information, then compare
                      the commitments.
                    </p>
                    {next('evidence', 'Review evidence')}
                  </section>
                  <section>
                    <h2>Decision brief</h2>
                    <dl>
                      <div>
                        <dt>Objective</dt>
                        <dd>Understand the trade-off before spending</dd>
                      </div>
                      <div>
                        <dt>Constraint</dt>
                        <dd>No commitment before an accountable review</dd>
                      </div>
                      <div>
                        <dt>Missing information</dt>
                        <dd>{current.unknown}</dd>
                      </div>
                      <div>
                        <dt>Explicit assumption</dt>
                        <dd>{current.assumption}</dd>
                      </div>
                    </dl>
                    <div className="option-overview">
                      {current.options.map((option, i) => (
                        <article key={option}>
                          <p className="eyebrow">Option {i ? 'B' : 'A'}</p>
                          <h3>{option}</h3>
                          <p>
                            Feasibility unconfirmed. Resources, cost and timing
                            need review.
                          </p>
                        </article>
                      ))}
                    </div>
                  </section>
                </>
              )}
              {stage === 'evidence' && (
                <section>
                  <h2>{current.source}</h2>
                  <blockquote>{current.excerpts['3']}</blockquote>
                  <p className="metadata">
                    Current excerpt v3 · captured source v2 · owner{' '}
                    {current.owner}
                  </p>
                  <div className="inline-actions">
                    <button onClick={() => inspect(current.id, '3')}>
                      Inspect current v3
                    </button>
                    <button onClick={() => inspect(current.id, '1')}>
                      Inspect historical v1
                    </button>
                    <a href={referenceURL(current.id, '3')}>
                      Browse source versions
                    </a>
                  </div>
                  {data.linked && (
                    <div className="saved-record">
                      <strong>Linked excerpt v{data.linked}</strong>
                      <p>
                        {data.linked === '1'
                          ? 'Historical link retained. Current excerpt is v3; it has not replaced your link.'
                          : 'Explicitly linked current excerpt v3.'}
                      </p>
                      <button onClick={() => inspect(current.id, data.linked!)}>
                        Inspect saved linked version
                      </button>
                    </div>
                  )}
                  {!readOnly && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!data.selected) return;
                        update({ linked: data.selected, selected: '' });
                        log(
                          'Evidence',
                          `Explicitly linked excerpt v${data.selected}; still ineligible for factual support.`,
                          'evidence',
                        );
                        setStatus(
                          'Exact excerpt version linked locally. Evidence remains illustrative and ineligible for factual support.',
                        );
                      }}
                    >
                      <label>
                        Choose an excerpt version
                        <select
                          value={data.selected}
                          required
                          onChange={(e) =>
                            update({ selected: e.target.value as Version | '' })
                          }
                        >
                          <option value="">Select a version explicitly</option>
                          <option value="1">v1 · historical · source v1</option>
                          <option value="3">v3 · current · source v2</option>
                        </select>
                      </label>
                      <button className="primary">Link selected version</button>
                    </form>
                  )}
                  {next('analysis', 'Review analysis & council')}{' '}
                  {next('compare', 'Continue to comparison')}
                </section>
              )}
              {stage === 'analysis' && (
                <section>
                  <h2>Analysis & council</h2>
                  <p className="callout">
                    Simulated example only. No live specialists, provider calls
                    or independent professional judgment. Standard/Deep rounds
                    may repeat simulated conclusions; orchestration is not added
                    judgment.
                  </p>
                  <div className="comparison-grid">
                    <article>
                      <h3>Evidence Librarian</h3>
                      <p>
                        Both excerpt versions are synthetic and ineligible. The
                        saved link is{' '}
                        {data.linked ? `v${data.linked}` : 'not yet selected'}.
                      </p>
                    </article>
                    <article>
                      <h3>Quantitative Analyst</h3>
                      <p>
                        No calculation supplied. Costs and probabilities are
                        unknown. No confidence score is inferred.
                      </p>
                    </article>
                    <article>
                      <h3>Risk / Devil's Advocate</h3>
                      <p>Initial fictional concern: {current.risk}</p>
                    </article>
                    <article>
                      <h3>Advisor</h3>
                      <p>
                        Fixed proposal: {current.options[0]}. It is not a choice
                        or factual verification.
                      </p>
                    </article>
                  </div>
                  <p>
                    <strong>Dissent:</strong> A trial may delay a needed change.
                    Reconsider when the missing review is complete.
                  </p>
                  <p>
                    Business Analyst, Decision Planner and Verifier
                    participation is not executed by this static prototype. No
                    live progress, budget accounting or verification is claimed.
                  </p>
                  {next('compare', 'Compare options')}
                </section>
              )}
              {stage === 'compare' && (
                <section>
                  <h2>Compare commitments</h2>
                  <p>
                    User-entered fictional qualitative assessments. No computed
                    winner or invented probabilities.
                  </p>
                  <div className="comparison-grid">
                    {current.options.map((option, i) => (
                      <article key={option}>
                        <p className="eyebrow">Option {i ? 'B' : 'A'}</p>
                        <h3>{option}</h3>
                        <dl>
                          <div>
                            <dt>Feasibility</dt>
                            <dd>Unknown until review</dd>
                          </div>
                          <div>
                            <dt>Resources & dependencies</dt>
                            <dd>
                              {i
                                ? 'Additional commitment, owner review and supplier terms'
                                : 'Bounded trial, named owner and availability check'}
                            </dd>
                          </div>
                          <div>
                            <dt>Qualitative risk</dt>
                            <dd>
                              {i
                                ? current.risk
                                : 'A small trial may not represent future needs'}
                            </dd>
                          </div>
                          <div>
                            <dt>Mitigation & residual risk</dt>
                            <dd>
                              Review before spending; demand can remain
                              uncertain
                            </dd>
                          </div>
                          <div>
                            <dt>Mitigation cost / probability</dt>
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
                    <h3>{current.options[0]}</h3>
                    <p>
                      A reversible trial while information is missing. This is a
                      fixed example, not independent expert judgment.
                    </p>
                    <p>
                      <strong>Dissent:</strong> A trial may delay a needed
                      change. Reconsider after the missing review.
                    </p>
                  </div>
                  {next('choice', 'Review your choice')}
                </section>
              )}
              {stage === 'choice' && (
                <section>
                  <h2>You make the decision.</h2>
                  <p>
                    The simulated recommendation remains{' '}
                    <strong>{current.options[0]}</strong>. You may choose
                    differently.
                  </p>
                  {latest && (
                    <article className="saved-record">
                      <p className="eyebrow">Local choice v{latest.version}</p>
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
                        {current.options.map((option) => (
                          <label className="radio-row" key={option}>
                            <input
                              type="radio"
                              name="choice"
                              checked={data.draftOption === option}
                              onChange={() => update({ draftOption: option })}
                            />
                            {option}
                          </label>
                        ))}
                      </fieldset>
                      <label>
                        Why this choice?
                        <textarea
                          ref={reasonField}
                          value={data.reason}
                          maxLength={600}
                          onChange={(e) => update({ reason: e.target.value })}
                          rows={4}
                          aria-invalid={Boolean(data.error)}
                          aria-describedby={
                            data.error ? 'choice-error' : 'reason-help'
                          }
                        />
                      </label>
                      <p id="reason-help" className="metadata">
                        Drafts stay in this tab during navigation. Reload resets
                        all work.
                      </p>
                      {data.error && (
                        <p className="error" id="choice-error" role="alert">
                          {data.error}
                        </p>
                      )}
                      <button className="primary">
                        Record prototype choice
                      </button>
                    </form>
                  )}
                  {data.choices.length > 0 && (
                    <details>
                      <summary>
                        Local choice history ({data.choices.length})
                      </summary>
                      {data.choices.map((c) => (
                        <p key={c.version}>
                          <strong>
                            v{c.version} · {c.option}
                          </strong>{' '}
                          — {c.reason}
                        </p>
                      ))}
                    </details>
                  )}
                  {next('roadmap', 'Review roadmap risks')}
                </section>
              )}
              {stage === 'roadmap' && (
                <section>
                  <h2>Check the risks before approval.</h2>
                  {!latest ? (
                    <div className="callout">
                      <p>
                        No explicit choice has been recorded in this prototype.
                      </p>
                      {next('choice', 'Record your choice first')}
                    </div>
                  ) : (
                    <>
                      <p>
                        Chosen option: <strong>{latest.option}</strong> · local
                        choice v{latest.version}. The simulated recommendation
                        is still {current.options[0]}.
                      </p>
                      <article className="roadmap-item">
                        <div>
                          <h3>
                            Confirm missing information and collect a supplier
                            quote
                          </h3>
                          <p>
                            Proposed owner: {current.owner} · owner acceptance
                            unconfirmed
                          </p>
                          <p>
                            <strong>Acceptance:</strong> a written review and
                            quote, checked against the chosen option.
                          </p>
                          <p>
                            <strong>Deadline & budget:</strong> not agreed.
                            Detailed SMART planning is unavailable here.
                          </p>
                        </div>
                      </article>
                      <div className="risk-review">
                        <h3>What changed with this choice?</h3>
                        <p>
                          {latest.option === current.options[1]
                            ? current.risk
                            : 'The trial limits commitment, but may delay change and may not represent later needs.'}
                        </p>
                        <p>
                          <strong>Mitigation:</strong> named review before
                          spending. Cost unknown.
                        </p>
                        <p>
                          <strong>Residual risk:</strong> demand remains
                          uncertain.
                        </p>
                        <p>
                          <strong>Hold when:</strong> owner, capacity, deadline
                          or budget is unresolved.
                        </p>
                      </div>
                      {!readOnly && (
                        <button
                          className="primary"
                          onClick={() => {
                            update({ reviewed: true });
                            log(
                              'Review',
                              `Risk review noted for local choice v${latest.version}. No approval.`,
                              'roadmap',
                            );
                            setStatus(
                              'Risk review noted locally. No roadmap was approved and no action was executed.',
                            );
                          }}
                        >
                          Mark risks reviewed in prototype
                        </button>
                      )}
                      {data.reviewed && (
                        <p className="text-status">
                          Risk review noted · not approved
                        </p>
                      )}
                      <p>
                        <strong>Approval unavailable here.</strong> Separate
                        confirmation and authorized approval belong in the
                        existing application.
                      </p>
                    </>
                  )}
                  <h3>Outcomes</h3>
                  <p>
                    No observations or forecasts recorded. No outcome is
                    invented for either option.
                  </p>
                </section>
              )}
            </>
          )}
        </main>
        {current && stage && (
          <aside
            id="context-panel"
            className="journey-context context-desktop"
            aria-label="Contextual decision details"
            hidden={!contextOpen}
          >
            <DecisionContext
              current={current}
              data={records[current.id]}
              onInspect={() => {
                const linked = records[current.id].linked;
                if (linked) inspect(current.id, linked);
              }}
            />
          </aside>
        )}
      </div>
      <footer className="prototype-footer">
        Direction A · founder-selected · simulated, illustrative workspace · no
        production identity or storage
      </footer>
      <dialog ref={navigationDialog} aria-labelledby="navigation-title">
        <h2 id="navigation-title">Workspace navigation</h2>
        {navigation()}
        <button onClick={() => navigationDialog.current?.close()}>
          Close navigation
        </button>
      </dialog>
      <dialog ref={contextDialog} aria-label="Decision context">
        {current && (
          <DecisionContext
            current={current}
            data={records[current.id]}
            onInspect={() => {
              const linked = records[current.id].linked;
              if (linked) inspect(current.id, linked);
            }}
          />
        )}
        <button onClick={() => contextDialog.current?.close()}>
          Close context
        </button>
      </dialog>
      <dialog ref={evidenceDialog} aria-label="Exact evidence version">
        {inspecting &&
          inspectionCase &&
          referenceCard(inspecting.caseId, inspecting.version)}
        <button onClick={() => evidenceDialog.current?.close()}>
          Close inspection
        </button>
      </dialog>
    </div>
  );
}
