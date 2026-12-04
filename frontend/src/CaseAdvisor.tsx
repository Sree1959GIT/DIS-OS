import { useEffect, useRef, useState } from 'react';
import { casesApi, type Role, type Workspace } from './case-api';
import { CaseEvidence } from './CaseWorkspace';
import { CouncilWorkspace } from './CouncilWorkspace';
import { DecisionWorkspace } from './DecisionWorkspace';
import { ReviewWorkspace } from './ReviewWorkspace';
import { QuantitativeWorkspace } from './QuantitativeWorkspace';
import { StorageNotice } from './StorageNotice';
import './advisor.css';
import { BrandSymbol } from './prototype/BrandSymbol';

const stages = [
  'Understand',
  'Evidence & assumptions',
  'Analysis & perspectives',
  'Compare & choose',
  'Roadmap & review',
] as const;
function stageFromUrl() {
  const value = Number(new URLSearchParams(location.search).get('stage') ?? 0);
  return Number.isInteger(value) && value >= 0 && value < stages.length
    ? value
    : 0;
}

function Discussion({ workspace }: { workspace: Workspace }) {
  const c = workspace.case;
  return (
    <section
      aria-label="Option discussion guide"
      className="advisor-discussion"
    >
      <h2>Think through each option</h2>
      <p>
        This deterministic discussion guide asks questions about your own
        context. It is not a generated assessment, a council conclusion or a
        recommendation. Record your judgments in the comparison below.
      </p>
      {!c.options.length && (
        <p>
          No options yet. Add alternatives before comparing; none will be
          invented.
        </p>
      )}
      {c.options.map((option, i) => (
        <article key={i}>
          <h3>{option}</h3>
          <p>
            <strong>Trade-off to examine:</strong> How would this option serve{' '}
            {c.intent?.desired_outcome
              ? `your stated goal: “${c.intent.desired_outcome}”`
              : 'the outcome you want (not yet supplied)'}
            ?
          </p>
          <p>
            <strong>User context:</strong>{' '}
            {c.constraints.join(' · ') || 'No constraints supplied.'}
          </p>
          <p>
            <strong>Assumptions to test:</strong>{' '}
            {c.intent?.assumptions.join(' · ') || 'None supplied in intake.'}
          </p>
          <p>
            <strong>Evidence:</strong> Inspect exact versions in Evidence &
            assumptions. User context and synthetic records cannot establish
            authoritative facts.
          </p>
          <p>
            <strong>Calculations:</strong> No value is inferred here. Select
            exact saved numerical inputs/results in the analysis plan if
            applicable.
          </p>
          <p>
            <strong>Uncertainty:</strong>{' '}
            {c.intent?.uncertainties.join(' · ') ||
              'Costs, feasibility and outcomes have not been established.'}
          </p>
          <p>
            <strong>Challenge / dissent question:</strong> What would make this
            option fail, and what would change your preference?
          </p>
          <p>
            <strong>Next question:</strong> Which evidence would resolve the
            most important unknown before a commitment?
          </p>
        </article>
      ))}
    </section>
  );
}

function Journey({
  workspace,
  role,
  refresh,
}: {
  workspace: Workspace;
  role: Role;
  refresh: () => Promise<void>;
}) {
  const [stage, setStage] = useState(stageFromUrl);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const changed = () => setStage(stageFromUrl());
    window.addEventListener('popstate', changed);
    return () => window.removeEventListener('popstate', changed);
  }, []);
  function move(next: number) {
    const url = new URL(location.href);
    url.searchParams.set('stage', String(next));
    window.history.pushState(null, '', url);
    setStage(next);
    title.current?.focus();
  }
  const c = workspace.case;
  return (
    <>
      <p className="eyebrow">
        YOUR BUSINESS DECISION · CASE VERSION {c.version}
      </p>
      <h1 ref={title} tabIndex={-1}>
        {c.question}
      </h1>
      <p className="case-notice">
        Simulated perspectives only. No live models, research or external
        actions. Shared templates may repeat conclusions; agreement is not
        independent expertise or factual truth. Your choice remains separate.
      </p>
      {!workspace.can_edit && (
        <p>
          Read-only access: inspect permitted records and history; preparation,
          execution and choice controls require an analyst or steward.
        </p>
      )}
      <nav className="advisor-stages" aria-label="Decision journey">
        {stages.map((label, index) => (
          <a
            key={label}
            href={`/?view=advisor&case=${c.id}&stage=${index}`}
            aria-current={stage === index ? 'step' : undefined}
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                e.preventDefault();
                move(index);
              }
            }}
          >
            {index + 1}. {label}
          </a>
        ))}
      </nav>
      <p role="status">
        Current step: {stages[stage]}. Save a form before refreshing or leaving
        this case. Switching steps in this page retains mounted drafts.
      </p>
      <section hidden={stage !== 0} aria-label="Understood decision">
        <h2>What matters to you</h2>
        <dl className="advisor-summary">
          <div>
            <dt>Desired outcome · user context</dt>
            <dd>
              {c.intent?.desired_outcome ??
                'Unknown — add your desired outcome.'}
            </dd>
          </div>
          <div>
            <dt>Timing · user context</dt>
            <dd>{c.intent?.timing ?? 'Unknown — no deadline inferred.'}</dd>
          </div>
          <div>
            <dt>Options</dt>
            <dd>{c.options.join(' · ') || 'Unknown — add alternatives.'}</dd>
          </div>
          <div>
            <dt>Constraints · user context</dt>
            <dd>{c.constraints.join(' · ') || 'None supplied.'}</dd>
          </div>
          <div>
            <dt>Explicit intake assumptions · not evidence</dt>
            <dd>{c.intent?.assumptions.join(' · ') || 'None supplied.'}</dd>
          </div>
          <div>
            <dt>Uncertainties</dt>
            <dd>{c.intent?.uncertainties.join(' · ') || 'Not assessed.'}</dd>
          </div>
        </dl>
        <p>
          Intake is captured as user context in exact case snapshots. To
          explicitly cite an assumption, save it as a labelled statement in
          Evidence & assumptions, then select it in the council plan.
        </p>
        <a href={`/?view=cases&case=${c.id}`}>
          Correct saved context, inspect audit or use the full case workspace
        </a>
        <h2>A useful next step</h2>
        <p>
          Start with the largest unknown. Add a manually supplied source, label
          assumptions, then review the proposed team. Proposed work requires
          your separate approval; none runs just because this page opens.
        </p>
        <button onClick={() => move(1)}>Review evidence and assumptions</button>
      </section>
      <div hidden={stage !== 1}>
        <CaseEvidence current={workspace} role={role} refresh={refresh} />
      </div>
      <section hidden={stage !== 2} aria-label="Analysis plan and perspectives">
        <h2>Choose the work before it starts</h2>
        <p>
          These perspectives are suggested because this is a business decision
          with unassessed evidence and outcomes. Correct routing
          characteristics, select exact context, edit roles and inspect the
          actual schedule before approving. Cost and provider time estimates are
          unknown. Work allowances are simulated, not measured bills.
        </p>
        <ul>
          <li>
            Evidence Librarian: question provenance, freshness and gaps;
            permitted evidence and case context.
          </li>
          <li>
            Business Analyst: compare your goals and constraints; Case Context
            only, without direct evidence or calculation tools.
          </li>
          <li>
            Quantitative Analyst: inspect conditional calculations with valid
            inputs; numerical inputs/assumptions/outputs and permitted lineage
            references, not unrestricted source content.
          </li>
          <li>
            Risk / Devil’s Advocate: challenge a preferred path before peers’
            initial conclusions; scoped case, evidence and risk context. This is
            not statistical independence.
          </li>
          <li>
            Decision Planner: identify practical questions and next steps;
            scoped Case Context and Risk and Dissent, with the case read tool.
          </li>
          <li>
            Verifier and concise Advisor: check exact permitted references and
            assemble released items; verification does not establish semantic
            truth.
          </li>
        </ul>
        <p>
          Optional SME, adversarial and neutral supplied-source
          external-condition perspectives depend on your explicit
          characteristics. No specialist is a qualified human professional; no
          legal or other domain pack is enabled. The server registry and saved
          schedule below are the authoritative permissions and work plan.
        </p>
        <CouncilWorkspace workspace={workspace} role={role} />
        <h2>Use numbers only when the inputs justify them</h2>
        <p>
          Weighted comparison needs criteria, weights and scores. Decision trees
          / expected value need complete probabilities and payoffs. Monte Carlo
          needs named distributions, parameters, seed and units. Bayesian
          updates need a model and prior. Missing costs or demand stay unknown;
          simulation percentiles are not measured confidence. Run a changed
          scenario explicitly to examine sensitivity; each result retains its
          own lineage.
        </p>
        <QuantitativeWorkspace workspace={workspace} role={role} />
      </section>
      <div hidden={stage !== 3}>
        <Discussion workspace={workspace} />
        <p>
          Freeze an every-option assessment from a completed execution-verified
          snapshot. Record dissent and unknowns. Then make a separate explicit
          selection with your reason; it may differ from the recommendation.
        </p>
        <DecisionWorkspace workspace={workspace} role={role} />
      </div>
      <section hidden={stage !== 4} aria-label="Act and revisit">
        <h2>Turn your choice into a reviewable plan</h2>
        <p>
          An explicit saved selection is required. Name milestone owners,
          acceptance criteria, dependencies, feasible resources, warning
          indicators and review dates. Confirm exact risks, then separately
          approve the roadmap. Approval does not execute work or assign anyone
          externally. This milestone uses fictional check-ins only.
        </p>
        <ReviewWorkspace workspace={workspace} role={role} />
      </section>
    </>
  );
}

function Session({ id, role }: { id: string; role: Role }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const request = useRef({ value: 0 });
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const counter = request.current;
    const own = ++counter.value;
    casesApi.open(role, id, controller.signal).then(
      (value) => {
        if (active && own === counter.value) {
          setWorkspace(value);
          setLoading(false);
        }
      },
      (cause: unknown) => {
        if (active && own === counter.value) {
          setWorkspace(null);
          setError(
            cause instanceof Error ? cause.message : 'Case unavailable.',
          );
          setLoading(false);
        }
      },
    );
    return () => {
      active = false;
      ++counter.value;
      controller.abort();
    };
  }, [id, role]);
  async function refresh() {
    const own = ++request.current.value;
    setLoading(true);
    setWorkspace(null);
    setError('');
    try {
      const value = await casesApi.open(role, id);
      if (own === request.current.value) setWorkspace(value);
    } catch (cause) {
      if (own === request.current.value)
        setError(cause instanceof Error ? cause.message : 'Case unavailable.');
    } finally {
      if (own === request.current.value) setLoading(false);
    }
  }
  return (
    <>
      <button className="secondary" onClick={() => void refresh()}>
        Reload advisor case
      </button>
      {loading && <p role="status">Checking current case access…</p>}
      {error && (
        <p role="alert">
          {error} Case content and drafts are withheld; retry after access is
          restored.
        </p>
      )}
      {!loading && workspace && (
        <Journey workspace={workspace} role={role} refresh={refresh} />
      )}
    </>
  );
}

export function CaseAdvisor({
  authenticatedRole,
}: {
  authenticatedRole?: Role;
}) {
  const [demoRole, setDemoRole] = useState<Role>('analyst');
  const role = authenticatedRole ?? demoRole;
  const id = new URLSearchParams(location.search).get('case') ?? '';
  return (
    <div className="advisor-entry">
      <a className="skip-link" href="#advisor-main">
        Skip to decision advisor
      </a>
      <header className="advisor-header">
        <a
          className="advisor-brand"
          href="/?view=advisor"
          aria-label="DIS-OS advisor Home"
        >
          <BrandSymbol theme="light" /> DIS-OS
        </a>
        <a href="/?view=cases">Return to Decision cases</a>
      </header>
      <main id="advisor-main" tabIndex={-1}>
        <StorageNotice authenticated={!!authenticatedRole} />
        {!authenticatedRole && (
          <label>
            Local demo session
            <select
              value={demoRole}
              onChange={(e) => setDemoRole(e.target.value as Role)}
            >
              <option value="analyst">Analyst · prepare</option>
              <option value="steward">Steward · review</option>
              <option value="viewer">Viewer · read</option>
              <option value="auditor">Auditor · inspect</option>
            </select>
          </label>
        )}
        <p>
          Fictional data only.{' '}
          {authenticatedRole
            ? 'Offline fictional authenticated access.'
            : 'Public demo identities are not production authentication.'}
        </p>
        <Session key={`${id}:${role}`} id={id} role={role} />
      </main>
    </div>
  );
}
