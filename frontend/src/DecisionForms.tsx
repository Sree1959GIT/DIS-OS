import { useEffect, useState } from 'react';
import type { Role, Workspace } from './case-api';
import { councilApi, type RunView } from './council-api';
import { releasable } from './useCouncilHistory';
import type {
  Assessment,
  Comparison,
  ComparisonInput,
  ForecastData,
  ForecastInput,
  Selection,
  SelectionInput,
} from './decision-api';
import type { RunChoice } from './useCommitments';

export const value = (f: FormData, name: string) =>
  String(f.get(name) ?? '').trim();
const integer = (f: FormData, name: string) => Number(value(f, name));
const iso = (f: FormData, name: string) =>
  new Date(value(f, name)).toISOString();
const future = (days: number) =>
  new Date(
    Date.now() + days * 86400000 - new Date().getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 16);
type Calculation = RunView['run']['team']['snapshot']['calculations'][number];
type Calculations = (Pick<Calculation, 'id' | 'version' | 'output'> & {
  input_snapshot: {
    data: Pick<Calculation['input_snapshot']['data'], 'specification'>;
  };
})[];
type Save<T> = (build: () => T) => void;

export function Entry({
  label,
  name,
  initial = '',
  required = true,
  type = 'text',
}: {
  label: string;
  name: string;
  initial?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required={required}
        maxLength={500}
        defaultValue={initial}
      />
    </label>
  );
}
function MetricPicker({
  calculations,
  prefix,
  label,
}: {
  calculations: Calculations;
  prefix: string;
  label: string;
}) {
  const [choice, setChoice] = useState('');
  return (
    <fieldset>
      <legend>{label}</legend>
      <label>
        Exact saved metric
        <select
          name={`${prefix}-metric`}
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
        >
          <option value="">No justified saved metric / not estimable</option>
          {calculations
            .filter(
              (c) => c.input_snapshot.data.specification.engine !== 'weighted',
            )
            .flatMap((c) =>
              c.output.metrics.map((m, i) => (
                <option key={`${c.id}:${i}`} value={`${c.id}:${i}`}>
                  {m.name} = {m.value} {m.unit} · {c.id} v{c.version}
                </option>
              )),
            )}
        </select>
      </label>
      {choice && (
        <Entry
          label="Why this model and metric apply (user assessment)"
          name={`${prefix}-applicability`}
        />
      )}
      <p>
        Only the exact saved metric is copied. These are conditional
        calculations, not measured real-world confidence. Preference scores are
        not quantified risk or outcome forecasts.
      </p>
    </fieldset>
  );
}
function metric(f: FormData, prefix: string, calculations: Calculations) {
  const choice = value(f, `${prefix}-metric`);
  if (!choice) return null;
  const [id, index] = choice.split(':');
  const c = calculations.find((c) => c.id === id);
  const m = c?.output.metrics[Number(index)];
  if (!c || !m)
    throw new Error('Choose an accessible exact saved calculation again.');
  return {
    calculation: { record_id: c.id, version: c.version ?? 1 },
    metric: m.name,
    value: m.value,
    unit: m.unit,
    applicability: value(f, `${prefix}-applicability`),
  };
}
function Cost({ prefix, example }: { prefix: string; example: boolean }) {
  const [kind, setKind] = useState('not_estimable');
  return (
    <fieldset>
      <legend>Mitigation cost</legend>
      <label>
        Cost basis
        <select
          name={`${prefix}-cost-kind`}
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="not_estimable">Not estimable</option>
          <option value="user_estimate">Explicit user estimate</option>
        </select>
      </label>
      {kind === 'user_estimate' && (
        <>
          <Entry
            label="Assumed mitigation amount"
            name={`${prefix}-cost-value`}
          />
          <Entry
            label="Currency label (no conversion)"
            name={`${prefix}-cost-currency`}
          />
          <Entry
            label="Cost horizon in months"
            name={`${prefix}-cost-months`}
            type="number"
          />
        </>
      )}
      <Entry
        label="Cost justification or missing evidence"
        name={`${prefix}-cost-explanation`}
        initial={
          example
            ? 'Unknown; obtain a fictional supplier estimate before reliance.'
            : ''
        }
      />
    </fieldset>
  );
}

export function ComparisonForm({
  workspace,
  role,
  runs,
  busy,
  previous,
  onSave,
}: {
  workspace: Workspace;
  role: Role;
  runs: RunChoice[];
  busy: boolean;
  previous: Comparison | null;
  onSave: Save<Omit<ComparisonInput, 'idempotency_key'>>;
}) {
  const [runId, setRunId] = useState('');
  const [loaded, setLoaded] = useState<{
    runs: RunChoice[];
    id: string;
    status: string;
    calculations: Calculations;
  } | null>(null);
  const [contextError, setContextError] = useState('');
  const [example, setExample] = useState(0);
  const [amend, setAmend] = useState<{
    record_id: string;
    version: number;
  } | null>(null);
  const available = runs.some(
    (r) => r.id === runId && r.caseVersion === workspace.case.version,
  );
  const context =
    !busy && loaded?.runs === runs && loaded.id === runId && available
      ? loaded
      : null;
  const calculations = context?.calculations ?? [];
  useEffect(() => {
    const controller = new AbortController();
    if (runId && runs.some((r) => r.id === runId))
      void councilApi
        .run(role, workspace.case.id, runId, controller.signal)
        .then((view) => {
          if (!controller.signal.aborted) {
            setLoaded(
              releasable(view)
                ? {
                    runs,
                    id: runId,
                    status: view.run.status,
                    calculations: view.run.team.snapshot.calculations.map(
                      (c) => ({
                        id: c.id,
                        version: c.version,
                        output: c.output,
                        input_snapshot: {
                          data: {
                            specification: c.input_snapshot.data.specification,
                          },
                        },
                      }),
                    ),
                  }
                : null,
            );
            setContextError(
              releasable(view) ? '' : 'Current policy withholds this run.',
            );
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted) {
            setLoaded(null);
            setContextError(
              e instanceof Error ? e.message : 'Context unavailable.',
            );
          }
        });
    else
      void Promise.resolve().then(() => {
        if (!controller.signal.aborted) setLoaded(null);
      });
    return () => controller.abort();
  }, [role, workspace.case.id, runId, runs]);
  return (
    <form
      aria-label="Freeze option comparison"
      key={example}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave(() => ({
          expected_case_version: workspace.case.version,
          council_run_id: runId,
          previous_comparison: amend,
          reason: value(f, 'comparison-reason'),
          data: {
            objective: value(f, 'objective'),
            options: workspace.case.options.map((option, i) => {
              const p = `option-${i}`,
                risk = metric(f, p, calculations);
              return {
                option,
                label: 'structured_user_assessment_not_verified_fact',
                feasibility: value(
                  f,
                  `${p}-feasibility`,
                ) as Assessment['feasibility'],
                feasibility_reason: value(f, `${p}-feasibility-reason`),
                resources: value(f, `${p}-resources`),
                dependencies: value(f, `${p}-dependencies`),
                qualitative_risks: value(f, `${p}-risks`),
                quantitative_risks: risk ? [risk] : [],
                quantitative_limitations: value(
                  f,
                  `${p}-quantitative-limitations`,
                ),
                mitigation: value(f, `${p}-mitigation`),
                mitigation_cost:
                  value(f, `${p}-cost-kind`) === 'user_estimate'
                    ? {
                        status: 'user_estimate',
                        label: 'explicit_user_assumption',
                        value: value(f, `${p}-cost-value`),
                        context: {
                          unit: 'currency',
                          currency: value(f, `${p}-cost-currency`),
                          horizon_months: integer(f, `${p}-cost-months`),
                        },
                        explanation: value(f, `${p}-cost-explanation`),
                      }
                    : {
                        status: 'not_estimable',
                        label: 'explicit_user_assumption',
                        explanation: value(f, `${p}-cost-explanation`),
                      },
                residual_risks: value(f, `${p}-residual`),
                missing_information: value(f, `${p}-missing`),
              };
            }),
            recommended_option: value(f, 'recommendation') || null,
            recommendation_reason: value(f, 'recommendation-reason'),
            dissent: value(f, 'dissent'),
            uncertainty: value(f, 'comparison-uncertainty'),
            leading_indicators: [value(f, 'indicator')],
            review_at: iso(f, 'comparison-review'),
            change_triggers: [value(f, 'comparison-triggers')],
            assumptions: [
              {
                label: 'explicit_user_assumption',
                name: value(f, 'assumption-name'),
                value: value(f, 'assumption-value'),
                unit: value(f, 'assumption-unit'),
              },
            ],
            acknowledged_illustrative: true,
          },
        }));
      }}
    >
      <h3>Compare every option before selection</h3>
      <p>
        Structured user assessments and deterministic record assembly. No
        software specialist establishes feasibility or professional judgment.
        Unknowns need an explicit explanation. A saved comparison is immutable;
        changes create a separate record.
      </p>
      <fieldset disabled={busy}>
        <label>
          Execution-verified council snapshot
          <select
            required
            value={runId}
            onChange={(e) => {
              setRunId(e.target.value);
              setLoaded(null);
              setContextError('');
            }}
          >
            <option value="">Choose an exact currently releasable run</option>
            {runs
              .filter((r) => r.caseVersion === workspace.case.version)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.status} · {r.id} v{r.version} · case v{r.caseVersion}
                </option>
              ))}
          </select>
        </label>
        {!runs.some((r) => r.caseVersion === workspace.case.version) && (
          <p>
            No releasable run for this case version. Propose, approve and
            complete the council above, then refresh commitment history.
          </p>
        )}
        {runId && !context && (
          <p role="status">
            Choose context / wait for its current authorization check. No stale
            context is used.
          </p>
        )}
        {contextError && <p role="alert">{contextError}</p>}
        {context?.status === 'partial' && (
          <p role="alert">
            The selected council was partial. The comparison must record that
            limitation; it is not a complete expert recommendation.
          </p>
        )}
        <button type="button" onClick={() => setExample((n) => n + 1)}>
          Load fictional comparison example (replaces unsaved fields)
        </button>
        <Entry
          label="Comparison objective"
          name="objective"
          initial={
            example
              ? 'Compare the fictional alternatives under stated constraints.'
              : ''
          }
        />
        {workspace.case.options.map((option, i) => {
          const p = `option-${i}`;
          return (
            <fieldset key={option}>
              <legend>Option: {option}</legend>
              <label>
                Feasibility
                <select name={`${p}-feasibility`} defaultValue="unknown">
                  <option value="unknown">Unknown</option>
                  <option value="conditional">Conditional</option>
                  <option value="feasible">Feasible (user assessment)</option>
                  <option value="infeasible">
                    Infeasible (user assessment)
                  </option>
                </select>
              </label>
              <Entry
                label="Feasibility rationale"
                name={`${p}-feasibility-reason`}
                initial={
                  example
                    ? 'Unknown until capacity assumptions are reviewed.'
                    : ''
                }
              />
              <Entry
                label="Resources required"
                name={`${p}-resources`}
                initial={
                  example
                    ? 'Fictional staff time; actual availability is unknown.'
                    : ''
                }
              />
              <Entry
                label="Dependencies"
                name={`${p}-dependencies`}
                initial={example ? 'Obtain a fictional capacity review.' : ''}
              />
              <Entry
                label="Qualitative risks (user judgment)"
                name={`${p}-risks`}
                initial={
                  example
                    ? 'Capacity assumptions may fail; this is a hypothetical risk.'
                    : ''
                }
              />
              <MetricPicker
                calculations={calculations}
                prefix={p}
                label="Justified quantitative risk (optional)"
              />
              <Entry
                label="Quantitative applicability / missing inputs"
                name={`${p}-quantitative-limitations`}
                initial={
                  example
                    ? 'No justified probability or distribution supplied; not estimable.'
                    : ''
                }
              />
              <Entry
                label="Mitigation"
                name={`${p}-mitigation`}
                initial={
                  example
                    ? 'Request evidence before commitment to real work.'
                    : ''
                }
              />
              <Cost prefix={p} example={!!example} />
              <Entry
                label="Residual risks"
                name={`${p}-residual`}
                initial={
                  example
                    ? 'Unresolved capacity risk remains after the proposed review.'
                    : ''
                }
              />
              <Entry
                label="Missing information / evidence plan"
                name={`${p}-missing`}
                initial={
                  example
                    ? 'Named owner must obtain capacity and cost evidence.'
                    : ''
                }
              />
            </fieldset>
          );
        })}
        <label>
          Original recommendation (user assessment)
          <select name="recommendation" defaultValue="">
            <option value="">Undecided — explain why</option>
            {workspace.case.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <Entry
          label="Recommendation rationale"
          name="recommendation-reason"
          initial={
            example
              ? 'Undecided until the fictional capacity assumptions are reviewed.'
              : ''
          }
        />
        <Entry
          label="Dissent / challenge to the preferred option"
          name="dissent"
          initial={
            example
              ? 'A different option may be preferable if the constraints change.'
              : ''
          }
        />
        <Entry
          label="Comparison uncertainty"
          name="comparison-uncertainty"
          initial={example ? 'No real-world confidence has been measured.' : ''}
        />
        <Entry
          label="Leading indicator"
          name="indicator"
          initial={
            example
              ? 'Availability of a reviewed fictional capacity estimate.'
              : ''
          }
        />
        <Entry
          label="Comparison review date/time (local)"
          name="comparison-review"
          type="datetime-local"
          initial={example ? future(7) : ''}
        />
        <Entry
          label="What would change this comparison"
          name="comparison-triggers"
          initial={
            example
              ? 'Changed capacity, costs or case options require a new comparison.'
              : ''
          }
        />
        <Entry
          label="Assumption name"
          name="assumption-name"
          initial={example ? 'Capacity assumption' : ''}
        />
        <Entry
          label="Assumption value"
          name="assumption-value"
          initial={example ? 'Unknown, pending review' : ''}
        />
        <Entry
          label="Assumption unit or qualitative basis"
          name="assumption-unit"
          initial={example ? 'qualitative' : ''}
        />
        {previous && (
          <label>
            <input
              type="checkbox"
              checked={!!amend}
              onChange={(e) =>
                setAmend(
                  e.target.checked
                    ? { record_id: previous.id, version: 1 }
                    : null,
                )
              }
            />
            Link this new record as an explicit amendment of inspected
            comparison {previous.id} v1
          </label>
        )}
        <label>
          <input type="checkbox" required />I acknowledge these are fictional
          user assessments, not verified facts.
        </label>
        <Entry label="Comparison save reason" name="comparison-reason" />
        <button disabled={!context}>Freeze comparison</button>
      </fieldset>
    </form>
  );
}

export function SelectionForm({
  comparison,
  caseVersion,
  busy,
  onSave,
}: {
  comparison: Comparison;
  caseVersion: number;
  busy: boolean;
  onSave: Save<Omit<SelectionInput, 'idempotency_key'>>;
}) {
  return (
    <form
      aria-label="Record explicit user choice"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave(() => ({
          expected_case_version: caseVersion,
          expected_comparison_version: 1,
          option: value(f, 'chosen-option'),
          reason: value(f, 'choice-reason'),
        }));
      }}
    >
      <h3>Your choice is separate from the recommendation</h3>
      <p>
        Original recommendation:{' '}
        {comparison.data.recommended_option ?? 'Undecided'}. Choosing a
        different option is permitted. Nothing is selected automatically.
      </p>
      <fieldset disabled={busy}>
        <label>
          Your explicit option
          <select name="chosen-option" required defaultValue="">
            <option value="">Choose intentionally</option>
            {comparison.data.options.map((o) => (
              <option key={o.option}>{o.option}</option>
            ))}
          </select>
        </label>
        <Entry label="Why you chose this option" name="choice-reason" />
        <button>Record user selection</button>
      </fieldset>
    </form>
  );
}

export function ForecastForm({
  selection,
  comparison,
  caseVersion,
  busy,
  onSave,
}: {
  selection: Selection;
  comparison: Comparison;
  caseVersion: number;
  busy: boolean;
  onSave: Save<Omit<ForecastInput, 'idempotency_key'>>;
}) {
  const [status, setStatus] = useState<ForecastData['status']>('not_estimable');
  const [outcomeType, setOutcomeType] = useState<
    NonNullable<ForecastData['outcome_type']> | ''
  >('');
  const [method, setMethod] = useState<ForecastData['method']>(
    'explicit_user_estimate',
  );
  const [unit, setUnit] = useState<'count' | 'currency' | 'probability'>(
    'count',
  );
  return (
    <form
      aria-label="Freeze forecast commitment"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave(() => {
          const saved =
            method === 'saved_calculation' && status === 'estimable'
              ? metric(
                  f,
                  'forecast-calculation',
                  comparison.snapshot.calculations,
                )
              : null;
          const calc = saved
            ? comparison.snapshot.calculations.find(
                (c) => c.id === saved.calculation.record_id,
              )
            : null;
          const context = calc?.input_snapshot.data.specification.context ?? {
            unit,
            currency:
              unit === 'currency' ? value(f, 'forecast-currency') : null,
            horizon_months: integer(f, 'forecast-months'),
          };
          return {
            expected_case_version: caseVersion,
            expected_selection_version: 1,
            reason: value(f, 'forecast-reason'),
            data: {
              forecast_kind: 'baseline_conditional_not_causal',
              option: value(f, 'forecast-option'),
              status,
              metric: value(f, 'forecast-metric'),
              population: value(f, 'forecast-population'),
              outcome_type: outcomeType || null,
              resolution_rule: outcomeType
                ? value(f, 'forecast-resolution')
                : null,
              direction: value(
                f,
                'forecast-direction',
              ) as ForecastData['direction'],
              context,
              target_start: iso(f, 'forecast-start'),
              baseline:
                status === 'estimable' ? value(f, 'forecast-baseline') : null,
              baseline_as_of:
                status === 'estimable'
                  ? iso(f, 'forecast-baseline-date')
                  : null,
              method: status === 'not_estimable' ? 'not_estimable' : method,
              method_version: value(f, 'forecast-method-version'),
              point:
                status === 'estimable'
                  ? (saved?.value ?? value(f, 'forecast-point'))
                  : null,
              calculation: saved,
              assumptions: [
                {
                  label: 'explicit_user_assumption',
                  name: value(f, 'forecast-assumption-name'),
                  value: value(f, 'forecast-assumption-value'),
                  unit: value(f, 'forecast-assumption-unit'),
                },
              ],
              uncertainty: value(f, 'forecast-uncertainty'),
              invalidation_conditions: value(f, 'forecast-invalidation'),
              review_at: iso(f, 'forecast-review'),
              change_triggers: value(f, 'forecast-triggers'),
              not_estimable_reason:
                status === 'not_estimable'
                  ? value(f, 'forecast-missing')
                  : null,
              evidence_plan:
                status === 'not_estimable' ? value(f, 'forecast-plan') : null,
              evidence_plan_owner:
                status === 'not_estimable' ? value(f, 'forecast-owner') : null,
              acknowledged_illustrative: true,
            },
          };
        });
      }}
    >
      <h3>Freeze a baseline conditional forecast</h3>
      <p>
        Each save creates a new commitment. Original forecasts are never
        overwritten. A scenario or probability does not establish an action's
        causal effect or measured decision confidence.
      </p>
      <fieldset disabled={busy}>
        <label>
          Forecast option / scenario
          <select name="forecast-option" defaultValue={selection.option}>
            {comparison.data.options.map((o) => (
              <option key={o.option}>{o.option}</option>
            ))}
          </select>
        </label>
        <label>
          Estimation status
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as ForecastData['status'])
            }
          >
            <option value="not_estimable">
              Not estimable — gather evidence
            </option>
            <option value="estimable">Explicit conditional estimate</option>
          </select>
        </label>
        <Entry label="Metric definition / event" name="forecast-metric" />
        <Entry label="Population / scope" name="forecast-population" />
        <label>
          Outcome type for later scoring
          <select
            name="forecast-outcome-type"
            value={outcomeType}
            onChange={(e) =>
              setOutcomeType(e.target.value as typeof outcomeType)
            }
          >
            <option value="">Unclassified — scoring will abstain</option>
            <option value="binary_event">
              Resolved binary event (explicit probability)
            </option>
            <option value="continuous_point">
              Continuous point (count or currency)
            </option>
          </select>
        </label>
        {outcomeType && (
          <Entry
            label="Frozen event / measurement resolution rule"
            name="forecast-resolution"
          />
        )}
        <label>
          Metric direction
          <select name="forecast-direction">
            <option value="increase">Increase</option>
            <option value="decrease">Decrease</option>
            <option value="maintain">Maintain</option>
          </select>
        </label>
        {status === 'estimable' && (
          <>
            <label>
              Forecast method
              <select
                value={method}
                onChange={(e) =>
                  setMethod(e.target.value as ForecastData['method'])
                }
              >
                <option value="explicit_user_estimate">
                  Explicit user estimate
                </option>
                <option value="saved_calculation">
                  Exact saved calculation
                </option>
              </select>
            </label>
            {method === 'saved_calculation' ? (
              <MetricPicker
                prefix="forecast-calculation"
                label="Forecast exact calculation"
                calculations={comparison.snapshot.calculations}
              />
            ) : (
              <Entry label="Explicit forecast point" name="forecast-point" />
            )}
            <Entry label="Explicit baseline value" name="forecast-baseline" />
            <Entry
              label="Baseline available as of (local)"
              name="forecast-baseline-date"
              type="datetime-local"
            />
          </>
        )}
        {(status === 'not_estimable' || method !== 'saved_calculation') && (
          <>
            <label>
              Forecast unit
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as typeof unit)}
              >
                <option value="count">Count / net count</option>
                <option value="currency">Currency amount</option>
                <option value="probability">Explicit event probability</option>
              </select>
            </label>
            {unit === 'currency' && (
              <Entry label="Forecast currency label" name="forecast-currency" />
            )}
            <Entry
              label="Forecast horizon (calendar months)"
              name="forecast-months"
              type="number"
            />
          </>
        )}
        <Entry
          label="Target window starts (local)"
          name="forecast-start"
          type="datetime-local"
        />
        <p>
          The target end is the same day after the explicit calendar-month
          horizon (clamped at month end). Saved calculations keep their exact
          original unit/currency/horizon; no FX or horizon conversion.
        </p>
        <Entry
          label="Method / assumption version"
          name="forecast-method-version"
        />
        <Entry
          label="Forecast assumption name"
          name="forecast-assumption-name"
        />
        <Entry
          label="Forecast assumption value"
          name="forecast-assumption-value"
        />
        <Entry
          label="Forecast assumption unit / basis"
          name="forecast-assumption-unit"
        />
        <Entry
          label="Forecast uncertainty / limits"
          name="forecast-uncertainty"
        />
        <Entry
          label="What would invalidate this forecast"
          name="forecast-invalidation"
        />
        <Entry
          label="Forecast review date/time (local)"
          name="forecast-review"
          type="datetime-local"
        />
        <Entry label="Forecast change triggers" name="forecast-triggers" />
        {status === 'not_estimable' && (
          <>
            <Entry
              label="Why the forecast is not estimable"
              name="forecast-missing"
            />
            <Entry label="Evidence-gathering plan" name="forecast-plan" />
            <Entry label="Evidence plan owner" name="forecast-owner" />
          </>
        )}
        <label>
          <input type="checkbox" required />I acknowledge explicit fictional
          assumptions and uncertainty; no real-world confidence is established.
        </label>
        <Entry label="Forecast commitment reason" name="forecast-reason" />
        <button>Freeze forecast</button>
      </fieldset>
    </form>
  );
}
