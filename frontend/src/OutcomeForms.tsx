import { useState } from 'react';
import type { components } from './api.generated';
import type { Forecast, ObservationData, Ref, ScoreRow } from './review-api';
import { DateField, TextField, nullable } from './ReviewForms';

type CheckinData = components['schemas']['CheckinData'];
type Roadmap = components['schemas']['RoadmapRecord'];
type ForecastData = components['schemas']['ForecastData'];
export function CheckinForm({
  plan,
  busy,
  onSave,
}: {
  plan: Roadmap;
  busy: boolean;
  onSave: (data: CheckinData, reason: string) => Promise<void>;
}) {
  const [milestone, setMilestone] = useState(''),
    [status, setStatus] = useState<CheckinData['status']>('in_progress'),
    [decision, setDecision] = useState<CheckinData['decision']>('hold');
  const [measurement, setMeasurement] = useState(''),
    [event, setEvent] = useState(''),
    [available, setAvailable] = useState(''),
    [note, setNote] = useState(''),
    [warnings, setWarnings] = useState(''),
    [deviations, setDeviations] = useState(''),
    [reason, setReason] = useState('');
  const target = plan.data.milestones?.find((m) => m.key === milestone);
  return (
    <form
      aria-label="Milestone check-in"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave(
          {
            milestone,
            status,
            decision,
            measurement: nullable(measurement),
            measurement_unit: measurement
              ? (target?.acceptance?.unit ?? null)
              : null,
            event_time: event,
            available_at: available,
            note,
            warnings,
            deviations,
            corrects: null,
          },
          reason,
        );
      }}
    >
      <h3>Record milestone progress — no external execution</h3>
      <fieldset disabled={busy}>
        <label>
          Approved milestone
          <select
            value={milestone}
            onChange={(e) => {
              setMilestone(e.target.value);
              setMeasurement('');
            }}
            required
          >
            <option value="">Choose the exact milestone</option>
            {plan.data.milestones?.map((m) => (
              <option key={m.key} value={m.key}>
                {m.key} · {m.deliverable}
              </option>
            ))}
          </select>
        </label>
        <label>
          Progress status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
          >
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed — threshold required</option>
            <option value="blocked">Blocked</option>
          </select>
        </label>
        <label>
          Explicit check-in decision
          <select
            value={decision}
            onChange={(e) => setDecision(e.target.value as typeof decision)}
          >
            <option value="hold">Hold</option>
            <option value="proceed">Proceed</option>
            <option value="revise">Revise</option>
            <option value="stop">Stop</option>
          </select>
        </label>
        {target && (
          <p>
            Acceptance: {target.acceptance?.metric}{' '}
            {target.acceptance?.comparator?.replaceAll('_', ' ')}{' '}
            {target.acceptance?.threshold} {target.acceptance?.unit}; method:{' '}
            {target.acceptance?.method}. Owner: {target.owner}. Recorded
            criteria: proceed {target.proceed_when}; hold {target.hold_when};
            revise {target.revise_when}; stop {target.stop_when}.
          </p>
        )}
        <TextField
          label="Measured acceptance value"
          value={measurement}
          set={setMeasurement}
          required={status === 'completed'}
        />
        <DateField
          label="Check-in event time (local)"
          value={event}
          set={setEvent}
          required
        />
        <DateField
          label="Check-in data available at (local)"
          value={available}
          set={setAvailable}
          required
        />
        <TextField label="Progress note" value={note} set={setNote} required />
        <TextField
          label="Warning indicators observed (or explicit none)"
          value={warnings}
          set={setWarnings}
          required
        />
        <TextField
          label="Implementation deviations (or explicit none)"
          value={deviations}
          set={setDeviations}
          required
        />
        <TextField
          label="Check-in reason"
          value={reason}
          set={setReason}
          required
        />
        <button type="submit">Save milestone check-in</button>
      </fieldset>
    </form>
  );
}

export function ObservationForm({
  forecast,
  latest,
  checkins,
  busy,
  onSave,
}: {
  forecast: Forecast;
  latest?: ScoreRow;
  checkins: Ref[];
  busy: boolean;
  onSave: (data: ObservationData, reason: string) => Promise<void>;
}) {
  const [state, setState] = useState<ObservationData['state'] | ''>(''),
    [value, setValue] = useState(''),
    [event, setEvent] = useState(''),
    [available, setAvailable] = useState(''),
    [source, setSource] = useState(''),
    [explanation, setExplanation] = useState(''),
    [external, setExternal] = useState(''),
    [deviations, setDeviations] = useState(''),
    [reason, setReason] = useState(''),
    [checkin, setCheckin] = useState(''),
    [correction, setCorrection] = useState(false),
    [ack, setAck] = useState(false);
  const f = forecast.data;
  return (
    <form
      aria-label="Append forecast observation"
      onSubmit={(e) => {
        e.preventDefault();
        if (!state || !ack) return;
        void onSave(
          {
            forecast: { record_id: forecast.id, version: 1 },
            state,
            metric: f.metric,
            population: f.population,
            context: f.context,
            target_start: f.target_start,
            target_end: forecast.target_end,
            event_time: event,
            available_at: available,
            value: state === 'observed' ? nullable(value) : null,
            source_reference: source,
            explanation,
            external_changes: external,
            implementation_deviations: deviations,
            supersedes: correction ? (latest?.observation ?? null) : null,
            checkin: checkin
              ? (checkins.find((r) => r.record_id === checkin) ?? null)
              : null,
            acknowledged_illustrative: true,
          },
          reason,
        );
      }}
    >
      <h3>Append an outcome or missingness check-in</h3>
      <p>
        Exact metric, population, units and target window remain fixed. Entry
        time is assigned by the server. A late entry cannot become knowledge
        available at forecast issuance. Only the selected option is observed;
        success is not proof of causality.
      </p>
      <fieldset disabled={busy}>
        <label>
          Outcome state
          <select
            value={state}
            onChange={(e) => setState(e.target.value as typeof state)}
            required
          >
            <option value="">Choose an explicit state</option>
            <option value="not_yet_due">Not yet due</option>
            <option value="missing">Missing after the window</option>
            <option value="censored">Censored — explain why</option>
            <option value="observed">Observed final outcome</option>
          </select>
        </label>
        {state === 'observed' && (
          <TextField
            label="Observed value (binary event: 0 or 1)"
            value={value}
            set={setValue}
            required
          />
        )}
        <DateField
          label="Outcome event / measurement time (local)"
          value={event}
          set={setEvent}
          required
        />
        <DateField
          label="Outcome data available at (local)"
          value={available}
          set={setAvailable}
          required
        />
        <TextField
          label="Manual observation source reference (never fetched)"
          value={source}
          set={setSource}
          required
        />
        <TextField
          label="Observation / missingness explanation"
          value={explanation}
          set={setExplanation}
          required
        />
        <TextField
          label="External changes (or explicit none)"
          value={external}
          set={setExternal}
          required
        />
        <TextField
          label="Outcome implementation deviations (or explicit none)"
          value={deviations}
          set={setDeviations}
          required
        />
        <label>
          Link an exact milestone check-in (optional)
          <select value={checkin} onChange={(e) => setCheckin(e.target.value)}>
            <option value="">No check-in reference</option>
            {checkins.map((r) => (
              <option key={r.record_id} value={r.record_id}>
                {r.record_id} v{r.version}
              </option>
            ))}
          </select>
        </label>
        {latest?.observation && (
          <label>
            <input
              type="checkbox"
              checked={correction}
              onChange={(e) => setCorrection(e.target.checked)}
              required
            />
            Explicitly supersede latest observation{' '}
            {latest.observation.record_id} v{latest.observation.version};
            preserve its original content.
          </label>
        )}
        <TextField
          label="Observation / correction reason"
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
          This is fictional manual outcome data, not an authoritative fact or
          evidence of causality.
        </label>
        <button type="submit">
          {latest?.observation
            ? 'Append correction / update'
            : 'Append observation'}
        </button>
      </fieldset>
    </form>
  );
}

export function ForecastRevisionForm({
  forecast,
  busy,
  onSave,
}: {
  forecast: Forecast;
  busy: boolean;
  onSave: (data: ForecastData, reason: string) => Promise<void>;
}) {
  const [data, setData] = useState<ForecastData>(forecast.data),
    [reason, setReason] = useState(''),
    [ack, setAck] = useState(false);
  return (
    <form
      aria-label="Revise forecast as a new commitment"
      onSubmit={(e) => {
        e.preventDefault();
        if (ack) void onSave(data, reason);
      }}
    >
      <h3>Issue a new forecast revision</h3>
      <p>
        Original issuance, values and evidence stay unchanged.
        Metric/population/units/resolution rule are fixed. Retained calculations
        and evidence do not advance on wording changes. A new target must be
        future/current; historical predictions cannot be backdated.
      </p>
      <fieldset disabled={busy}>
        <DateField
          label="Revised target window starts (local)"
          value={data.target_start}
          set={(target_start) => setData({ ...data, target_start })}
          required
        />
        <DateField
          label="Revised forecast review date (local)"
          value={data.review_at}
          set={(review_at) => setData({ ...data, review_at })}
          required
        />
        {data.status === 'estimable' ? (
          <>
            <label>
              Revision method
              <select
                value={data.method}
                onChange={(e) =>
                  setData({
                    ...data,
                    method: e.target.value as ForecastData['method'],
                    calculation:
                      e.target.value === 'saved_calculation'
                        ? forecast.data.calculation
                        : null,
                  })
                }
              >
                <option value="explicit_user_estimate">
                  Explicit user estimate (intentionally replace saved metric
                  link)
                </option>
                {forecast.data.calculation && (
                  <option value="saved_calculation">
                    Keep the exact saved calculation metric
                  </option>
                )}
              </select>
            </label>
            <TextField
              label="Revised forecast point"
              value={data.point}
              set={(point) => setData({ ...data, point: nullable(point) })}
              required
            />
            <TextField
              label="Revised baseline"
              value={data.baseline}
              set={(baseline) =>
                setData({ ...data, baseline: nullable(baseline) })
              }
              required
            />
            <DateField
              label="Revised baseline available as of (local)"
              value={data.baseline_as_of}
              set={(baseline_as_of) =>
                setData({ ...data, baseline_as_of: nullable(baseline_as_of) })
              }
              required
            />
          </>
        ) : (
          <>
            <TextField
              label="Revised missing-input reason"
              value={data.not_estimable_reason}
              set={(not_estimable_reason) =>
                setData({ ...data, not_estimable_reason })
              }
              required
            />
            <TextField
              label="Revised evidence plan"
              value={data.evidence_plan}
              set={(evidence_plan) => setData({ ...data, evidence_plan })}
              required
            />
            <TextField
              label="Revised evidence-plan owner"
              value={data.evidence_plan_owner}
              set={(evidence_plan_owner) =>
                setData({ ...data, evidence_plan_owner })
              }
              required
            />
          </>
        )}
        <TextField
          label="Revised method version"
          value={data.method_version}
          set={(method_version) => setData({ ...data, method_version })}
          required
        />
        {data.assumptions.map((a, i) => (
          <fieldset key={i}>
            <legend>Revised explicit assumption {i + 1}</legend>
            {(['name', 'value', 'unit'] as const).map((field) => (
              <TextField
                key={field}
                label={`Assumption ${field}`}
                value={a[field]}
                set={(value) =>
                  setData({
                    ...data,
                    assumptions: data.assumptions.map((x, n) =>
                      n === i ? { ...a, [field]: value } : x,
                    ),
                  })
                }
                required
              />
            ))}
          </fieldset>
        ))}
        <TextField
          label="Revised uncertainty"
          value={data.uncertainty}
          set={(uncertainty) => setData({ ...data, uncertainty })}
          required
        />
        <TextField
          label="Revised invalidation conditions"
          value={data.invalidation_conditions}
          set={(invalidation_conditions) =>
            setData({ ...data, invalidation_conditions })
          }
          required
        />
        <TextField
          label="Revised change triggers"
          value={data.change_triggers}
          set={(change_triggers) => setData({ ...data, change_triggers })}
          required
        />
        <TextField
          label="Forecast revision reason"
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
          Issue a new illustrative forecast, preserving the original and its
          exact lineage.
        </label>
        <button type="submit">Issue forecast revision</button>
      </fieldset>
    </form>
  );
}
