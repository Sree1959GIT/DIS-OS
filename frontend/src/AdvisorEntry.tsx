import { useRef, useState } from 'react';
import { AuthenticatedAccess } from './AuthenticatedAccess';
import { casesApi, type CaseInput, type Role } from './case-api';
import './advisor.css';
import { BrandSymbol } from './prototype/BrandSymbol';

export const officeExample = {
  question:
    'Should our fictional design studio open an overseas office or serve clients remotely?',
  outcome:
    'Learn whether we can serve a new market without overstretching our team.',
  options: 'Open a small office\nServe remotely\nDefer expansion',
  constraints:
    'No real spending or external actions\nProtect the existing team’s capacity',
  timing: 'Review a fictional three-month pilot before committing.',
  uncertainty:
    'Demand in the new market is unknown.\nStaffing and operating costs are unknown.',
  assumptions:
    'A team member could lead a short pilot.\nClients may accept remote delivery.',
};
type Draft = typeof officeExample;
const empty: Draft = {
  question: '',
  outcome: '',
  options: '',
  constraints: '',
  timing: '',
  uncertainty: '',
  assumptions: '',
};
const lines = (s: string) =>
  s
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean);
export function intake(draft: Draft, retain: boolean): CaseInput {
  return {
    title: draft.question.trim().slice(0, 100),
    question: draft.question.trim(),
    options: lines(draft.options),
    constraints: retain ? lines(draft.constraints) : [],
    access_class: 'internal',
    intent: retain
      ? {
          schema_version: 'intent-1.0',
          decision_domain: 'business',
          desired_outcome: draft.outcome.trim() || null,
          timing: draft.timing.trim() || null,
          uncertainties: lines(draft.uncertainty),
          assumptions: lines(draft.assumptions),
        }
      : null,
  };
}

function SaveIntake({
  draft,
  retain,
  role,
}: {
  draft: Draft;
  retain: boolean;
  role: Role;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<string>();
  const ticket = useRef(0);
  // The authentication boundary remounts this component on session/scope change.
  const canSave = role === 'analyst' || role === 'steward';
  return (
    <section aria-label="Save understood decision">
      <h2>Keep this decision in your workspace?</h2>
      <p>
        Saving uses the connected API and its current access rules. This does
        not run an analysis. The question and options will be saved
        {retain
          ? ', together with the context previewed above'
          : '; the optional context will not be sent'}
        . No external provider receives any data.
      </p>
      {!canSave && (
        <p>
          Read-only access. An analyst or steward is required to create a case.
        </p>
      )}
      {canSave && !saved && (
        <button
          disabled={busy}
          onClick={async () => {
            const own = ++ticket.current;
            setBusy(true);
            setError('');
            try {
              const result = await casesApi.create(role, intake(draft, retain));
              if (own === ticket.current) setSaved(result.id);
            } catch (cause) {
              if (own === ticket.current)
                setError(
                  cause instanceof Error ? cause.message : 'Save unavailable.',
                );
            } finally {
              if (own === ticket.current) setBusy(false);
            }
          }}
        >
          {busy ? 'Saving understood decision…' : 'Save this business decision'}
        </button>
      )}
      {error && (
        <p role="alert">
          {error} If the response was lost, inspect Decision cases before
          retrying; an accepted save may remain.
        </p>
      )}
      {saved && (
        <p role="status">
          Saved.{' '}
          <a href={`/?view=advisor&case=${saved}`}>Open the decision journey</a>
        </p>
      )}
    </section>
  );
}

export function AdvisorEntry() {
  const [draft, setDraft] = useState<Draft>(empty);
  const [step, setStep] = useState(0);
  const [retain, setRetain] = useState(true);
  const heading = useRef<HTMLHeadingElement>(null);
  function move(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  const fields: [keyof Draft, string, boolean][] = [
    ['outcome', 'What would a good outcome look like?', false],
    ['options', 'Which options are you considering? (one per line)', false],
    [
      'constraints',
      'What must you protect or stay within? (one per line)',
      false,
    ],
    ['timing', 'When does this need a decision or review?', false],
    ['uncertainty', 'What do you most need to learn? (one per line)', false],
    ['assumptions', 'What are you assuming for now? (one per line)', false],
  ];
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
        <a href="/?view=cases">Decision cases</a>
      </header>
      <main id="advisor-main" tabIndex={-1}>
        <p className="eyebrow">
          DECISION ADVISOR · FICTIONAL BUSINESS WORKSPACE
        </p>
        <h1 ref={heading} tabIndex={-1}>
          {step === 0
            ? 'What decision are you facing?'
            : step === 1
              ? 'Let’s understand what matters.'
              : 'Have I understood your decision?'}
        </h1>
        <p>See the options. Choose with clarity.</p>
        <p className="case-notice">
          Explore without signing in. This is a structured conversation guide,
          not a live model or a professional advisor. Use fictional information
          only. Nothing is saved or sent to an API until you choose to save.
          Unsaved exploration is lost on refresh.
        </p>
        {step < 2 ? (
          <form
            className="case-form"
            aria-label={step === 0 ? 'Describe decision' : 'Clarify decision'}
            onSubmit={(e) => {
              e.preventDefault();
              move(step + 1);
            }}
          >
            {step === 0 ? (
              <label>
                Your decision in your own words
                <textarea
                  value={draft.question}
                  required
                  maxLength={500}
                  rows={4}
                  onChange={(e) =>
                    setDraft({ ...draft, question: e.target.value })
                  }
                />
              </label>
            ) : (
              <>
                <p>
                  Short answers are enough. Leave unknowns blank; we will not
                  invent them. For options, constraints and each list: one item
                  per line, each at most 500 characters. Up to 30
                  options/constraints and 10 uncertainties/assumptions.
                </p>
                {fields.map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <textarea
                      value={draft[key]}
                      maxLength={
                        key === 'outcome' || key === 'timing' ? 500 : 10000
                      }
                      rows={2}
                      onChange={(e) =>
                        setDraft({ ...draft, [key]: e.target.value })
                      }
                    />
                  </label>
                ))}
              </>
            )}
            <div className="advisor-actions">
              {step > 0 && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => move(0)}
                >
                  Back to your question
                </button>
              )}
              <button>
                {step === 0
                  ? 'Explore my decision'
                  : 'Review my decision summary'}
              </button>
              {step === 0 && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setDraft(officeExample);
                    move(1);
                  }}
                >
                  Try the fictional office decision
                </button>
              )}
            </div>
          </form>
        ) : (
          <>
            <h2>{draft.question}</h2>
            <dl className="advisor-summary">
              {fields.map(([key, label]) => (
                <div key={key}>
                  <dt>{label.replace(/ \(one per line\)/, '')}</dt>
                  <dd>{draft[key] || 'Not provided — remains unknown.'}</dd>
                </div>
              ))}
            </dl>
            <p>
              These are your words and explicit assumptions, not verified facts.
              Business is the first supported domain. Other consequential
              decisions will need separately approved policies and appropriate
              professional review.
            </p>
            <button className="secondary" onClick={() => move(1)}>
              Correct my understanding
            </button>
            <h2>What would you like to retain?</h2>
            <p>
              Saved context helps keep later plans and comparisons tied to the
              same goal. Only the question/options are required to start a case.
              Save optional context only if you want it included in future,
              explicitly approved snapshots. No browser draft storage is used.
            </p>
            <label className="advisor-consent">
              <input
                type="checkbox"
                checked={retain}
                onChange={(e) => setRetain(e.target.checked)}
              />
              Retain my goal, constraints, timing, uncertainties and labelled
              assumptions
            </label>
            <button onClick={() => move(3)}>
              Continue to workspace access
            </button>
            {step === 3 && (
              <>
                <p>
                  If sign-in is needed,{' '}
                  <a href="/?view=cases" target="_blank" rel="noopener">
                    open workspace sign-in in a separate tab
                  </a>
                  , then return here and reload account status. Navigating this
                  tab to sign-in would discard unsaved exploration.
                </p>
                <AuthenticatedAccess>
                  {(role) => (
                    <SaveIntake
                      key={retain ? 'context' : 'minimal'}
                      draft={draft}
                      retain={retain}
                      role={role ?? 'analyst'}
                    />
                  )}
                </AuthenticatedAccess>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
