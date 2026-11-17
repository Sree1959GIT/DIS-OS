import type { components } from './api.generated';
import type { Plan } from './council-api';

export type Review = components['schemas']['AdaptiveReview'];
type Characteristics = components['schemas']['ReviewCharacteristics'];
export const defaultReview: Review = {
  depth: 'standard',
  rounds: 2,
  preparation_units: 768,
  risk_units: 1536,
  verification_units: 2560,
  attempt_timeout_ms: 1000,
  characteristics: {
    subject: 'Unknown business subject',
    impact: 'unknown',
    impact_reason: 'Impact has not been assessed',
    reversibility: 'unknown',
    uncertainty: 'unknown',
    preferences: 'No preference supplied',
    review_emphasis: 'balanced',
    time_cost_constraints: 'Provider duration and cost are unknown',
    domain_sme: 'unknown',
    adversarial: 'unknown',
    geopolitical: 'unknown',
    neutral_supplied_sources_only: true,
  },
  limits: {
    duration_ms: 10000,
    token_units: 32768,
    cost_microusd: 40000,
    concurrency: 2,
  },
};

export function ReviewControls({
  value,
  onChange,
  proposal = false,
}: {
  value: Review;
  onChange: (value: Review) => void;
  proposal?: boolean;
}) {
  const c = { ...defaultReview.characteristics, ...value.characteristics };
  function characteristic<K extends keyof Characteristics>(
    key: K,
    change: Characteristics[K],
  ) {
    onChange({ ...value, characteristics: { ...c, [key]: change } });
  }
  return (
    <fieldset>
      <legend>Review depth and routing assumptions</legend>
      <p>
        Correct unknowns before approval. These are user assessments, not
        inferred facts. Provider time and cost estimates: unknown. Usage
        allowances below are simulated limits.
      </p>
      <label>
        Review depth
        <select
          value={value.depth ?? 'standard'}
          onChange={(e) => {
            const depth = e.target.value as Review['depth'];
            onChange({
              ...value,
              depth,
              rounds: depth === 'quick' ? 1 : depth === 'deep' ? 3 : 2,
            });
          }}
        >
          <option value="quick">Quick assessment</option>
          <option value="standard">Standard review</option>
          <option value="deep">Deep review</option>
        </select>
      </label>
      <label>
        Actual review rounds
        <input
          type="number"
          min={1}
          max={value.depth === 'quick' ? 1 : value.depth === 'deep' ? 3 : 2}
          required
          value={value.rounds ?? 2}
          onChange={(e) =>
            onChange({ ...value, rounds: Number(e.target.value) })
          }
        />
      </label>
      <label>
        Business subject
        <input
          required
          maxLength={500}
          value={c.subject}
          onChange={(e) => characteristic('subject', e.target.value)}
        />
      </label>
      <label>
        Decision impact
        <select
          value={c.impact}
          onChange={(e) =>
            characteristic(
              'impact',
              e.target.value as Characteristics['impact'],
            )
          }
        >
          {['unknown', 'low', 'medium', 'high'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Impact rationale
        <input
          required
          maxLength={500}
          value={c.impact_reason}
          onChange={(e) => characteristic('impact_reason', e.target.value)}
        />
      </label>
      <label>
        Reversibility
        <select
          value={c.reversibility}
          onChange={(e) =>
            characteristic(
              'reversibility',
              e.target.value as Characteristics['reversibility'],
            )
          }
        >
          {[
            'unknown',
            'reversible',
            'partly_reversible',
            'hard_to_reverse',
          ].map((x) => (
            <option key={x} value={x}>
              {x.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
      </label>
      <label>
        Uncertainty level
        <select
          value={c.uncertainty}
          onChange={(e) =>
            characteristic(
              'uncertainty',
              e.target.value as Characteristics['uncertainty'],
            )
          }
        >
          {['unknown', 'low', 'medium', 'high'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Review emphasis
        <select
          value={c.review_emphasis ?? 'balanced'}
          onChange={(e) =>
            characteristic(
              'review_emphasis',
              e.target.value as Characteristics['review_emphasis'],
            )
          }
        >
          {['balanced', 'evidence', 'quantitative', 'risk'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Review preferences
        <input
          required
          maxLength={500}
          value={c.preferences}
          onChange={(e) => characteristic('preferences', e.target.value)}
        />
      </label>
      <label>
        Time and cost constraints
        <input
          required
          maxLength={500}
          value={c.time_cost_constraints}
          onChange={(e) =>
            characteristic('time_cost_constraints', e.target.value)
          }
        />
      </label>
      {(['domain_sme', 'adversarial', 'geopolitical'] as const).map((key) => (
        <label key={key}>
          {
            {
              domain_sme: 'Domain SME applicability',
              adversarial: 'Adversarial review applicability',
              geopolitical: 'Geopolitical review applicability',
            }[key]
          }
          <select
            value={c[key]}
            onChange={(e) =>
              characteristic(key, e.target.value as Characteristics[typeof key])
            }
          >
            <option value="unknown">
              Unknown — no automatic role inclusion
            </option>
            <option value="not_needed">Not needed</option>
            <option value="requested">
              Requested for this business decision
            </option>
          </select>
        </label>
      ))}
      <p>
        Optional specialists are simulated software, not qualified
        professionals. Geopolitical review uses neutral supplied-source business
        conditions only; interpretations are not source facts or legal
        applicability. No research, persuasion or external action.
      </p>
      {proposal && (
        <>
          <label>
            Per-attempt timeout allowance (ms)
            <input
              type="number"
              min={50}
              max={1000}
              value={value.attempt_timeout_ms ?? 1000}
              onChange={(e) =>
                onChange({
                  ...value,
                  attempt_timeout_ms: Number(e.target.value),
                })
              }
            />
          </label>
          {(
            ['preparation_units', 'risk_units', 'verification_units'] as const
          ).map((key) => (
            <label key={key}>
              {
                {
                  preparation_units: 'Preparation allowance per attempt',
                  risk_units: 'Risk allowance per attempt',
                  verification_units:
                    'Verifier and Advisor allowance per attempt',
                }[key]
              }
              <input
                type="number"
                required
                min={128}
                max={4096}
                value={value[key]}
                onChange={(e) =>
                  onChange({ ...value, [key]: Number(e.target.value) })
                }
              />
            </label>
          ))}
          <label>
            Whole-run deadline (ms)
            <input
              type="number"
              min={100}
              max={15000}
              required
              value={value.limits?.duration_ms ?? 10000}
              onChange={(e) =>
                onChange({
                  ...value,
                  limits: {
                    ...value.limits,
                    duration_ms: Number(e.target.value),
                  },
                })
              }
            />
          </label>
          <label>
            Whole-run simulated unit cap
            <input
              type="number"
              min={256}
              max={32768}
              required
              value={value.limits?.token_units ?? 32768}
              onChange={(e) =>
                onChange({
                  ...value,
                  limits: {
                    ...value.limits,
                    token_units: Number(e.target.value),
                  },
                })
              }
            />
          </label>
          <label>
            Whole-run simulated micro USD cap
            <input
              type="number"
              min={0}
              max={50000}
              required
              value={value.limits?.cost_microusd ?? 40000}
              onChange={(e) =>
                onChange({
                  ...value,
                  limits: {
                    ...value.limits,
                    cost_microusd: Number(e.target.value),
                  },
                })
              }
            />
          </label>
          <p>
            New adaptive proposals reserve zero automatic retries by default.
            Limits are not multiplied by depth. Infeasible schedules are
            rejected; changing roles, rounds or limits must be explicit.
          </p>
        </>
      )}
    </fieldset>
  );
}

export function Schedule({
  plan,
  label = 'Approved work schedule',
}: {
  plan: Plan;
  label?: string;
}) {
  if (!plan.adaptive || !plan.schedule)
    return (
      <p>
        Historical single-round registry {plan.registry_version} configuration.
      </p>
    );
  const s = plan.schedule;
  return (
    <section aria-label={label}>
      <h4>
        {plan.adaptive.depth} · {plan.adaptive.rounds} actual rounds
      </h4>
      <p>{s.definition}</p>
      <p>
        Suggested depth from explicit characteristics:{' '}
        {s.suggested_depth ?? 'unknown'}. Your selected depth remains{' '}
        {plan.adaptive.depth}; only you may amend and approve it.
      </p>
      <p>
        Provider duration estimate: unknown · provider cost estimate: unknown.
      </p>
      <p>
        Maximum attempts {s.maximum_attempts}; maximum audit-bound run events{' '}
        {s.maximum_events} / 128; reserved simulated units{' '}
        {s.maximum_simulated_units} / {plan.limits?.token_units}; simulated
        micro USD {s.maximum_simulated_cost_microusd} /{' '}
        {plan.limits?.cost_microusd}; scheduled timeout allowance{' '}
        {s.scheduled_timeout_ms} ms / whole-run {plan.limits?.duration_ms} ms.
        Global attempt concurrency remains two.
      </p>
      <ul>
        {s.routing_explanation.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
      <ol>
        {s.phases.map((p, i) => (
          <li key={i}>
            Round {p.round_number} · {p.phase.replaceAll('_', ' ')}:{' '}
            {p.specialists.join(', ')}
          </li>
        ))}
      </ol>
      <h4>Omissions and limits</h4>
      <ul>
        {s.omissions.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
      <p>
        Documentation Steward: deterministic assembly on explicit comparison
        save, not another provider call. All assessments remain illustrative; no
        professional judgment or semantic truth is established.
      </p>
    </section>
  );
}
