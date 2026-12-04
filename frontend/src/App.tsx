import { useEffect, useState } from 'react';
import { CaseWorkspace } from './CaseWorkspace';
import { StorageNotice } from './StorageNotice';
import {
  loadWorkspace,
  type ContextRecord,
  type Domain,
  type Workspace,
} from './api';

const domains: Record<
  Domain,
  { title: string; description: string; number: string }
> = {
  case_context: {
    title: 'Case context',
    description: 'The question, goals and constraints.',
    number: '01',
  },
  canonical_evidence: {
    title: 'Reviewed evidence',
    description: 'Sources, ownership and review dates.',
    number: '02',
  },
  quantitative_lineage: {
    title: 'Calculations',
    description: 'Inputs, methods and reproducible results.',
    number: '03',
  },
  domain_policy: {
    title: 'Business policies',
    description: 'The rules that guide a decision.',
    number: '04',
  },
  risk_dissent: {
    title: 'Risks & other views',
    description: 'Concerns and alternative perspectives.',
    number: '05',
  },
  decision_outcome_history: {
    title: 'Decisions & outcomes',
    description: 'Choices made and lessons learned.',
    number: '06',
  },
};

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; workspace: Workspace; records: ContextRecord[] };

function date(value: string) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(value));
}

function RecordCard({ record }: { record: ContextRecord }) {
  const status = {
    draft: 'Awaiting review',
    extracted: 'Extracted',
    validated: 'Validated',
    canonical: 'Approved sample',
    expired: 'Expired',
    retired: 'Retired',
  }[record.lifecycle];
  return (
    <details className="record">
      <summary>
        <span className="record-name">
          {record.title}
          <small>{domains[record.domain].title}</small>
        </span>
        <span className={`badge badge-${record.lifecycle}`}>{status}</span>
        <span className="expand" aria-hidden="true">
          +
        </span>
      </summary>
      <dl className="metadata">
        <div>
          <dt>Source</dt>
          <dd>{record.source.title}</dd>
        </div>
        <div>
          <dt>Review by (UTC)</dt>
          <dd>{date(record.freshness.review_at)}</dd>
        </div>
        <div>
          <dt>Expires (UTC)</dt>
          <dd>{date(record.freshness.expires_at)}</dd>
        </div>
        <div>
          <dt>Version</dt>
          <dd>{record.version}</dd>
        </div>
        <div>
          <dt>Owner</dt>
          <dd>{record.owner_name}</dd>
        </div>
        <div>
          <dt>Source reference</dt>
          <dd>{record.source.reference}</dd>
        </div>
      </dl>
      <p className="record-note">
        Illustrative data only. This sample does not support a real business
        claim.
      </p>
    </details>
  );
}

export function App({
  authenticatedRole,
}: { authenticatedRole?: import('./api').Role } = {}) {
  const caseView =
    new URLSearchParams(window.location.search).get('view') === 'cases';
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (caseView) return;
    const controller = new AbortController();
    loadWorkspace(controller.signal).then(
      ({ workspace, registry }) => {
        if (!controller.signal.aborted)
          setState({ status: 'ready', workspace, records: registry.records });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Unable to open the workspace.',
          });
      },
    );
    return () => controller.abort();
  }, [attempt, caseView]);

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to workspace
      </a>
      <aside className="sidebar" aria-label="Workspace navigation">
        <a className="brand" href="#main">
          <span className="brand-mark" aria-hidden="true">
            D
          </span>{' '}
          DIS-OS
        </a>
        <p className="sidebar-label">BUSINESS WORKSPACE</p>
        <nav aria-label="Main">
          <a href="/?view=conversation">Start with your decision</a>
          <a
            href="/"
            className={!caseView ? 'nav-active' : undefined}
            aria-current={!caseView ? 'page' : undefined}
          >
            <span aria-hidden="true">▦</span> Overview
          </a>
          <a
            href="/?view=cases"
            className={caseView ? 'nav-active' : undefined}
            aria-current={caseView ? 'page' : undefined}
          >
            Decision cases
          </a>
          <a href="#memory">
            <span aria-hidden="true">◫</span> Decision memory
          </a>
          <a href="#principles">
            <span aria-hidden="true">◇</span> Our principles
          </a>
        </nav>
        <div className="sidebar-footer">
          <span className="avatar" aria-hidden="true">
            DB
          </span>
          <div>
            {authenticatedRole ? 'Fictional account' : 'Demo business'}
            <small>
              {authenticatedRole
                ? `Local · ${authenticatedRole}`
                : caseView
                  ? 'Local · Demo sessions'
                  : 'Local · View access'}
            </small>
          </div>
        </div>
      </aside>
      <div className="content">
        <header className="topbar">
          <span>
            Workspace /{' '}
            <strong>{caseView ? 'Decision cases' : 'Overview'}</strong>
          </span>
          <span className="local-label">
            <span aria-hidden="true">●</span>{' '}
            {authenticatedRole ? 'Fictional authenticated' : 'Local demo'}
          </span>
        </header>
        <main id="main" tabIndex={-1}>
          <StorageNotice authenticated={!!authenticatedRole} />
          {caseView ? (
            <CaseWorkspace authenticatedRole={authenticatedRole} />
          ) : (
            <>
              <div className="intro">
                <p className="eyebrow">A FOUNDATION FOR BETTER DECISIONS</p>
                <h1>Clarity starts with context.</h1>
                <p className="lede">
                  Keep the evidence, assumptions and history behind a business
                  decision in one governed workspace.
                </p>
              </div>
              <div className="demo-notice">
                <span aria-hidden="true">↳</span>
                <p>
                  <strong>A safe place to explore.</strong> All records are
                  synthetic. Storage behavior is shown above.
                </p>
                <span className="outline-badge">SPRINT 0</span>
              </div>
              {state.status === 'loading' && (
                <p role="status" className="status-panel">
                  Opening your demo workspace…
                </p>
              )}
              {state.status === 'error' && (
                <div role="alert" className="status-panel">
                  <h2>Workspace unavailable</h2>
                  <p>{state.message}</p>
                  <button
                    onClick={() => {
                      setState({ status: 'loading' });
                      setAttempt(attempt + 1);
                    }}
                  >
                    Try again
                  </button>
                </div>
              )}
              {state.status === 'ready' && (
                <>
                  <section className="metrics" aria-label="Workspace summary">
                    <div>
                      <span>VISIBLE RECORDS</span>
                      <strong>
                        {state.records.length.toString().padStart(2, '0')}
                      </strong>
                      <p>Available to your demo role</p>
                    </div>
                    <div>
                      <span>CONTEXT AREAS</span>
                      <strong>06</strong>
                      <p>One governed memory</p>
                    </div>
                    <div>
                      <span>WORKSPACE ACCESS</span>
                      <strong className="word-metric">View only</strong>
                      <p>{state.workspace.name}</p>
                    </div>
                  </section>
                  <section id="memory" className="section">
                    <div className="section-heading">
                      <div>
                        <p className="eyebrow">DECISION MEMORY</p>
                        <h2>A place for every part of the picture.</h2>
                      </div>
                      <span className="section-note">
                        Business domain · v1.0
                      </span>
                    </div>
                    <div className="domain-grid">
                      {Object.entries(domains).map(([key, domain]) => (
                        <article className="domain-card" key={key}>
                          <span className="domain-number">{domain.number}</span>
                          <h3>{domain.title}</h3>
                          <p>{domain.description}</p>
                          <span className="domain-count">
                            {
                              state.records.filter(
                                (record) => record.domain === key,
                              ).length
                            }{' '}
                            visible sample
                            {state.records.filter(
                              (record) => record.domain === key,
                            ).length === 1
                              ? ''
                              : 's'}
                          </span>
                        </article>
                      ))}
                    </div>
                  </section>
                  <section
                    className="section"
                    aria-labelledby="records-heading"
                  >
                    <div className="section-heading">
                      <div>
                        <p className="eyebrow">EXPLORE THE FOUNDATION</p>
                        <h2 id="records-heading">Your sample records</h2>
                      </div>
                      <span className="section-note">
                        Select a record for its source and dates
                      </span>
                    </div>
                    <div className="records">
                      {state.records.length ? (
                        state.records.map((record) => (
                          <RecordCard record={record} key={record.id} />
                        ))
                      ) : (
                        <p className="empty">
                          No records are available to this role.
                        </p>
                      )}
                    </div>
                  </section>
                </>
              )}
              <section id="principles" className="principles">
                <div>
                  <p className="eyebrow">BUILT ON TRUST</p>
                  <h2>Evidence before confidence.</h2>
                </div>
                <p>
                  Only approved, current sources that you are allowed to access
                  can support a factual claim. Assumptions stay visible.
                  Decisions keep their history.
                </p>
              </section>
              <footer className="page-footer">
                <span>DIS-OS · Business foundation</span>
                <span>Local demo · No external services connected</span>
              </footer>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
