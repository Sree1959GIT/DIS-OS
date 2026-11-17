import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { DecisionNode, QuantInputData, Spec, Units } from './quant-api';
import type { Workspace } from './case-api';
import { EvidencePicker, readEvidenceSelection } from './EvidenceLinks';

type TreeDraft = {
  kind: DecisionNode['kind'];
  name: string;
  payoff: string;
  branches: { label: string; probability: string; node: TreeDraft }[];
};
type VariableDraft = {
  name: string;
  distribution: 'uniform' | 'triangular' | 'bernoulli';
  low: string;
  high: string;
  mode: string;
  probability: string;
  coefficient: string;
};
type Draft = {
  engine: Spec['engine'];
  unit: Units['unit'];
  currency: string;
  horizon: string;
  criteria: { name: string; weight: string }[];
  options: { name: string; scores: string[] }[];
  normalize: boolean;
  root: TreeDraft;
  variables: VariableDraft[];
  samples: string;
  seed: string;
  bayes: 'binary_likelihood' | 'beta_binomial';
  prior: string;
  trueLikelihood: string;
  falseLikelihood: string;
  alpha: string;
  beta: string;
  successes: string;
  trials: string;
};

const terminal = (): TreeDraft => ({
  kind: 'terminal',
  name: '',
  payoff: '',
  branches: [],
});
const node = (kind: TreeDraft['kind']): TreeDraft => ({
  kind,
  name: '',
  payoff: '',
  branches:
    kind === 'terminal'
      ? []
      : [1, 2].map(() => ({ label: '', probability: '', node: terminal() })),
});
const variable = (): VariableDraft => ({
  name: '',
  distribution: 'uniform',
  low: '',
  high: '',
  mode: '',
  probability: '',
  coefficient: '',
});
const blank = (engine: Spec['engine'], names: string[]): Draft => ({
  engine,
  unit:
    engine === 'weighted'
      ? 'score'
      : engine === 'bayesian'
        ? 'probability'
        : 'currency',
  currency: '',
  horizon: '',
  criteria: [
    { name: '', weight: '' },
    { name: '', weight: '' },
  ],
  options: (names.length >= 2 ? names.slice(0, 20) : ['', '']).map((name) => ({
    name,
    scores: ['', ''],
  })),
  normalize: false,
  root: node('decision'),
  variables: [variable()],
  samples: '',
  seed: '',
  bayes: 'binary_likelihood',
  prior: '',
  trueLikelihood: '',
  falseLikelihood: '',
  alpha: '',
  beta: '',
  successes: '',
  trials: '',
});

function fromTree(value: DecisionNode): TreeDraft {
  return {
    kind: value.kind,
    name: value.name,
    payoff: value.payoff?.value ?? '',
    branches: (value.branches ?? []).map((b) => ({
      label: b.label,
      probability: b.probability ?? '',
      node: fromTree(b.node),
    })),
  };
}

function fromSpec(spec: Spec): Draft {
  const value = {
    ...blank(spec.engine, []),
    unit: spec.context.unit,
    currency: spec.context.currency ?? '',
    horizon: String(spec.context.horizon_months),
  };
  if (spec.engine === 'weighted')
    return {
      ...value,
      criteria: spec.criteria,
      options: spec.options,
      normalize: spec.normalize_weights ?? false,
    };
  if (spec.engine === 'decision_tree')
    return { ...value, root: fromTree(spec.root) };
  if (spec.engine === 'monte_carlo')
    return {
      ...value,
      samples: String(spec.samples),
      seed: String(spec.seed),
      variables: spec.variables.map((v) => ({
        name: v.name,
        distribution: v.distribution,
        low: v.low.value,
        high: v.high.value,
        mode: v.mode?.value ?? '',
        probability: v.probability ?? '',
        coefficient: v.coefficient,
      })),
    };
  return {
    ...value,
    bayes: spec.model,
    prior: spec.prior ?? '',
    trueLikelihood: spec.likelihood_if_true ?? '',
    falseLikelihood: spec.likelihood_if_false ?? '',
    alpha: spec.alpha ?? '',
    beta: spec.beta ?? '',
    successes:
      spec.successes === null || spec.successes === undefined
        ? ''
        : String(spec.successes),
    trials:
      spec.trials === null || spec.trials === undefined
        ? ''
        : String(spec.trials),
  };
}

function integer(value: string, label: string): number {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
    throw new Error(`${label} must be an explicit whole number.`);
  return Number(value);
}

function toTree(value: TreeDraft, context: Units): DecisionNode {
  return {
    kind: value.kind,
    name: value.name,
    payoff: value.kind === 'terminal' ? { value: value.payoff, context } : null,
    branches:
      value.kind === 'terminal'
        ? []
        : value.branches.map((b) => ({
            label: b.label,
            probability: value.kind === 'chance' ? b.probability : null,
            node: toTree(b.node, context),
          })),
  };
}

export function toSpecification(draft: Draft): Spec {
  const context: Units = {
    unit: draft.unit,
    currency: draft.unit === 'currency' ? draft.currency.trim() : null,
    horizon_months: integer(draft.horizon, 'Time horizon'),
  };
  if (draft.engine === 'weighted')
    return {
      engine: 'weighted',
      context,
      criteria: draft.criteria,
      options: draft.options,
      normalize_weights: draft.normalize,
    };
  if (draft.engine === 'decision_tree')
    return {
      engine: 'decision_tree',
      context,
      root: toTree(draft.root, context),
    };
  if (draft.engine === 'monte_carlo')
    return {
      engine: 'monte_carlo',
      context,
      model: 'independent_sum',
      samples: integer(draft.samples, 'Samples'),
      seed: integer(draft.seed, 'Seed'),
      variables: draft.variables.map((v) => ({
        name: v.name,
        distribution: v.distribution,
        low: { value: v.low, context },
        high: { value: v.high, context },
        mode:
          v.distribution === 'triangular' ? { value: v.mode, context } : null,
        probability: v.distribution === 'bernoulli' ? v.probability : null,
        coefficient: v.coefficient,
      })),
    };
  return {
    engine: 'bayesian',
    context,
    model: draft.bayes,
    prior: draft.bayes === 'binary_likelihood' ? draft.prior : null,
    likelihood_if_true:
      draft.bayes === 'binary_likelihood' ? draft.trueLikelihood : null,
    likelihood_if_false:
      draft.bayes === 'binary_likelihood' ? draft.falseLikelihood : null,
    alpha: draft.bayes === 'beta_binomial' ? draft.alpha : null,
    beta: draft.bayes === 'beta_binomial' ? draft.beta : null,
    successes:
      draft.bayes === 'beta_binomial'
        ? integer(draft.successes, 'Successes')
        : null,
    trials:
      draft.bayes === 'beta_binomial' ? integer(draft.trials, 'Trials') : null,
  };
}

export function fictionalExample(engine: Spec['engine']): Spec {
  const context: Units = {
    unit:
      engine === 'weighted'
        ? 'score'
        : engine === 'bayesian'
          ? 'probability'
          : 'currency',
    currency: engine === 'weighted' || engine === 'bayesian' ? null : 'USD',
    horizon_months: 12,
  };
  if (engine === 'weighted')
    return {
      engine,
      context,
      criteria: [
        { name: 'Value', weight: '0.6' },
        { name: 'Ease', weight: '0.4' },
      ],
      options: [
        { name: 'A', scores: ['80', '50'] },
        { name: 'B', scores: ['60', '90'] },
      ],
      normalize_weights: false,
    };
  if (engine === 'bayesian')
    return {
      engine,
      context,
      model: 'binary_likelihood',
      prior: '0.2',
      likelihood_if_true: '0.8',
      likelihood_if_false: '0.1',
      alpha: null,
      beta: null,
      successes: null,
      trials: null,
    };
  if (engine === 'monte_carlo')
    return {
      engine,
      context,
      model: 'independent_sum',
      samples: 1000,
      seed: 42,
      variables: [
        {
          name: 'Return',
          distribution: 'uniform',
          low: { value: '0', context },
          high: { value: '100', context },
          mode: null,
          probability: null,
          coefficient: '1',
        },
      ],
    };
  const leaf = (name: string, value: string): DecisionNode => ({
    kind: 'terminal',
    name,
    payoff: { value, context },
    branches: [],
  });
  return {
    engine,
    context,
    root: {
      kind: 'decision',
      name: 'Choice',
      payoff: null,
      branches: [
        {
          label: 'Risky',
          probability: null,
          node: {
            kind: 'chance',
            name: 'Outcome',
            payoff: null,
            branches: [
              {
                label: 'High',
                probability: '0.25',
                node: leaf('High payoff', '100'),
              },
              { label: 'Low', probability: '0.75', node: leaf('Loss', '-20') },
            ],
          },
        },
        { label: 'Safe', probability: null, node: leaf('Safe payoff', '15') },
      ],
    },
  };
}

function Value({
  label,
  value,
  onChange,
  numeric = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        required
        value={value}
        maxLength={numeric ? 28 : 500}
        inputMode={numeric ? 'decimal' : 'text'}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function TreeEditor({
  value,
  set,
  path = 'Root',
  depth = 1,
}: {
  value: TreeDraft;
  set: (value: TreeDraft) => void;
  path?: string;
  depth?: number;
}) {
  return (
    <fieldset>
      <legend>{path}</legend>
      <label>
        {path} node type
        <select
          value={value.kind}
          onChange={(e) => set(node(e.target.value as TreeDraft['kind']))}
        >
          <option value="decision">Decision: choose the largest EMV</option>
          <option value="chance">Chance: explicit probabilities</option>
          <option value="terminal">Terminal: net payoff</option>
        </select>
      </label>
      <Value
        label={`${path} node name`}
        value={value.name}
        onChange={(name) => set({ ...value, name })}
      />
      {value.kind === 'terminal' ? (
        <Value
          numeric
          label={`${path} net payoff`}
          value={value.payoff}
          onChange={(payoff) => set({ ...value, payoff })}
        />
      ) : (
        <>
          {value.branches.map((b, i) => (
            <div key={i}>
              <Value
                label={`${path} branch ${i + 1} label`}
                value={b.label}
                onChange={(label) =>
                  set({
                    ...value,
                    branches: value.branches.map((x, j) =>
                      j === i ? { ...x, label } : x,
                    ),
                  })
                }
              />
              {value.kind === 'chance' && (
                <Value
                  numeric
                  label={`${path} branch ${i + 1} probability (0–1)`}
                  value={b.probability}
                  onChange={(probability) =>
                    set({
                      ...value,
                      branches: value.branches.map((x, j) =>
                        j === i ? { ...x, probability } : x,
                      ),
                    })
                  }
                />
              )}
              {depth < 8 ? (
                <TreeEditor
                  value={b.node}
                  path={`${path} / ${i + 1}`}
                  depth={depth + 1}
                  set={(child) =>
                    set({
                      ...value,
                      branches: value.branches.map((x, j) =>
                        j === i ? { ...x, node: child } : x,
                      ),
                    })
                  }
                />
              ) : (
                <p>
                  Depth limit reached. Use terminal children or a shallower
                  tree.
                </p>
              )}
              {value.branches.length > 2 && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    set({
                      ...value,
                      branches: value.branches.filter((_, j) => i !== j),
                    })
                  }
                >
                  Remove {path} branch {i + 1}
                </button>
              )}
            </div>
          ))}
          {value.branches.length < 8 && (
            <button
              type="button"
              className="secondary"
              onClick={() =>
                set({
                  ...value,
                  branches: [
                    ...value.branches,
                    { label: '', probability: '', node: terminal() },
                  ],
                })
              }
            >
              Add {path} branch
            </button>
          )}
        </>
      )}
    </fieldset>
  );
}

const applicability: Record<Spec['engine'], ReactNode> = {
  weighted:
    'Compare explicit preference ratings on a common 0–100 benefit scale. Scores and weights are not probabilities. Supply at least two options.',
  decision_tree:
    'Use comparable net payoffs in one currency/time horizon. Chance probabilities must sum exactly to 1. Decision nodes choose risk-neutral EMV; no discounting or exchange conversion is performed.',
  monte_carlo:
    'Model an independent additive sum only. Explicit distributions, coefficients, seed and sample count are required. Percentiles describe this supplied model, not real-world confidence.',
  bayesian:
    'Use either an exhaustive binary hypothesis with explicit likelihoods, or exchangeable Bernoulli trials with an explicit beta prior. No prior, likelihood or observed count is inferred.',
};

export function QuantitativeEditor({
  workspace,
  initial,
  onSave,
}: {
  workspace: Workspace;
  initial?: QuantInputData;
  onSave: (
    data: QuantInputData,
    reason: string,
    signal: AbortSignal,
  ) => Promise<void>;
}) {
  const [draft, setDraft] = useState(() =>
    initial
      ? fromSpec(initial.specification)
      : blank('weighted', workspace.case.options),
  );
  const [title, setTitle] = useState(initial?.title ?? '');
  const [statement, setStatement] = useState(
    initial?.assumption_statement ?? '',
  );
  const [ack, setAck] = useState(false);
  const [access, setAccess] = useState<'internal' | 'restricted'>(
    initial?.access_class ?? 'internal',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submission = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      submission.current?.abort();
      submission.current = null;
    },
    [],
  );
  function changeEngine(engine: Spec['engine']) {
    submission.current?.abort();
    submission.current = null;
    setError('');
    setBusy(false);
    setDraft(blank(engine, workspace.case.options));
  }
  const patch = (change: Partial<Draft>) => setDraft({ ...draft, ...change });
  return (
    <form
      className="case-form quant-form"
      aria-label={
        initial ? 'Revise quantitative inputs' : 'Prepare quantitative inputs'
      }
      onSubmit={async (e) => {
        e.preventDefault();
        if (submission.current) return;
        const controller = new AbortController();
        submission.current = controller;
        setError('');
        setBusy(true);
        const data = new FormData(e.currentTarget);
        try {
          await onSave(
            {
              title,
              assumption_statement: statement,
              assumptions_acknowledged: true,
              access_class: access,
              specification: toSpecification(draft),
              evidence: readEvidenceSelection(
                data,
                workspace.memory,
                initial?.evidence ?? [],
              ),
            },
            String(data.get('reason') ?? ''),
            controller.signal,
          );
        } catch (cause) {
          if (!controller.signal.aborted)
            setError(
              cause instanceof Error
                ? cause.message
                : 'Inputs could not be saved.',
            );
        } finally {
          if (submission.current === controller) {
            submission.current = null;
            setBusy(false);
          }
        }
      }}
    >
      <fieldset>
        <legend>
          {initial ? 'New input revision' : 'Explicit quantitative assumptions'}
        </legend>
        <Value label="Scenario title" value={title} onChange={setTitle} />
        <label>
          Engine
          <select
            value={draft.engine}
            onChange={(e) => changeEngine(e.target.value as Spec['engine'])}
          >
            <option value="weighted">Weighted option comparison</option>
            <option value="decision_tree">EMV and decision tree</option>
            <option value="monte_carlo">Seeded Monte Carlo</option>
            <option value="bayesian">Bayesian update</option>
          </select>
        </label>
        <p className="hint">{applicability[draft.engine]}</p>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setDraft(fromSpec(fictionalExample(draft.engine)));
            if (!title) setTitle(`Fictional ${draft.engine} example`);
            setStatement(
              'All values in this worked example are fictional illustrative assumptions.',
            );
          }}
        >
          Use fictional worked example
        </button>
        <label>
          Output units
          <select
            value={draft.unit}
            disabled={draft.engine !== 'monte_carlo'}
            onChange={(e) => patch({ unit: e.target.value as Units['unit'] })}
          >
            <option
              value={
                draft.engine === 'weighted'
                  ? 'score'
                  : draft.engine === 'bayesian'
                    ? 'probability'
                    : 'currency'
              }
            >
              {draft.engine === 'weighted'
                ? 'Preference score'
                : draft.engine === 'bayesian'
                  ? 'Conditional probability'
                  : 'Currency'}
            </option>
            {draft.engine === 'monte_carlo' && (
              <option value="count">Count</option>
            )}
          </select>
        </label>
        {draft.unit === 'currency' && (
          <Value
            label="Currency code (three uppercase letters)"
            value={draft.currency}
            onChange={(currency) => patch({ currency })}
          />
        )}
        <Value
          numeric
          label="Time horizon (months)"
          value={draft.horizon}
          onChange={(horizon) => patch({ horizon })}
        />
        {draft.engine === 'weighted' && (
          <>
            {draft.criteria.map((c, i) => (
              <fieldset key={i}>
                <legend>Criterion {i + 1}</legend>
                <Value
                  label={`Criterion ${i + 1} name`}
                  value={c.name}
                  onChange={(name) =>
                    patch({
                      criteria: draft.criteria.map((x, j) =>
                        j === i ? { ...x, name } : x,
                      ),
                    })
                  }
                />
                <Value
                  numeric
                  label={`Criterion ${i + 1} weight (0–1)`}
                  value={c.weight}
                  onChange={(weight) =>
                    patch({
                      criteria: draft.criteria.map((x, j) =>
                        j === i ? { ...x, weight } : x,
                      ),
                    })
                  }
                />
                {draft.criteria.length > 1 && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() =>
                      patch({
                        criteria: draft.criteria.filter((_, j) => j !== i),
                        options: draft.options.map((o) => ({
                          ...o,
                          scores: o.scores.filter((_, j) => j !== i),
                        })),
                      })
                    }
                  >
                    Remove criterion {i + 1}
                  </button>
                )}
              </fieldset>
            ))}
            {draft.criteria.length < 20 && (
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  patch({
                    criteria: [...draft.criteria, { name: '', weight: '' }],
                    options: draft.options.map((o) => ({
                      ...o,
                      scores: [...o.scores, ''],
                    })),
                  })
                }
              >
                Add criterion
              </button>
            )}
            <label className="check-label">
              <input
                type="checkbox"
                checked={draft.normalize}
                onChange={(e) => patch({ normalize: e.target.checked })}
              />
              Explicitly normalize weights by their positive sum
            </label>
            {draft.options.map((o, i) => (
              <fieldset key={i}>
                <legend>Option {i + 1}</legend>
                <Value
                  label={`Option ${i + 1} name`}
                  value={o.name}
                  onChange={(name) =>
                    patch({
                      options: draft.options.map((x, j) =>
                        j === i ? { ...x, name } : x,
                      ),
                    })
                  }
                />
                {draft.criteria.map((c, j) => (
                  <Value
                    key={j}
                    numeric
                    label={`Score ${o.name || i + 1} / ${c.name || j + 1} (0–100)`}
                    value={o.scores[j]}
                    onChange={(value) =>
                      patch({
                        options: draft.options.map((x, k) =>
                          k === i
                            ? {
                                ...x,
                                scores: x.scores.map((s, n) =>
                                  n === j ? value : s,
                                ),
                              }
                            : x,
                        ),
                      })
                    }
                  />
                ))}
                {draft.options.length > 2 && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() =>
                      patch({
                        options: draft.options.filter((_, j) => i !== j),
                      })
                    }
                  >
                    Remove option {i + 1}
                  </button>
                )}
              </fieldset>
            ))}
            {draft.options.length < 20 && (
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  patch({
                    options: [
                      ...draft.options,
                      { name: '', scores: draft.criteria.map(() => '') },
                    ],
                  })
                }
              >
                Add option
              </button>
            )}
          </>
        )}
        {draft.engine === 'decision_tree' && (
          <TreeEditor value={draft.root} set={(root) => patch({ root })} />
        )}
        {draft.engine === 'monte_carlo' && (
          <>
            <p className="hint">
              Independent sum of coefficient × variable. Maximum 20,000 samples
              and 100,000 total variable draws.
            </p>
            <Value
              numeric
              label="Sample count (100–20000)"
              value={draft.samples}
              onChange={(samples) => patch({ samples })}
            />
            <Value
              numeric
              label="Seed (0–4294967295)"
              value={draft.seed}
              onChange={(seed) => patch({ seed })}
            />
            {draft.variables.map((v, i) => {
              const edit = (change: Partial<VariableDraft>) =>
                patch({
                  variables: draft.variables.map((x, j) =>
                    i === j ? { ...x, ...change } : x,
                  ),
                });
              return (
                <fieldset key={i}>
                  <legend>Variable {i + 1}</legend>
                  <Value
                    label={`Variable ${i + 1} name`}
                    value={v.name}
                    onChange={(name) => edit({ name })}
                  />
                  <label>
                    Variable {i + 1} distribution
                    <select
                      value={v.distribution}
                      onChange={(e) =>
                        edit({
                          distribution: e.target
                            .value as VariableDraft['distribution'],
                        })
                      }
                    >
                      <option value="uniform">Uniform</option>
                      <option value="triangular">Triangular</option>
                      <option value="bernoulli">
                        Two outcomes (Bernoulli)
                      </option>
                    </select>
                  </label>
                  {(['low', 'high', 'coefficient'] as const).map((field) => (
                    <Value
                      key={field}
                      numeric
                      label={`Variable ${i + 1} ${field}`}
                      value={v[field]}
                      onChange={(value) => edit({ [field]: value })}
                    />
                  ))}
                  {v.distribution === 'triangular' && (
                    <Value
                      numeric
                      label={`Variable ${i + 1} mode`}
                      value={v.mode}
                      onChange={(mode) => edit({ mode })}
                    />
                  )}
                  {v.distribution === 'bernoulli' && (
                    <Value
                      numeric
                      label={`Variable ${i + 1} high-outcome probability (0–1)`}
                      value={v.probability}
                      onChange={(probability) => edit({ probability })}
                    />
                  )}
                  {draft.variables.length > 1 && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        patch({
                          variables: draft.variables.filter((_, j) => j !== i),
                        })
                      }
                    >
                      Remove variable {i + 1}
                    </button>
                  )}
                </fieldset>
              );
            })}
            {draft.variables.length < 20 && (
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  patch({ variables: [...draft.variables, variable()] })
                }
              >
                Add variable
              </button>
            )}
          </>
        )}
        {draft.engine === 'bayesian' && (
          <>
            <label>
              Bayesian model
              <select
                value={draft.bayes}
                onChange={(e) =>
                  patch({ bayes: e.target.value as Draft['bayes'] })
                }
              >
                <option value="binary_likelihood">
                  Binary hypothesis and observed event
                </option>
                <option value="beta_binomial">
                  Beta prior and Bernoulli counts
                </option>
              </select>
            </label>
            {(draft.bayes === 'binary_likelihood'
              ? [
                  ['prior', 'Prior probability'],
                  ['trueLikelihood', 'Event likelihood if hypothesis true'],
                  ['falseLikelihood', 'Event likelihood if hypothesis false'],
                ]
              : [
                  ['alpha', 'Prior alpha'],
                  ['beta', 'Prior beta'],
                  ['successes', 'Observed successes'],
                  ['trials', 'Observed trials'],
                ]
            ).map(([field, label]) => (
              <Value
                key={field}
                numeric
                label={label}
                value={draft[field as 'prior']}
                onChange={(value) => patch({ [field]: value })}
              />
            ))}
          </>
        )}
        <Value
          label="Assumption statement and applicability basis"
          value={statement}
          onChange={setStatement}
        />
        <EvidencePicker
          memory={workspace.memory}
          selected={initial?.evidence ?? []}
          onChange={initial ? () => undefined : undefined}
        />
        <label>
          Input access
          <select
            disabled={!!initial}
            value={access}
            onChange={(e) => setAccess(e.target.value as typeof access)}
          >
            <option value="internal">All permitted case roles</option>
            <option value="restricted">
              Analyst, steward and auditor only
            </option>
          </select>
        </label>
        {initial && (
          <label>
            Input revision reason
            <input required name="reason" maxLength={500} />
          </label>
        )}
        <label className="check-label">
          <input
            type="checkbox"
            required
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
          />
          I explicitly supply these illustrative assumptions; a calculation does
          not establish real-world facts.
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button disabled={busy} type="submit">
          {busy
            ? 'Saving inputs…'
            : initial
              ? 'Save new input revision'
              : 'Save versioned inputs'}
        </button>
      </fieldset>
    </form>
  );
}

export function parameterRows(spec: Spec): [string, string][] {
  const rows: [string, string][] = [
    ['Units', spec.context.unit],
    ['Currency', spec.context.currency ?? 'Not applicable'],
    ['Time horizon (months)', String(spec.context.horizon_months)],
  ];
  if (spec.engine === 'weighted') {
    spec.criteria.forEach((c) => rows.push([`Weight / ${c.name}`, c.weight]));
    spec.options.forEach((o) =>
      o.scores.forEach((s, i) =>
        rows.push([`Score / ${o.name} / ${spec.criteria[i].name}`, s]),
      ),
    );
    rows.push([
      'Explicit normalization',
      String(spec.normalize_weights ?? false),
    ]);
  } else if (spec.engine === 'decision_tree') {
    const walk = (n: DecisionNode, path: string) => {
      rows.push([`${path} / ${n.name}`, n.kind]);
      if (n.payoff)
        rows.push([
          `${path} net payoff`,
          `${n.payoff.value} ${n.payoff.context.currency} / ${n.payoff.context.horizon_months} months`,
        ]);
      (n.branches ?? []).forEach((b) => {
        if (b.probability !== null && b.probability !== undefined)
          rows.push([`${path} / ${b.label} probability`, b.probability]);
        walk(b.node, `${path} / ${b.label}`);
      });
    };
    walk(spec.root, 'Root');
  } else if (spec.engine === 'monte_carlo') {
    rows.push(
      ['Model', spec.model],
      ['Samples', String(spec.samples)],
      ['Seed', String(spec.seed)],
    );
    spec.variables.forEach((v) => {
      rows.push(
        [`${v.name} distribution`, v.distribution],
        [`${v.name} low`, v.low.value],
        [`${v.name} high`, v.high.value],
        [`${v.name} coefficient`, v.coefficient],
      );
      if (v.mode) rows.push([`${v.name} mode`, v.mode.value]);
      if (v.probability !== null && v.probability !== undefined)
        rows.push([`${v.name} high-outcome probability`, v.probability]);
    });
  } else {
    rows.push(['Bayesian model', spec.model]);
    (
      [
        'prior',
        'likelihood_if_true',
        'likelihood_if_false',
        'alpha',
        'beta',
        'successes',
        'trials',
      ] as const
    ).forEach((field) => {
      if (spec[field] !== null && spec[field] !== undefined)
        rows.push([field.replaceAll('_', ' '), String(spec[field])]);
    });
  }
  return rows;
}
