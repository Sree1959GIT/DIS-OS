import { useRef, useState } from 'react';
import {
  ReviewControls,
  Schedule,
  defaultReview,
  type Review,
} from './ReviewControls';
import type { Role, Workspace } from './case-api';
import {
  councilApi,
  type Plan,
  type Member,
  type Output,
  type Round,
  type Approval,
} from './council-api';
import { EvidencePicker, readEvidenceSelection } from './EvidenceLinks';
import { useCouncilHistory, releasable } from './useCouncilHistory';

const notes: Record<string, string> = {
  evidence_gap:
    'Selected material is context only. Check provenance and factual eligibility.',
  calculation_gap:
    'Calculations are conditional illustrations, not measured real-world confidence.',
  model_limits: 'The supplied model and inputs may not apply to this decision.',
  shared_inputs:
    'Roles share a simulator and inputs. Initial dissent is not statistical independence.',
  review_provenance:
    'Review source, owner, dates, permissions and exact version.',
  test_assumptions: 'Test assumptions and look for contradicting evidence.',
  compare_options:
    'Compare options against the stated constraints before choosing a next step.',
  team_incomplete:
    'The partial team view is incomplete and needs human review.',
};
function Analysis({ output }: { output: Output }) {
  return (
    <div className="council-analysis">
      <h4>Supported claims & cited evidence</h4>
      {output.claims?.length ? (
        output.claims.map((c) => (
          <p key={c.id}>
            {c.statement}{' '}
            <small>
              {c.citations
                ?.map((r) => `${r.record_id} v${r.version}`)
                .join(' · ')}
            </small>
          </p>
        ))
      ) : (
        <p>
          No supported factual claims. Synthetic material cannot establish
          facts.
        </p>
      )}
      <h4>Explicit assumptions</h4>
      {output.assumptions?.map((a) => (
        <p key={a.id}>
          {a.text}{' '}
          {a.user_claim && (
            <small>
              Saved assumption {a.user_claim.record_id} v{a.user_claim.version}
            </small>
          )}
        </p>
      ))}
      <h4>Calculation references</h4>
      {output.calculations?.length ? (
        output.calculations.map((c) => (
          <p key={c.id}>
            {c.metric}: {c.value} {c.unit}{' '}
            <small>
              Calculation {c.calculation?.record_id} v{c.calculation?.version} ·
              illustrative
            </small>
          </p>
        ))
      ) : (
        <p>No selected calculation metrics.</p>
      )}
      {(['uncertainties', 'counterarguments', 'next_actions'] as const).map(
        (field) => (
          <div key={field}>
            <h4>
              {
                {
                  uncertainties: 'Uncertainties',
                  counterarguments: 'Counterarguments',
                  next_actions: 'Proposed next actions',
                }[field]
              }
            </h4>
            {output[field]?.map((n) => (
              <p key={n.id}>{notes[n.template]}</p>
            ))}
          </div>
        ),
      )}
    </div>
  );
}
function RoundHistory({
  round,
  released,
}: {
  round: Round;
  released: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        Round {round.round_number} · original verification{' '}
        {round.verification.passed ? 'passed' : 'failed'}
      </summary>
      {open && (
        <>
          <p>
            Recorded {round.verification.checked_at}. Original verification is
            separate from current eligibility.
          </p>
          {released ? (
            <>
              {round.outputs.map((o) => (
                <Analysis key={o.specialist} output={o} />
              ))}
              {round.advisor && <Analysis output={round.advisor} />}
            </>
          ) : (
            <p>Current policy withholds round content.</p>
          )}
        </>
      )}
    </details>
  );
}
function Snapshot({ plan }: { plan: Plan }) {
  return (
    <details>
      <summary>
        Exact captured inputs · case v{plan.snapshot.case.version}
      </summary>
      <p>{plan.snapshot.case.question}</p>
      <p>
        Options: {plan.snapshot.case.options.join(' · ') || 'Missing options'}
      </p>
      <p>
        Constraints:{' '}
        {plan.snapshot.case.constraints.join(' · ') || 'Missing constraints'}
      </p>
      {plan.snapshot.case.intent && (
        <div>
          <p>
            Captured user goal:{' '}
            {plan.snapshot.case.intent.desired_outcome ?? 'Unknown'}.
          </p>
          <p>
            Captured timing: {plan.snapshot.case.intent.timing ?? 'Unknown'}.
          </p>
          <p>
            Intake assumptions (user context, not evidence):{' '}
            {plan.snapshot.case.intent.assumptions?.join(' · ') ||
              'None supplied'}
            .
          </p>
          <p>
            Uncertainties:{' '}
            {plan.snapshot.case.intent.uncertainties?.join(' · ') ||
              'Not assessed'}
            .
          </p>
        </div>
      )}
      <p>
        Captured {plan.snapshot.captured_at}. Later edits do not alter these
        inputs.
      </p>
      {plan.producing_configuration && (
        <p>
          Producing demo configuration{' '}
          {plan.producing_configuration.configuration.record_id} v
          {plan.producing_configuration.configuration.version}; activation{' '}
          {plan.producing_configuration.activation.record_id}; prompt{' '}
          {plan.producing_configuration.prompt_version}; registry{' '}
          {plan.producing_configuration.registry_version}; model reference{' '}
          {plan.producing_configuration.model_reference}. Explicit routing may
          override its default depth.
        </p>
      )}
      {plan.snapshot.evidence.map((e) => (
        <details key={`${e.excerpt.record.id}:${e.excerpt.record.version}`}>
          <summary>
            Historical snapshot: {e.excerpt.record.title} v
            {e.excerpt.record.version}
          </summary>
          <p>{e.excerpt.record.excerpt}</p>
          <p>
            Captured source: {e.captured_source.record.title} v
            {e.captured_source.record.version} ·{' '}
            {e.captured_source.record.source?.reference}
          </p>
          <p>
            Owner: {e.excerpt.record.owner_name} · authority:{' '}
            {e.excerpt.record.authority} · {e.excerpt.record.lifecycle}
          </p>
        </details>
      ))}
      {plan.snapshot.calculations.map((c) => (
        <details key={c.id}>
          <summary>
            Calculation {c.id} v{c.version} · input v{c.input_reference.version}
          </summary>
          <p>{c.input_snapshot.data.assumption_statement}</p>
          <pre>
            {JSON.stringify(c.input_snapshot.data.specification, null, 2)}
          </pre>
        </details>
      ))}
      {plan.snapshot.user_assumptions.map((a) => (
        <p key={a.id}>
          Explicit assumption v{a.version}: {a.text}
        </p>
      ))}
    </details>
  );
}
function Panel({ workspace, role }: { workspace: Workspace; role: Role }) {
  const id = workspace.case.id;
  const canWrite = role === 'analyst' || role === 'steward';
  const {
    registry,
    plans,
    setPlans,
    history,
    setHistory,
    calculations,
    run,
    setRun,
    active,
    loading,
    busy,
    checking,
    error,
    refresh,
    perform,
  } = useCouncilHistory(role, id);
  const [planChoice, setPlanChoice] = useState<{
    id: string;
    version: number;
  } | null>(null);
  const plan =
    plans.find(
      (p) => p.id === planChoice?.id && p.version === planChoice.version,
    ) ?? null;
  const [proposalReview, setProposalReview] = useState<Review>(defaultReview);
  const [teamReview, setTeamReview] = useState<Review | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [dirty, setDirty] = useState(false);
  const [approved, setApproved] = useState(false);
  const approval = useRef<Approval | null>(null);
  const consumed =
    !!plan &&
    (history.some(
      (v) => v.run.team.id === plan.id && v.run.team.version === plan.version,
    ) ||
      (run?.run.team.id === plan.id && run.run.team.version === plan.version));
  function choose(value: Plan) {
    setPlanChoice({ id: value.id, version: value.version });
    setMembers(value.members);
    setTeamReview(value.adaptive ?? null);
    setDirty(false);
    setApproved(false);
    approval.current = null;
  }
  function edit(member: Member) {
    setMembers((old) =>
      old.map((m) => (m.specialist === member.specialist ? member : m)),
    );
    setDirty(true);
    setApproved(false);
    approval.current = null;
  }
  if (loading)
    return (
      <section className="section" aria-label="Specialist council">
        <h2>Specialist council</h2>
        <p role="status">Loading council…</p>
      </section>
    );
  return (
    <section className="section council" aria-label="Specialist council">
      <h2>Specialist council</h2>
      <p>
        Deterministic simulated specialists · no live model. Fictional data
        only. Runs and audit follow the storage mode shown above.
      </p>
      <p className="hint">
        Approve exact inputs and roles before work starts. Risk forms initial
        dissent before peers; shared inputs and simulator do not establish
        independence or authority. Standard and Deep demonstrate bounded
        orchestration and may repeat simulated conclusions; extra rounds do not
        add independent judgment.
      </p>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={busy} onClick={refresh}>
        Retry / refresh council history
      </button>
      {canWrite && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            void perform(async (signal) => {
              const p = await councilApi.propose(
                role,
                id,
                {
                  expected_case_version: workspace.case.version,
                  adaptive: proposalReview,
                  evidence: readEvidenceSelection(data, workspace.memory),
                  calculations: data
                    .getAll('council-calculations')
                    .map((v) => ({ record_id: String(v), version: 1 })),
                  previous_run_id: run?.run.id ?? null,
                  reason: String(data.get('reason')),
                },
                signal,
              );
              if (!signal.aborted) {
                choose(p);
                setPlans((old) => [...old, p]);
                setRun(null);
              }
            });
          }}
        >
          <h3>
            {run ? 'Propose an amended run' : 'Propose a specialist team'}
          </h3>
          <ReviewControls
            value={proposalReview}
            onChange={setProposalReview}
            proposal
          />
          <p className="hint">
            These explicit routing settings override the active demo
            configuration's default depth. The returned team records its
            producing configuration and actual schedule for separate approval.
          </p>
          <EvidencePicker memory={workspace.memory} />
          <label>
            Saved calculations (optional)
            <select name="council-calculations" multiple size={2}>
              {calculations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} · {c.id} v1
                </option>
              ))}
            </select>
          </label>
          <label>
            Proposal / amendment reason
            <input name="reason" required maxLength={4000} />
          </label>
          <button disabled={busy || active}>Propose team</button>
        </form>
      )}
      <h3>Saved teams</h3>
      {!plans.length && (
        <p>
          No approved or proposed teams yet. Choose context and propose a team.
        </p>
      )}
      <ul>
        {plans.map((p) => (
          <li key={p.id}>
            <button type="button" disabled={busy} onClick={() => choose(p)}>
              Inspect team v{p.version} · {p.id}
            </button>
          </li>
        ))}
      </ul>
      {plan && (
        <div
          style={{ visibility: checking ? 'hidden' : undefined }}
          inert={checking}
        >
          <h3>
            Team v{plan.version} · registry v{plan.registry_version}
          </h3>
          <Snapshot plan={plan} />
          <Schedule plan={plan} />
          <details>
            <summary>Saved role configuration</summary>
            <ul>
              {plan.members.map((m) => (
                <li key={m.specialist}>
                  {
                    registry?.definitions.find((d) => d.id === m.specialist)
                      ?.name
                  }
                  : {m.focus} · timeout {m.limits.timeout_ms} ms ·{' '}
                  {m.limits.token_units} simulated units ·{' '}
                  {m.limits.cost_microusd} simulated micro USD · retries{' '}
                  {m.limits.retries} · simulation {m.simulation}
                </li>
              ))}
            </ul>
          </details>
          {consumed && (
            <p>
              This saved team version has a run. Inspect its history or propose
              an explicit amendment before further execution.
            </p>
          )}
          {canWrite && !consumed && (
            <form
              key={`${plan.id}:${plan.version}`}
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                void perform(async (signal) => {
                  const value = await councilApi.revise(
                    role,
                    id,
                    plan.id,
                    {
                      expected_version: plan.version,
                      members,
                      adaptive: teamReview
                        ? {
                            ...teamReview,
                            limits: {
                              ...plan.limits,
                              duration_ms: Number(data.get('duration')),
                              token_units: Number(data.get('tokens')),
                              cost_microusd: Number(data.get('cost')),
                              concurrency: Number(data.get('concurrency')),
                            },
                          }
                        : null,
                      limits: {
                        ...plan.limits,
                        duration_ms: Number(data.get('duration')),
                        token_units: Number(data.get('tokens')),
                        cost_microusd: Number(data.get('cost')),
                        concurrency: Number(data.get('concurrency')),
                      },
                      reason: String(data.get('reason')),
                    },
                    signal,
                  );
                  if (!signal.aborted) {
                    choose(value);
                    setPlans((old) =>
                      old.map((p) => (p.id === value.id ? value : p)),
                    );
                  }
                });
              }}
            >
              <p>
                Risk, Verifier and Advisor are mandatory safety roles. Other
                roles may be removed or added before approval. Editing limits
                requires saving the team.
              </p>
              {teamReview && (
                <ReviewControls
                  value={teamReview}
                  onChange={(v) => {
                    setTeamReview(v);
                    setDirty(true);
                    setApproved(false);
                    approval.current = null;
                  }}
                />
              )}
              {registry?.definitions
                .filter(
                  (d) =>
                    plan.adaptive ||
                    ![
                      'domain_sme',
                      'adversarial_reviewer',
                      'geopolitical_analyst',
                    ].includes(d.id),
                )
                .map((d) => {
                  const m = members.find((x) => x.specialist === d.id);
                  return (
                    <fieldset key={d.id}>
                      <legend>
                        {d.name}
                        {d.required ? ' · required' : ''}
                      </legend>
                      <p>{d.purpose}</p>
                      <p className="hint">
                        Domains: {d.domains.join(', ')} · tools:{' '}
                        {d.tools.join(', ') || 'verified peer items only'} ·
                        failure: {d.failure_policy}
                      </p>
                      <label>
                        <input
                          type="checkbox"
                          checked={!!m}
                          disabled={d.required || busy}
                          onChange={(e) => {
                            setMembers((old) =>
                              e.target.checked
                                ? [
                                    ...old,
                                    {
                                      specialist: d.id,
                                      registry_version:
                                        plan.registry_version ?? '1.0',
                                      focus: d.purpose,
                                      limits: d.limits,
                                      simulation: 'normal',
                                    },
                                  ]
                                : old.filter((x) => x.specialist !== d.id),
                            );
                            setDirty(true);
                            setApproved(false);
                            approval.current = null;
                          }}
                        />
                        Include {d.name}
                      </label>
                      {m && (
                        <>
                          <label>
                            Focus for {d.name}
                            <input
                              required
                              maxLength={4000}
                              value={m.focus}
                              onChange={(e) =>
                                edit({ ...m, focus: e.target.value })
                              }
                            />
                          </label>
                          <label>
                            Simulation for {d.name}
                            <select
                              value={m.simulation ?? 'normal'}
                              onChange={(e) =>
                                edit({
                                  ...m,
                                  simulation: e.target
                                    .value as Member['simulation'],
                                })
                              }
                            >
                              {[
                                'normal',
                                'slow',
                                'fail',
                                'transient_once',
                                'timeout',
                                'budget_exhausted',
                                'unsupported_claim',
                                'forged_citation',
                                'synthetic_claim',
                                'unlabeled_assumption',
                                'unlineaged_number',
                                'prompt_injection',
                                'advisor_reintroduction',
                              ].map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                          </label>
                          {(
                            [
                              'timeout_ms',
                              'token_units',
                              'cost_microusd',
                              'retries',
                            ] as const
                          ).map((k) => (
                            <label key={k}>
                              {k.replaceAll('_', ' ')} for {d.name}
                              <input
                                type="number"
                                required
                                min={
                                  k === 'timeout_ms'
                                    ? 50
                                    : k === 'token_units'
                                      ? 128
                                      : 0
                                }
                                max={d.limits[k]}
                                value={m.limits?.[k] ?? d.limits[k]}
                                onChange={(e) =>
                                  edit({
                                    ...m,
                                    limits: {
                                      ...d.limits,
                                      ...m.limits,
                                      [k]: Number(e.target.value),
                                    },
                                  })
                                }
                              />
                            </label>
                          ))}
                        </>
                      )}
                    </fieldset>
                  );
                })}
              <label>
                Run timeout (milliseconds)
                <input
                  name="duration"
                  type="number"
                  required
                  min={100}
                  max={15000}
                  defaultValue={plan.limits?.duration_ms ?? 10000}
                  onChange={() => {
                    setDirty(true);
                    setApproved(false);
                    approval.current = null;
                  }}
                />
              </label>
              <label>
                Total simulated token units
                <input
                  name="tokens"
                  type="number"
                  required
                  min={256}
                  max={32768}
                  defaultValue={plan.limits?.token_units ?? 32768}
                  onChange={() => {
                    setDirty(true);
                    setApproved(false);
                    approval.current = null;
                  }}
                />
              </label>
              <label>
                Total simulated cost (micro USD)
                <input
                  name="cost"
                  type="number"
                  required
                  min={0}
                  max={50000}
                  defaultValue={plan.limits?.cost_microusd ?? 40000}
                  onChange={() => {
                    setDirty(true);
                    setApproved(false);
                    approval.current = null;
                  }}
                />
              </label>
              <label>
                Parallel preparation roles
                <input
                  name="concurrency"
                  type="number"
                  required
                  min={1}
                  max={2}
                  defaultValue={plan.limits?.concurrency ?? 2}
                  onChange={() => {
                    setDirty(true);
                    setApproved(false);
                    approval.current = null;
                  }}
                />
              </label>
              <label>
                Team edit reason
                <input name="reason" required maxLength={4000} />
              </label>
              <button disabled={busy}>Save team changes</button>
            </form>
          )}
          {canWrite && !consumed && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                if (!approval.current)
                  approval.current = {
                    expected_team_version: plan.version,
                    approved: true,
                    idempotency_key: crypto.randomUUID(),
                    reason: String(data.get('reason')),
                  };
                void perform(async (signal) => {
                  const value = await councilApi.start(
                    role,
                    id,
                    plan.id,
                    approval.current!,
                    signal,
                  );
                  if (!signal.aborted) {
                    setRun(value);
                    setHistory((old) => [
                      value,
                      ...old.filter((v) => v.run.id !== value.run.id),
                    ]);
                  }
                });
              }}
            >
              <label>
                <input
                  type="checkbox"
                  required
                  checked={approved}
                  onChange={(e) => setApproved(e.target.checked)}
                />
                I approve this saved team, bounds and exact snapshot
              </label>
              <label>
                Execution reason
                <input
                  name="reason"
                  required
                  maxLength={4000}
                  onChange={() => {
                    approval.current = null;
                  }}
                />
              </label>
              <button disabled={busy || dirty || !approved || active}>
                Approve and run simulated council
              </button>
              {dirty && <p>Save changes before approving.</p>}
            </form>
          )}
        </div>
      )}
      <h3>Run history</h3>
      {!history.length && (
        <p>No runs yet. Nothing executes without explicit approval.</p>
      )}
      <ul>
        {history.map((v) => (
          <li key={v.run.id}>
            <button
              disabled={busy}
              onClick={() =>
                void perform(async (signal) => {
                  const value = await councilApi.run(
                    role,
                    id,
                    v.run.id,
                    signal,
                  );
                  if (!signal.aborted) setRun(value);
                }, 'read')
              }
            >
              Inspect {v.run.status} run · {v.run.id}
            </button>
          </li>
        ))}
      </ul>
      {run && (
        <article aria-label="Council run">
          <h3 tabIndex={-1}>Simulated run · {run.run.status}</h3>
          {active && canWrite && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const reason = String(
                  new FormData(e.currentTarget).get('reason'),
                );
                void perform(async (signal) => {
                  const value = await councilApi.cancel(
                    role,
                    id,
                    run.run.id,
                    run.run.control_version ?? 1,
                    reason,
                    signal,
                  );
                  if (!signal.aborted) {
                    setRun(value);
                  }
                });
              }}
            >
              <label>
                Cancellation reason
                <input name="reason" required maxLength={4000} />
              </label>
              <button disabled={busy}>Cancel further work</button>
              <p>
                Cancellation prevents further accepted output; earlier audit
                writes remain.
              </p>
            </form>
          )}
          <p role="status">Run status: {run.run.status}</p>
          <p>{run.notice}</p>
          {run.run.status === 'partial' && (
            <p role="alert">
              Partial result: one or more preparation roles failed. Human review
              is required.
            </p>
          )}
          <p>
            Run {run.run.id} · version {run.run.version} · previous run{' '}
            {run.run.previous_run_id ?? 'none'}
          </p>
          {!checking && (
            <>
              <Snapshot plan={run.run.team} />
              <Schedule
                plan={run.run.team}
                label="Executed run work schedule"
              />
            </>
          )}
          {checking && (
            <p role="status">
              Checking current access and eligibility; analysis is withheld.
            </p>
          )}
          <p>
            Reserved simulated units: {run.run.token_units} · simulated cost:{' '}
            {run.run.simulated_cost_microusd} micro USD · external spend: zero
          </p>
          <ul aria-label="Role progress">
            {run.run.activities.map((a) => (
              <li key={`${a.round_number ?? 1}:${a.specialist}`}>
                {registry?.definitions.find((d) => d.id === a.specialist)?.name}
                : round {a.round_number ?? 1} · {a.status} · attempt{' '}
                {a.attempts} · {a.message}
              </li>
            ))}
          </ul>

          <div>
            <h4>
              Execution verification:{' '}
              {run.execution_verification_status === 'passed'
                ? 'passed at execution time'
                : run.execution_verification_status.replaceAll('_', ' ')}
            </h4>
            {run.execution_verification_status === 'passed' &&
              run.run.verification && (
                <p>
                  Execution check recorded {run.run.verification.checked_at}.
                  Original history is retained.
                </p>
              )}
            <h4>
              Current release eligibility:{' '}
              {checking
                ? 'checking'
                : run.current_eligibility.replaceAll('_', ' ')}
            </h4>
            {!checking && run.current_verification && (
              <p>Current check: {run.current_verification.checked_at}</p>
            )}
            {!checking &&
              run.current_verification?.issues?.map((issue, i) => (
                <p key={i}>
                  {issue.specialist}: {issue.code} · {issue.message}
                </p>
              ))}
            {run.execution_verification_status === 'failed' &&
              run.run.verification?.issues?.map((issue, i) => (
                <p key={i}>
                  {issue.specialist}: {issue.code} · {issue.message}
                </p>
              ))}
            <p className="hint">
              Checks cover supported quotations, evidence eligibility and saved
              metrics. They do not establish semantic truth or independent
              expert consensus. Refresh to check access and eligibility again.
            </p>
          </div>
          <details>
            <summary>Scoped run events</summary>
            <ol>
              {run.run.events?.map((e) => (
                <li key={e.sequence}>
                  {e.occurred_at} · {e.specialist ?? 'coordinator'} · {e.status}{' '}
                  · {e.message}
                </li>
              ))}
            </ol>
          </details>
          {!checking &&
            releasable(run) &&
            run.run.outputs?.map((o) => (
              <details key={o.specialist}>
                <summary>
                  Verified{' '}
                  {
                    registry?.definitions.find((d) => d.id === o.specialist)
                      ?.name
                  }
                </summary>
                <Analysis output={o} />
              </details>
            ))}
          <h3>Concise Advisor</h3>
          {!checking && releasable(run) && run.run.advisor ? (
            <Analysis output={run.run.advisor} />
          ) : (
            <p>
              Advisor output unavailable until all mandatory verification
              boundaries pass.
            </p>
          )}
          {!checking &&
            run.run.round_results?.map((round) => (
              <RoundHistory
                key={round.round_number}
                round={round}
                released={releasable(run)}
              />
            ))}
        </article>
      )}
    </section>
  );
}
export function CouncilWorkspace(props: { workspace: Workspace; role: Role }) {
  return <Panel key={`${props.workspace.case.id}:${props.role}`} {...props} />;
}
