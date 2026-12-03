import { useCallback, useEffect, useRef, useState } from 'react';
import type { components } from './api.generated';
import { request, type Workspace, type Role } from './case-api';

type Record = components['schemas']['BARecord'];
type History = components['schemas']['BAHistory'];
const questions = {
  cost: 'What is the total cost and how will it be evidenced?',
  capacity: 'Who has capacity to deliver each option?',
  evidence: 'Which assumptions need evidence before choosing?',
  reversibility:
    'What would make you reconsider, and can the choice be reversed?',
};

export function BusinessAnalyst(props: { workspace: Workspace; role: Role }) {
  const [opened, setOpened] = useState(false);
  return (
    <details onToggle={(event) => setOpened(event.currentTarget.open)}>
      <summary>Optional Business Analyst (Groq)</summary>
      {opened && <BusinessAnalystSession {...props} />}
    </details>
  );
}

function BusinessAnalystSession({
  workspace,
  role,
}: {
  workspace: Workspace;
  role: Role;
}) {
  const [history, setHistory] = useState<History | null>(null);
  const [preview, setPreview] = useState<Record | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState<Record | null>(null);
  const owner = useRef(0);
  const path = `/${workspace.case.id}/business-analyst`;
  const reload = useCallback(async () => {
    const current = ++owner.current;
    setHistory(null);
    setPreview(null);
    setError('');
    try {
      const next = await request<History>(role, path);
      if (owner.current === current) setHistory(next);
    } catch (cause) {
      if (owner.current === current) {
        setHistory(null);
        setRunning(null);
        setError(String(cause));
      }
    }
  }, [role, path]);
  const invalidate = useCallback(() => {
    owner.current++;
  }, []);
  useEffect(() => {
    const current = ++owner.current;
    const controller = new AbortController();
    void request<History>(role, path, 'GET', undefined, controller.signal)
      .then((next) => {
        if (owner.current === current) setHistory(next);
      })
      .catch((cause) => {
        if (owner.current === current) setError(String(cause));
      });
    return () => {
      controller.abort();
      invalidate();
    };
  }, [path, role, invalidate]);
  async function action(work: () => Promise<void>) {
    const current = ++owner.current;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (cause) {
      if (current === owner.current) {
        setHistory(null);
        setPreview(null);
        setRunning(null);
        setError(String(cause));
      }
    } finally {
      if (current === owner.current) setBusy(false);
    }
  }
  return (
    <section
      className="section business-analyst"
      aria-label="Opt-in Business Analyst"
    >
      <h2>Business Analyst — optional Groq review</h2>
      <p>
        Default council remains simulated. This separate opt-in sends only
        fictional case wording, options, constraints and explicit assumptions to
        Groq. No evidence, tools or decision execution.
      </p>
      <p>
        Model: openai/gpt-oss-20b. One attempt, 1,000 ms, 4,096 units, no
        retries. Eight shared authorized slots maximum. A failure stops further
        live use pending review.
      </p>
      <p role="status">
        {history?.setup_message ??
          'Checking current access and provider setup…'}
      </p>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={busy} onClick={() => void reload()}>
        Refresh Business Analyst history
      </button>
      {workspace.can_edit && (
        <button
          type="button"
          disabled={busy || !history}
          onClick={() =>
            void action(async () => {
              const current = owner.current;
              const record = await request<Record>(role, path, 'POST', {
                expected_case_version: workspace.case.version,
              });
              if (current === owner.current) setPreview(record);
            })
          }
        >
          Preview exact Business Analyst inputs
        </button>
      )}
      {preview && (
        <div>
          <h3>Review before approving</h3>
          <p>
            Case version {preview.inputs.case.version}; snapshot{' '}
            {preview.digest}. Approval expires if inputs change.
          </p>
          <h4>{preview.inputs.case.question}</h4>
          <ul>
            {preview.inputs.case.options.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
          <h4>Constraints sent as unverified context</h4>
          <ul>
            {preview.inputs.case.constraints.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
          <h4>Explicit assumptions sent</h4>
          <ul>
            {preview.inputs.assumptions.map((a) => (
              <li key={a.id}>
                {a.text} — {a.id} v{a.version}
              </li>
            ))}
          </ul>
          <form
            aria-label="Approve Groq request"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void action(async () => {
                const current = owner.current;
                setRunning({ ...preview, version: 2, status: 'pending' });
                const record = await request<Record>(
                  role,
                  `${path}/${preview.id}/approve`,
                  'POST',
                  {
                    expected_version: preview.version,
                    digest: preview.digest,
                    fictional_data: true,
                    consent_to_groq: true,
                    reason: String(form.get('reason')),
                  },
                );
                if (current === owner.current) {
                  setRunning(null);
                  setPreview(null);
                  setHistory((previous) =>
                    previous
                      ? {
                          ...previous,
                          records: [
                            ...previous.records.filter(
                              (r) => r.id !== record.id,
                            ),
                            record,
                          ],
                        }
                      : null,
                  );
                }
              });
            }}
          >
            <label>
              <input type="checkbox" required />I confirm this case and its
              assumptions contain fictional data only.
            </label>
            <label>
              <input type="checkbox" required />I approve sending precisely this
              preview to Groq for one bounded attempt.
            </label>
            <label>
              Approval reason
              <input name="reason" required maxLength={500} />
            </label>
            <button disabled={busy || !history?.available}>
              Approve and request Groq comparison
            </button>
          </form>
        </div>
      )}
      {running && (
        <div>
          <p role="status">
            Pending live request. No result is verified or released yet.
          </p>
          <button
            type="button"
            onClick={() =>
              void action(async () => {
                const current = owner.current;
                await request<Record>(
                  role,
                  `${path}/${running.id}/cancel`,
                  'POST',
                  {
                    expected_version: running.version,
                    reason: 'User cancelled the Groq attempt',
                  },
                );
                if (current === owner.current) {
                  setRunning(null);
                  setPreview(null);
                }
              })
            }
          >
            Cancel Business Analyst request
          </button>
        </div>
      )}
      {history && (
        <div aria-label="Saved Business Analyst results">
          {!history.records.length && (
            <p>No saved reviews yet. Preview inputs to begin.</p>
          )}
          {history.records.map((record) => (
            <details key={record.id}>
              <summary>
                {record.provider === 'offline_mock'
                  ? 'OFFLINE MOCK — '
                  : 'Groq — '}
                {record.status}; case v{record.inputs.case.version}; record v
                {record.version}
              </summary>
              <p>{record.reason}</p>
              <p>
                Reference verification: {record.verification}. This checks
                identity and allowed content, not factual truth. Your choice is
                separate.
              </p>
              <p>
                Exact case {record.case_id} v{record.inputs.case.version};
                snapshot created {record.created_at}; approved{' '}
                {record.approved_at ?? 'not approved'}; finished{' '}
                {record.finished_at ?? 'not completed'}; snapshot{' '}
                {record.digest}
              </p>
              <h3>Historical question: {record.inputs.case.question}</h3>
              <p>
                Explicit assumptions:{' '}
                {record.inputs.assumptions
                  .map((a) => `${a.text} (${a.id} v${a.version})`)
                  .join('; ') || 'None supplied; feasibility remains unknown.'}
              </p>
              {record.output?.options.map((option) => (
                <article key={option.option}>
                  <h4>{record.inputs.case.options[option.option]}</h4>
                  <p>
                    Model-assigned considerations, based only on unverified user
                    context:
                  </p>
                  <p>
                    Potential advantages to investigate:{' '}
                    {option.benefits
                      .map((i) => record.inputs.case.constraints[i])
                      .join('; ') || 'Unknown — obtain more information.'}
                  </p>
                  <p>
                    Trade-offs and risks to investigate:{' '}
                    {option.risks
                      .map((i) => record.inputs.case.constraints[i])
                      .join('; ') ||
                      'Unknown — absence here does not mean no risk.'}
                  </p>
                  <p>
                    Conditional on explicit assumptions:{' '}
                    {option.assumptions
                      .map((i) => record.inputs.assumptions[i].text)
                      .join('; ') ||
                      'No linked assumption selected; feasibility remains uncertain.'}
                  </p>
                </article>
              ))}
              {record.output && (
                <>
                  <h4>Missing inputs and questions</h4>
                  <ul>
                    {record.output.questions.map((q, i) => (
                      <li key={i}>{questions[q]}</li>
                    ))}
                  </ul>
                </>
              )}
              <p>
                Attempted dispatch:{' '}
                {record.diagnostics.dispatch_attempted === null
                  ? 'unknown'
                  : String(record.diagnostics.dispatch_attempted)}
                ; HTTP: {record.diagnostics.http_status ?? 'unavailable'};
                failure: {record.diagnostics.failure ?? 'none recorded'}.
                Cancellation does not prove remote compute stopped.
              </p>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
