import { useRef, useEffect, useState, type ReactNode } from 'react';
import type { Role, Workspace } from './case-api';
import type { EvalWorkspace, EvalView, EvalRef, Pair } from './evaluation-api';
import { useEvaluations } from './useEvaluations';

const ref = (id: string): EvalRef => ({ record_id: id, version: 1 });
const value = (f: FormData, name: string) => String(f.get(name) ?? '');
const reason = (f: FormData) => value(f, 'reason');
function Field({
  label,
  name,
  type = 'text',
  required = true,
  value: initial,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  value?: string;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={initial}
        maxLength={500}
        step={
          type === 'number'
            ? 'any'
            : type === 'datetime-local'
              ? '1'
              : undefined
        }
      />
    </label>
  );
}
function Select({
  label,
  name,
  kind,
  data,
}: {
  label: string;
  name: string;
  kind: string;
  data: EvalWorkspace;
}) {
  return (
    <label>
      {label}
      <select name={name} required defaultValue="">
        <option value="">Choose a saved {kind}</option>
        {data.records
          .filter((x) => x.kind === kind)
          .map((r) => (
            <option key={r.id} value={r.id}>
              {r.title} · {r.id} v{r.version}
            </option>
          ))}
      </select>
    </label>
  );
}
function Form({
  title,
  busy,
  submit,
  children,
}: {
  title: string;
  busy: boolean;
  submit: (data: FormData) => Promise<void>;
  children: ReactNode;
}) {
  return (
    <form
      aria-label={title}
      onSubmit={(e) => {
        e.preventDefault();
        void submit(new FormData(e.currentTarget));
      }}
    >
      <h4>{title}</h4>
      <fieldset disabled={busy}>
        {children}
        <Field label="Evaluation action reason" name="reason" />
        <button>{title}</button>
      </fieldset>
    </form>
  );
}
function gates(rows: { name: string; state: string; reason: string }[]) {
  return (
    <ul>
      {rows.map((g) => (
        <li key={g.name}>
          <strong>
            {g.name.replaceAll('_', ' ')} · {g.state}
          </strong>{' '}
          — {g.reason}
        </li>
      ))}
    </ul>
  );
}
function Scoring({
  pair,
  role,
  busy,
  save,
}: {
  pair: Pair;
  role: Role;
  busy: boolean;
  save: ReturnType<typeof useEvaluations>['save'];
}) {
  return (
    <section aria-label="Blinded fixture assessment">
      <p>{pair.notice}</p>
      <p>
        Use the preregistered rubric. Counts are your fictional annotations.
        Task timing and human comprehension remain unverified.
      </p>
      <p>
        Rubric {pair.rubric.title}. {pair.rubric.adequacy_statement}.
        Uncertainty method {pair.rubric.uncertainty_method}.
      </p>
      <p>
        Information cutoff{' '}
        {pair.information_cutoff ?? 'Legacy snapshot unavailable'}. Frozen case
        version {pair.case_version ?? 'unavailable'}. Common input digest{' '}
        {pair.snapshot_hash ?? 'unavailable'}.
      </p>
      {pair.responses.map((response) => (
        <article key={response.id}>
          <h4>{response.label}</h4>
          <p>{response.text}</p>
          {pair.scored_response_ids.includes(response.id) ? (
            <p>Immutable assessment recorded.</p>
          ) : role === 'analyst' ? (
            <Form
              title={'Score ' + response.label}
              busy={busy}
              submit={(f) =>
                save('ratings', {
                  pair: ref(pair.id),
                  response_id: response.id,
                  material_claims: Number(value(f, 'material_claims')),
                  unsupported_claims: Number(value(f, 'unsupported_claims')),
                  citations: Number(value(f, 'citations')),
                  valid_citations: Number(value(f, 'valid_citations')),
                  claims_needing_citations: Number(
                    value(f, 'claims_needing_citations'),
                  ),
                  cited_claims: Number(value(f, 'cited_claims')),
                  freshness_checks: Number(value(f, 'freshness_checks')),
                  fresh_citations: Number(value(f, 'fresh_citations')),
                  context_relevance: Number(value(f, 'context_relevance')),
                  abstained: f.has('abstained'),
                  note: value(f, 'note'),
                  reason: reason(f),
                })
              }
            >
              {(
                [
                  ['Material claims', 'material_claims'],
                  ['Unsupported claims', 'unsupported_claims'],
                  ['Citations', 'citations'],
                  ['Valid citations', 'valid_citations'],
                  ['Claims needing citations', 'claims_needing_citations'],
                  ['Cited claims', 'cited_claims'],
                  ['Freshness checks', 'freshness_checks'],
                  ['Current eligible citations', 'fresh_citations'],
                  ['Context relevance (0–5)', 'context_relevance'],
                ] as const
              ).map(([label, name]) => (
                <Field
                  key={name}
                  label={label}
                  name={name}
                  type="number"
                  value="0"
                />
              ))}
              <label>
                <input type="checkbox" name="abstained" />
                Response abstains
              </label>
              <Field label="Assessment note" name="note" />
            </Form>
          ) : (
            <p>An authorized Analyst records blinded assessments.</p>
          )}
        </article>
      ))}
      {(role === 'steward' || role === 'auditor') && (
        <Form
          title="Adjudicate and unblind"
          busy={busy}
          submit={(f) =>
            save('unblindings', { pair: ref(pair.id), reason: reason(f) })
          }
        >
          <p>
            Both immutable assessments are required. This authorized action
            records the seed, assignment and exact ratings. It cannot establish
            a real study.
          </p>
        </Form>
      )}
    </section>
  );
}
function Inspection({
  view,
  role,
  busy,
  save,
}: {
  view: EvalView;
  role: Role;
  busy: boolean;
  save: ReturnType<typeof useEvaluations>['save'];
}) {
  const record = view.record,
    d = record?.data;
  return (
    <article aria-label="Inspected evaluation">
      <h3>{view.summary.title}</h3>
      <p>{view.notice}</p>
      <p>
        Record {view.summary.id} v{view.summary.version}; checked{' '}
        {view.checked_at}.
      </p>
      {view.pair && (
        <Scoring
          key={view.pair.id}
          pair={view.pair}
          role={role}
          busy={busy}
          save={save}
        />
      )}
      {record && (
        <>
          <p>
            Actor {record.owner_name}; entered {record.freshness.created_at}.
            Reason {record.reason}. Immutable digest {record.digest}.
          </p>
          <p>
            Synthetic, illustrative, unverified, factual support ineligible.
            Case version {record.case_version}.
          </p>
        </>
      )}
      {d?.kind === 'report' && (
        <>
          <p>
            <strong>
              Demo mechanics gate {d.demo_gate}; real default-path gate{' '}
              {d.default_path_gate}.
            </strong>
          </p>
          {gates(d.gates)}
          <h4>Registered held-out fixtures</h4>
          <table className="review-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Expected</th>
                <th>Observed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {d.goldens.map((g) => (
                <tr key={g.name}>
                  <td>{g.name}</td>
                  <td>{g.expected}</td>
                  <td>{g.actual}</td>
                  <td>{g.state}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4>Descriptive engineering metrics</h4>
          <ul>
            {d.metrics.map((m) => (
              <li key={m.name}>
                {m.name}: {m.value ?? 'abstained'}; numerator {m.numerator},
                denominator {m.denominator}. {m.method}.
              </li>
            ))}
          </ul>
          {(
            [
              ['All held-out forecast pairs', d.forecast_scores],
              ['All held-out baseline pairs', d.baseline_scores],
              ['Validation forecasts', d.validation_scores],
              ['Untouched final forecasts', d.final_scores],
              ['Untouched final baseline', d.final_baseline_scores],
            ] as const
          ).map(([label, score]) => (
            <section key={label} aria-label={label}>
              <h4>{label}</h4>
              <p>
                {score.total_visible_forecasts} candidates; {score.scored}{' '}
                scored pairs; {score.excluded} exclusions;{' '}
                {score.abstained
                  ? 'scoring abstains'
                  : 'descriptive fixture arithmetic'}
                .
              </p>
              {score.groups.map((g, i) => (
                <p key={i}>
                  {g.metric}; {g.context.unit} {g.context.currency ?? ''}/
                  {g.context.horizon_months} months; {g.cohort}; n={g.n},
                  denominator={g.denominator};{' '}
                  {g.method === 'brier'
                    ? 'Brier=' + g.brier
                    : 'MAE=' + g.mae + '; RMSE=' + g.rmse}
                  .
                </p>
              ))}
              <details>
                <summary>Exact pairs and exclusions</summary>
                <ul>
                  {score.rows.map((r) => (
                    <li key={r.forecast.record_id}>
                      Forecast {r.forecast.record_id} v{r.forecast.version};
                      observation {r.observation?.record_id ?? 'none'};{' '}
                      {r.state}; {r.scored ? 'included' : r.exclusion}; issued{' '}
                      {r.issued_at}; available {r.available_at ?? 'none'};
                      entered {r.entered_at ?? 'none'}.
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          ))}
          <h4>Origin-specific baseline lineage</h4>
          <p>
            Both score views start with the same held-out forecasts issued by
            the as-of time. Each candidate is scored or explicitly excluded.
            Compare scored coverage and exact pairs before comparing scores.
          </p>
          <ul>
            {d.origins.map((o) => (
              <li key={o.forecast.record_id}>
                {o.cohort} · forecast {o.forecast.record_id}; cutoff {o.cutoff};
                baseline {o.point ?? 'unavailable'};{' '}
                {o.exclusion ?? 'eligible baseline'}. Training observations{' '}
                {o.training_observations
                  .map((r) => r.record_id + ' v' + r.version)
                  .join(', ') || 'none'}
                . Purged {o.purged.map((r) => r.record_id).join(', ') || 'none'}
                .
              </li>
            ))}
          </ul>
          <p>
            Harness {d.harness_version}; runtime {d.runtime}; producing versions{' '}
            {d.producing_versions.join(' · ')}. {d.uncertainty_method}.
          </p>
        </>
      )}
      {d?.kind === 'unblind' && (
        <>
          <p>
            Authorized unblinding. Comparator {d.comparator_version}; seed{' '}
            {d.seed}. No representative comparator/provider/human study.
          </p>
          <ul>
            {d.mapping.map((arm, i) => (
              <li key={arm}>
                {d.response_ids[i]} → {arm}; exact rating{' '}
                {d.ratings[i].record_id}.
              </li>
            ))}
          </ul>
          {gates(d.gates)}
          <ul>
            {d.metrics.map((m) => (
              <li key={m.name}>
                {m.name}: {m.value ?? 'undefined'}; numerator {m.numerator};
                denominator {m.denominator}.
              </li>
            ))}
          </ul>
        </>
      )}
      {d?.kind === 'activation' && (
        <p>
          Demo configuration {d.configuration.record_id} v
          {d.configuration.version}; report {d.report.record_id}; prior
          activation {d.previous_activation?.record_id ?? 'none'}; rollback
          target {d.rollback_to?.record_id ?? 'none'}. This selects defaults for
          future proposals; earlier teams/runs retain their exact producing
          configuration.
        </p>
      )}
      {d?.kind === 'configuration' && (
        <p>
          Default review depth {d.default_depth}. Prompt {d.prompt_version};
          registry {d.registry_version}; model reference {d.model_reference};
          engines {d.engine_versions.join(', ')}. Run duration cap{' '}
          {d.limits.duration_ms}ms; total simulated units {d.limits.token_units}
          ; simulated cost cap {d.limits.cost_microusd} micro USD; concurrency{' '}
          {d.limits.concurrency}. Local demo only. Explicit user routing
          overrides the default.
        </p>
      )}
      {d?.kind === 'dataset' && (
        <>
          <p>
            Frozen case v{d.case_snapshot.version}; {d.entries.length} forecast
            snapshots; evidence class {d.evidence_class}. Development fixtures{' '}
            {d.development_cases.join(', ')}; held-out fixtures{' '}
            {d.held_out_cases.join(', ')}.
          </p>
          <ul>
            {d.entries.map((e) => (
              <li key={e.forecast.id}>
                Forecast {e.forecast.id} v{e.forecast.version};{' '}
                {e.forecast.data.metric}; point{' '}
                {e.forecast.data.point ?? 'not estimable'}; issued{' '}
                {e.forecast.issued_at}; {e.observations.length} exact
                observation versions captured.
              </li>
            ))}
          </ul>
        </>
      )}
      {d?.kind === 'split' && (
        <p>
          Development before {d.development_end}; validation until{' '}
          {d.final_start}; final from {d.final_start}; as-of {d.as_of}. Embargo{' '}
          {d.embargo_hours} hours. Baseline {d.baseline} {d.constant ?? ''}.
          Identity preprocessing. Validation and final rows never fit training.
        </p>
      )}
      {d?.kind === 'rubric' && (
        <p>
          {d.adequacy_statement}; {d.uncertainty_method}; real sample adequacy{' '}
          {d.real_sample_adequacy}.
        </p>
      )}
      {record && (
        <details>
          <summary>Exact immutable contract and lineage</summary>
          <pre>{JSON.stringify(record, null, 2)}</pre>
        </details>
      )}
    </article>
  );
}
function Panel({ workspace, role }: { workspace: Workspace; role: Role }) {
  const { data, view, busy, error, status, epoch, refresh, save } =
    useEvaluations(role, workspace.case.id, workspace.case.version);
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error && !busy) alert.current?.focus();
  }, [error, busy]);
  const canWrite = role === 'analyst' || role === 'steward';
  return (
    <div className="evaluation-workspace">
      {busy && <p role="status">Checking current evaluation access…</p>}
      {error && (
        <p role="alert" tabIndex={-1} ref={alert}>
          {error}
        </p>
      )}
      {status && <p role="status">{status}</p>}
      <button type="button" onClick={() => void refresh()}>
        Retry / refresh evaluations
      </button>
      <div hidden={busy}>
        {data && (
          <>
            <p>{data.notice}</p>
            <p>
              Active demo activation{' '}
              {data.active?.record_id ??
                (data.activation_cursor ? 'content withheld' : 'none')}
              . The current case scopes every record and release.
            </p>
            {!data.active && data.activation_cursor && (
              <p>
                Current activation content is withheld. Explicitly approve an
                accessible replacement to recover. The server retains a scoped
                concurrency cursor.
              </p>
            )}
            {!canWrite && (
              <p>
                Read-only evaluation setup.{' '}
                {role === 'auditor'
                  ? 'Auditor may adjudicate complete blinded pairs.'
                  : 'Inspect authorized history.'}
              </p>
            )}
            <h3>Evaluation history</h3>
            {data.records.length ? (
              <ul>
                {data.records.map((r) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => void refresh(r.id)}>
                      {r.kind} · {r.title} · {r.id}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                No evaluations yet. Save a dataset, rubric, split and candidate
                configuration, then run the fixture evaluation.
              </p>
            )}
            {view && (
              <Inspection
                key={view.summary.id}
                view={view}
                role={role}
                busy={busy}
                save={save}
              />
            )}
            {canWrite && (
              <div key={'editors:' + epoch}>
                <details>
                  <summary>Freeze a dataset</summary>
                  <Form
                    title="Save evaluation dataset"
                    busy={busy}
                    submit={(f) =>
                      save('datasets', {
                        title: value(f, 'title'),
                        forecasts: f
                          .getAll('forecasts')
                          .map((x) => ref(String(x))),
                        include_goldens: true,
                        reason: reason(f),
                      })
                    }
                  >
                    <Field label="Dataset title" name="title" />
                    <fieldset>
                      <legend>Exact permitted forecasts (optional)</legend>
                      {data.forecasts.map((r) => (
                        <label key={r.record_id}>
                          <input
                            type="checkbox"
                            name="forecasts"
                            value={r.record_id}
                          />
                          {r.record_id} v{r.version}
                        </label>
                      ))}
                      {!data.forecasts.length && (
                        <p>
                          No eligible forecasts. Golden-fixture mechanics can
                          run; chronological scoring will be blocked.
                        </p>
                      )}
                    </fieldset>
                    <p>
                      Captures all accessible observation versions. The
                      registered development and held-out fixture pack is fixed
                      independently of your data.
                    </p>
                  </Form>
                </details>
                <details>
                  <summary>Preregister a rubric</summary>
                  <Form
                    title="Save evaluation rubric"
                    busy={busy}
                    submit={(f) =>
                      save('rubrics', {
                        title: value(f, 'title'),
                        adequacy_statement: value(f, 'adequacy'),
                        minimum_fixture_cases: 10,
                        uncertainty_method:
                          'descriptive_only_no_sampling_inference',
                        timing_margin: null,
                        comprehension_margin: null,
                        reason: reason(f),
                      })
                    }
                  >
                    <Field label="Rubric title" name="title" />
                    <Field label="Sample adequacy and limits" name="adequacy" />
                    <p>
                      Fixture-only descriptive uncertainty. Real sample adequacy
                      and human timing/comprehension tolerances remain unagreed.
                    </p>
                  </Form>
                </details>
                <details>
                  <summary>Declare a chronological split</summary>
                  <Form
                    title="Save chronological split"
                    busy={busy}
                    submit={(f) => {
                      const dataset = value(f, 'dataset');
                      return save('splits', {
                        dataset: ref(dataset),
                        development_end: new Date(
                          value(f, 'development_end'),
                        ).toISOString(),
                        final_start: new Date(
                          value(f, 'final_start'),
                        ).toISOString(),
                        as_of: data.records.find((r) => r.id === dataset)!
                          .created_at,
                        embargo_hours: Number(value(f, 'embargo')),
                        baseline: value(f, 'baseline') as
                          'last_observed' | 'past_base_rate' | 'constant',
                        constant: value(f, 'constant') || null,
                        reason: reason(f),
                      });
                    }}
                  >
                    <Select
                      label="Split dataset"
                      name="dataset"
                      kind="dataset"
                      data={data}
                    />
                    <Field
                      label="Development ends (local)"
                      name="development_end"
                      type="datetime-local"
                    />
                    <Field
                      label="Untouched final period starts (local)"
                      name="final_start"
                      type="datetime-local"
                    />
                    <Field
                      label="Purge / embargo hours"
                      name="embargo"
                      type="number"
                      value="0"
                    />
                    <label>
                      Transparent baseline
                      <select name="baseline" defaultValue="last_observed">
                        <option value="last_observed">
                          Last observed continuous value
                        </option>
                        <option value="past_base_rate">
                          Development binary base rate
                        </option>
                        <option value="constant">Explicit constant</option>
                      </select>
                    </label>
                    <Field
                      label="Constant value (constant baseline only)"
                      name="constant"
                      required={false}
                    />
                    <p>
                      As-of is the exact saved dataset capture time. Development
                      and validation/final boundaries are explicit. Only
                      development observations available at each origin train
                      the baseline.
                    </p>
                  </Form>
                </details>
                <details>
                  <summary>Register a demo configuration</summary>
                  <Form
                    title="Save demo configuration"
                    busy={busy}
                    submit={(f) =>
                      save('configurations', {
                        title: value(f, 'title'),
                        default_depth: value(f, 'depth') as
                          'quick' | 'standard' | 'deep',
                        limits: {
                          duration_ms: Number(value(f, 'duration')),
                          token_units: Number(value(f, 'tokens')),
                          cost_microusd: Number(value(f, 'cost')),
                          concurrency: Number(value(f, 'concurrency')),
                        },
                        prompt_version: 'simulated-notes-1.0',
                        registry_version: '1.1',
                        model_reference: 'deterministic-simulator-1.0',
                        reason: reason(f),
                      })
                    }
                  >
                    <Field label="Configuration title" name="title" />
                    <label>
                      Default review depth
                      <select name="depth" defaultValue="standard">
                        <option value="quick">Quick</option>
                        <option value="standard">Standard</option>
                        <option value="deep">Deep</option>
                      </select>
                    </label>
                    <Field
                      label="Run duration cap (ms)"
                      name="duration"
                      type="number"
                      value="10000"
                    />
                    <Field
                      label="Total simulated unit cap"
                      name="tokens"
                      type="number"
                      value="32768"
                    />
                    <Field
                      label="Total simulated cost cap (micro USD)"
                      name="cost"
                      type="number"
                      value="40000"
                    />
                    <Field
                      label="Concurrent specialist cap"
                      name="concurrency"
                      type="number"
                      value="2"
                    />
                    <p>
                      These explicit caps are frozen in the configuration. Deep
                      with three rounds requires an explicitly entered 15000ms
                      duration cap. No budget increases automatically. Live
                      provider time and cost remain unknown.
                    </p>
                    <p>
                      Only the registered simulated prompt, registry and model
                      references are compatible. No live model can be activated.
                    </p>
                  </Form>
                </details>
                <details>
                  <summary>Run a frozen evaluation</summary>
                  <Form
                    title="Run fixture evaluation"
                    busy={busy}
                    submit={(f) =>
                      save('reports', {
                        dataset: ref(value(f, 'dataset')),
                        rubric: ref(value(f, 'rubric')),
                        split: ref(value(f, 'split')),
                        configuration: ref(value(f, 'configuration')),
                        reason: reason(f),
                      })
                    }
                  >
                    {(
                      ['dataset', 'rubric', 'split', 'configuration'] as const
                    ).map((kind) => (
                      <Select
                        key={kind}
                        label={'Report ' + kind}
                        name={kind}
                        kind={kind}
                        data={data}
                      />
                    ))}
                    <p>
                      Reports freeze exact identities, inputs, denominators and
                      exclusions. Real comparator/provider/human/outcome
                      evidence remains unverified.
                    </p>
                  </Form>
                </details>
              </div>
            )}
            {role === 'steward' && (
              <div key={'steward:' + epoch}>
                <details>
                  <summary>Prepare a blinded fixture pair</summary>
                  <Form
                    title="Create blinded pair"
                    busy={busy}
                    submit={(f) =>
                      save('pairs', {
                        report: ref(value(f, 'report')),
                        seed: Number(value(f, 'seed')),
                        token_budget: Number(value(f, 'budget')),
                        reason: reason(f),
                      })
                    }
                  >
                    <Select
                      label="Pair evaluation report"
                      name="report"
                      kind="report"
                      data={data}
                    />
                    <Field
                      label="Assignment seed"
                      name="seed"
                      type="number"
                      value="17"
                    />
                    <Field
                      label="Common fixture token budget"
                      name="budget"
                      type="number"
                      value="512"
                    />
                    <p>
                      Nonrepresentative fixture adapters exercise assignments
                      only. A separate Analyst scores opaque responses.
                      Steward/Auditor adjudicates after both assessments.
                      Server-generated nonce protects the mapping before
                      unblinding.
                    </p>
                  </Form>
                </details>
                <details>
                  <summary>Approve demo activation or rollback</summary>
                  <Form
                    title="Activate approved demo configuration"
                    busy={busy}
                    submit={(f) =>
                      save('activations', {
                        configuration: ref(value(f, 'configuration')),
                        report: ref(value(f, 'report')),
                        expected_active:
                          (data.activation_cursor ?? data.active)?.record_id ??
                          null,
                        approved: true,
                        target: 'demo',
                        rollback_to: value(f, 'rollback')
                          ? ref(value(f, 'rollback'))
                          : null,
                        reason: reason(f),
                      })
                    }
                  >
                    <Select
                      label="Activation configuration"
                      name="configuration"
                      kind="configuration"
                      data={data}
                    />
                    <Select
                      label="Activation report"
                      name="report"
                      kind="report"
                      data={data}
                    />
                    <label>
                      Rollback to a prior activation (optional)
                      <select name="rollback" defaultValue="">
                        <option value="">New explicit activation</option>
                        {data.records
                          .filter((r) => r.kind === 'activation')
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.id}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label>
                      <input type="checkbox" required />I approve this exact
                      configuration/report for this local demo case.
                    </label>
                    <p>
                      Real default-path release is blocked. Fixture approval
                      cannot activate providers, production operation or
                      evidence authority. Concurrent activation requires fresh
                      approval.
                    </p>
                  </Form>
                </details>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
export function EvaluationWorkspace({
  workspace,
  role,
}: {
  workspace: Workspace;
  role: Role;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="section" aria-label="Evaluation and demo release">
      <h2>Evaluation and demo release · Stage 4C</h2>
      <details onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>Evaluate snapshots and inspect demo releases</summary>
        {open && (
          <Panel
            key={role + workspace.case.id + workspace.case.version}
            workspace={workspace}
            role={role}
          />
        )}
      </details>
    </section>
  );
}
