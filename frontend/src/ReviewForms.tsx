import { useState } from 'react';
import type { components } from './api.generated';
import type {
  Milestone,
  PlanResource,
  PlanRisk,
  RoadmapData,
} from './review-api';

type Cost = components['schemas']['MitigationCost'];
type Acceptance = components['schemas']['Acceptance'];
const emptyRisk = (): PlanRisk => ({
  feasibility: 'unknown',
  label: 'explicit_user_risk_assessment_not_verified_fact',
});
export const nullable = (value: string) => (value.length ? value : null);
export const localDate = (value: string | null | undefined) => {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
};
export const dateValue = (value: string) =>
  value ? new Date(value).toISOString() : '';
const timezone = (value: string) => {
  if (!value) return null;
  const offset = -new Date(value).getTimezoneOffset();
  return offset === 0
    ? 'UTC'
    : `UTC${offset < 0 ? '-' : '+'}${String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0')}:${String(Math.abs(offset) % 60).padStart(2, '0')}`;
};

export function TextField({
  label,
  value,
  set,
  required = false,
  multiline = false,
}: {
  label: string;
  value?: string | null;
  set: (value: string) => void;
  required?: boolean;
  multiline?: boolean;
}) {
  return (
    <label>
      {label}
      {multiline ? (
        <textarea
          value={value ?? ''}
          onChange={(e) => set(e.target.value)}
          maxLength={500}
          required={required}
        />
      ) : (
        <input
          value={value ?? ''}
          onChange={(e) => set(e.target.value)}
          maxLength={500}
          required={required}
        />
      )}
    </label>
  );
}
export function DateField({
  label,
  value,
  set,
  required = false,
}: {
  label: string;
  value?: string | null;
  set: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        type="datetime-local"
        step="1"
        value={localDate(value)}
        onChange={(e) => set(dateValue(e.target.value))}
        required={required}
      />
    </label>
  );
}
export function ResourceEditor({
  label,
  rows,
  set,
}: {
  label: string;
  rows: PlanResource[];
  set: (rows: PlanResource[]) => void;
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <p>
        Explicit allocations over the named horizon. No unit conversion or
        automatic reuse of capacity.
      </p>
      {rows.map((r, i) => (
        <fieldset key={i}>
          <legend>Resource {i + 1}</legend>
          <TextField
            label="Resource name"
            value={r.name}
            set={(name) =>
              set(rows.map((x, n) => (n === i ? { ...r, name } : x)))
            }
          />
          <TextField
            label="Quantity (blank means unknown)"
            value={r.quantity}
            set={(quantity) =>
              set(
                rows.map((x, n) =>
                  n === i ? { ...r, quantity: nullable(quantity) } : x,
                ),
              )
            }
          />
          <label>
            Resource unit
            <select
              value={r.unit}
              onChange={(e) =>
                set(
                  rows.map((x, n) =>
                    n === i
                      ? {
                          ...r,
                          unit: e.target.value as PlanResource['unit'],
                          currency: e.target.value === 'currency' ? '' : null,
                        }
                      : x,
                  ),
                )
              }
            >
              <option value="hours">Hours</option>
              <option value="people">People allocations</option>
              <option value="items">Items</option>
              <option value="currency">Currency</option>
            </select>
          </label>
          {r.unit === 'currency' && (
            <TextField
              label="Resource currency (three uppercase letters)"
              value={r.currency}
              set={(currency) =>
                set(rows.map((x, n) => (n === i ? { ...r, currency } : x)))
              }
            />
          )}
          <label>
            Resource horizon (months)
            <input
              type="number"
              min="1"
              max="1200"
              value={r.horizon_months || ''}
              onChange={(e) =>
                set(
                  rows.map((x, n) =>
                    n === i
                      ? { ...r, horizon_months: Number(e.target.value) }
                      : x,
                  ),
                )
              }
            />
          </label>
          <button
            type="button"
            className="secondary"
            onClick={() => set(rows.filter((_, n) => n !== i))}
          >
            Remove resource {i + 1}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        disabled={rows.length >= 12}
        onClick={() =>
          set([
            ...rows,
            {
              name: '',
              quantity: null,
              unit: 'hours',
              currency: null,
              horizon_months: 0,
            },
          ])
        }
      >
        Add resource
      </button>
    </fieldset>
  );
}

export function CostEditor({
  label,
  value,
  set,
}: {
  label: string;
  value?: Cost | null;
  set: (value: Cost | null) => void;
}) {
  const status = value?.status ?? 'not_estimable';
  const put = (patch: Partial<Cost>) =>
    set({
      ...value,
      ...patch,
      explanation: patch.explanation ?? value?.explanation ?? '',
      status: patch.status ?? value?.status ?? 'not_estimable',
      label: 'explicit_user_assumption',
    });
  return (
    <fieldset>
      <legend>{label}</legend>
      <label>
        Cost status
        <select
          value={status}
          onChange={(e) =>
            put({
              status: e.target.value as Cost['status'],
              value: null,
              context:
                e.target.value === 'user_estimate'
                  ? { unit: 'currency', currency: '', horizon_months: 0 }
                  : null,
            })
          }
        >
          <option value="not_estimable">
            Unknown / not estimable (blocks approval)
          </option>
          <option value="user_estimate">Explicit user estimate</option>
        </select>
      </label>
      {status === 'user_estimate' && (
        <>
          <TextField
            label="Mitigation amount"
            value={value?.value}
            set={(amount) => put({ value: nullable(amount) })}
          />
          <TextField
            label="Mitigation currency"
            value={value?.context?.currency}
            set={(currency) =>
              put({
                context: {
                  unit: 'currency',
                  horizon_months: value?.context?.horizon_months ?? 0,
                  currency,
                },
              })
            }
          />
          <label>
            Mitigation horizon (months)
            <input
              type="number"
              min="1"
              max="1200"
              value={value?.context?.horizon_months || ''}
              onChange={(e) =>
                put({
                  context: {
                    unit: 'currency',
                    currency: value?.context?.currency ?? '',
                    horizon_months: Number(e.target.value),
                  },
                })
              }
            />
          </label>
        </>
      )}
      <TextField
        label="Cost estimate / missing-input explanation"
        value={value?.explanation}
        set={(explanation) =>
          explanation || status === 'user_estimate'
            ? put({ explanation })
            : set(null)
        }
      />
    </fieldset>
  );
}

const riskFields = [
  ['feasibility_reason', 'Feasibility rationale'],
  ['resources', 'Resource assessment'],
  ['dependencies', 'Dependency assessment'],
  ['qualitative_risks', 'Qualitative risks'],
  ['mitigation', 'Mitigation'],
  ['residual_risks', 'Residual risks'],
  ['timing', 'Timing assessment'],
  ['uncertainty', 'Uncertainty'],
  ['added_risks', 'Added risks (or explicit none identified)'],
  ['removed_risks', 'Removed risks (or explicit none asserted)'],
] as const;
export function RiskEditor({
  risk,
  set,
}: {
  risk: PlanRisk;
  set: (risk: PlanRisk) => void;
}) {
  return (
    <fieldset>
      <legend>Overall risk reassessment</legend>
      <p>
        Structured user judgments, not facts or simulated professional advice.
        Blank fields are explicit unknowns and prevent approval.
      </p>
      <label>
        Overall feasibility
        <select
          value={risk.feasibility ?? 'unknown'}
          onChange={(e) =>
            set({
              ...risk,
              feasibility: e.target.value as PlanRisk['feasibility'],
            })
          }
        >
          <option value="unknown">Unknown</option>
          <option value="conditional">Conditional</option>
          <option value="feasible">Feasible (user assessment)</option>
          <option value="infeasible">Infeasible</option>
        </select>
      </label>
      {riskFields.map(([key, label]) => (
        <TextField
          key={key}
          label={label}
          value={risk[key]}
          set={(v) => set({ ...risk, [key]: nullable(v) })}
        />
      ))}
      <CostEditor
        label="Overall mitigation cost"
        value={risk.mitigation_cost}
        set={(mitigation_cost) => set({ ...risk, mitigation_cost })}
      />
    </fieldset>
  );
}
const stageFields = [
  ['owner', 'Named accountable owner'],
  ['deliverable', 'Specific deliverable'],
  ['feasibility_reason', 'Stage feasibility rationale'],
  ['relevance', 'Relevance to the selected objective'],
  ['stage_risks', 'Stage risks'],
  ['mitigation', 'Stage mitigation'],
  ['residual_risks', 'Stage residual risks'],
  ['warning_indicators', 'Warning indicators'],
  ['proceed_when', 'Proceed criteria'],
  ['hold_when', 'Hold criteria'],
  ['revise_when', 'Revise criteria'],
  ['stop_when', 'Stop criteria'],
] as const;
const acceptanceFields = [
  ['metric', 'Acceptance metric'],
  ['method', 'Acceptance method'],
  ['threshold', 'Acceptance threshold'],
  ['unit', 'Acceptance unit'],
] as const;

function MilestoneEditor({
  m,
  index,
  set,
  remove,
}: {
  m: Milestone;
  index: number;
  set: (value: Milestone) => void;
  remove: () => void;
}) {
  return (
    <fieldset>
      <legend>Milestone {index + 1}</legend>
      <TextField
        label="Milestone identifier"
        value={m.key}
        set={(key) => set({ ...m, key })}
      />
      {stageFields.map(([key, label]) => (
        <TextField
          key={key}
          label={label}
          value={m[key]}
          set={(value) => set({ ...m, [key]: nullable(value) })}
        />
      ))}
      <label>
        Stage feasibility
        <select
          value={m.feasibility ?? 'unknown'}
          onChange={(e) =>
            set({
              ...m,
              feasibility: e.target.value as Milestone['feasibility'],
            })
          }
        >
          <option value="unknown">Unknown</option>
          <option value="conditional">Conditional</option>
          <option value="feasible">Feasible (user assessment)</option>
          <option value="infeasible">Infeasible</option>
        </select>
      </label>
      <fieldset>
        <legend>Measurable acceptance</legend>
        {acceptanceFields.map(([key, label]) => (
          <TextField
            key={key}
            label={label}
            value={m.acceptance?.[key]}
            set={(value) =>
              set({
                ...m,
                acceptance: {
                  ...m.acceptance,
                  [key]: nullable(value),
                  comparator: m.acceptance?.comparator ?? 'at_least',
                },
              })
            }
          />
        ))}
        <label>
          Acceptance comparison
          <select
            value={m.acceptance?.comparator ?? 'at_least'}
            onChange={(e) =>
              set({
                ...m,
                acceptance: {
                  ...m.acceptance,
                  comparator: e.target.value as Acceptance['comparator'],
                },
              })
            }
          >
            <option value="at_least">At least</option>
            <option value="at_most">At most</option>
            <option value="exactly">Exactly</option>
          </select>
        </label>
      </fieldset>
      <DateField
        label="Milestone starts (local)"
        value={m.start_at}
        set={(start_at) => set({ ...m, start_at: nullable(start_at) })}
      />
      <DateField
        label="Milestone deadline (local)"
        value={m.deadline}
        set={(deadline) =>
          set({
            ...m,
            deadline: nullable(deadline),
            timezone: timezone(deadline),
          })
        }
      />
      <label>
        Recorded deadline timezone
        <input readOnly value={m.timezone ?? ''} />
      </label>
      <TextField
        label="Prerequisite milestone identifiers (one per line)"
        multiline
        value={(m.dependencies ?? []).join('\n')}
        set={(value) =>
          set({
            ...m,
            dependencies: value
              .split('\n')
              .map((x) => x.trim())
              .filter(Boolean),
          })
        }
      />
      <ResourceEditor
        label="Required milestone resources"
        rows={m.resources ?? []}
        set={(resources) => set({ ...m, resources })}
      />
      <CostEditor
        label="Stage mitigation cost"
        value={m.mitigation_cost}
        set={(mitigation_cost) => set({ ...m, mitigation_cost })}
      />
      <button type="button" className="secondary" onClick={remove}>
        Remove milestone {index + 1}
      </button>
    </fieldset>
  );
}

export function RoadmapEditor({
  initial,
  busy,
  amend,
  onSave,
}: {
  initial?: RoadmapData;
  busy: boolean;
  amend: boolean;
  onSave: (data: RoadmapData, reason: string) => Promise<void>;
}) {
  const [data, setData] = useState<RoadmapData>(
    initial ?? {
      title: '',
      resources: [],
      risk: emptyRisk(),
      milestones: [],
      review_at: '',
      acknowledged_illustrative: true,
    },
  );
  const [reason, setReason] = useState('');
  const [ack, setAck] = useState(false);
  const milestones = data.milestones ?? [];
  return (
    <form
      aria-label={amend ? 'Amend roadmap' : 'Draft SMART roadmap'}
      onSubmit={(e) => {
        e.preventDefault();
        if (ack) void onSave(data, reason);
      }}
    >
      <h3>
        {amend ? 'Amend as a new roadmap revision' : 'Draft a SMART roadmap'}
      </h3>
      <p>
        Unknown details may be saved as a draft. They cannot be approved. Exact
        selection and evidence versions remain fixed; edits never change the
        option or execute work.
      </p>
      <fieldset disabled={busy}>
        <TextField
          label="Roadmap title"
          value={data.title}
          set={(title) => setData({ ...data, title })}
          required
        />
        <DateField
          label="Roadmap review date (local)"
          value={data.review_at}
          set={(review_at) => setData({ ...data, review_at })}
          required
        />
        <ResourceEditor
          label="Available plan resources"
          rows={data.resources ?? []}
          set={(resources) => setData({ ...data, resources })}
        />
        <RiskEditor
          risk={data.risk ?? emptyRisk()}
          set={(risk) => setData({ ...data, risk })}
        />
        {milestones.map((m, i) => (
          <MilestoneEditor
            key={i}
            m={m}
            index={i}
            set={(v) =>
              setData({
                ...data,
                milestones: milestones.map((x, n) => (n === i ? v : x)),
              })
            }
            remove={() =>
              setData({
                ...data,
                milestones: milestones.filter((_, n) => n !== i),
              })
            }
          />
        ))}
        <button
          type="button"
          disabled={milestones.length >= 20}
          onClick={() =>
            setData({
              ...data,
              milestones: [
                ...milestones,
                {
                  key: `stage-${milestones.length + 1}`,
                  resources: [],
                  dependencies: [],
                  feasibility: 'unknown',
                  acceptance: { comparator: 'at_least' },
                },
              ],
            })
          }
        >
          Add milestone
        </button>
        <TextField
          label="Roadmap save reason"
          value={reason}
          set={setReason}
          required
        />
        <label>
          <input
            type="checkbox"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
            required
          />
          I acknowledge these are explicit fictional user assessments, not
          verified facts.
        </label>
        <button type="submit">
          {amend ? 'Save amended draft' : 'Save roadmap draft'}
        </button>
      </fieldset>
    </form>
  );
}
