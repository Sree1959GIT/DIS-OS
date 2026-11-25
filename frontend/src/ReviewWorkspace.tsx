import { useEffect, useRef, useState } from 'react';
import type { Role, Workspace } from './case-api';
import { decisionApi } from './decision-api';
import { ComparisonHistory } from './DecisionWorkspace';
import {
  CheckinForm,
  ForecastRevisionForm,
  ObservationForm,
} from './OutcomeForms';
import { RoadmapEditor, TextField } from './ReviewForms';
import {
  reviewApi,
  type ActionInput,
  type Forecast,
  type MitigationCost,
  type Ref,
  type ReviewDetail,
  type ReviewWorkspaceData,
} from './review-api';
import { useReview } from './useReview';

const ref = (record: { id: string; version: number }): Ref => ({
  record_id: record.id,
  version: record.version,
});
const words = (value: string) => value.replaceAll('_', ' ');
const cost = (value: MitigationCost | null | undefined) =>
  value?.status === 'user_estimate'
    ? `${value.value} ${value.context?.currency}; ${value.context?.horizon_months} months (${value.explanation})`
    : (value?.explanation ?? 'Unknown — approval blocked');

function PlanHistory({ detail }: { detail: ReviewDetail }) {
  const p = detail.plan;
  if (!p) return null;
  return (
    <>
      <h4>{p.data.title}</h4>
      <p>
        <strong>
          Current roadmap status: {words(detail.current_status ?? 'withheld')}.
        </strong>{' '}
        Historical status for this immutable revision:{' '}
        {words(detail.historical_status ?? 'unknown')}. Currently approved:{' '}
        {detail.currently_approved ? 'yes' : 'no'}.
      </p>
      <p>
        Chosen option: {detail.selection?.option}. Exact plan {p.id} v
        {p.version}; selection {p.selection.record_id} v{p.selection.version};
        case v{p.lineage.case.version}. Approval is human intent in a demo, not
        evidence promotion or execution.
      </p>
      {p.previous_plan && (
        <p>
          Amends exact prior plan {p.previous_plan.record_id} v
          {p.previous_plan.version}; previous approvals remain historical.
        </p>
      )}
      <h4>Missing information / approval blockers</h4>
      {detail.currently_approved &&
        p.data.milestones?.some(
          (m) =>
            m.deadline &&
            Date.parse(m.deadline) <= Date.parse(detail.checked_at),
        ) && (
          <p>
            A milestone deadline has passed. Record late progress/deviations or
            explicitly amend the plan. A task deadline is separate from the
            plan's review/approval validity.
          </p>
        )}
      {detail.missing_information.length ? (
        <ul>
          {detail.missing_information.map((issue, i) => (
            <li key={i}>{words(issue)}</li>
          ))}
        </ul>
      ) : (
        <p>
          No structural approval blockers reported. Business suitability is
          still a user judgment.
        </p>
      )}
      <h4>Risk changes from the chosen option's pre-selection assessment</h4>
      <p>
        Exact structural text/value differences and explicit user-assessed
        additions/removals; no independent semantic risk discovery. Review
        milestones, costs and timing below. Risk revision{' '}
        {p.risk_hash.slice(0, 12)} binds the whole plan.
      </p>
      <table className="review-table">
        <caption>Original assessment versus roadmap reassessment</caption>
        <thead>
          <tr>
            <th scope="col">Aspect</th>
            <th scope="col">Before selection</th>
            <th scope="col">Roadmap revision</th>
          </tr>
        </thead>
        <tbody>
          {p.risk_delta.map((row) => (
            <tr key={row.field}>
              <th scope="row">
                {words(row.field)} · {row.change}
              </th>
              <td>{row.before ?? 'Not separately specified'}</td>
              <td>{row.after ?? 'Unknown'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4>Declared plan resource capacity</h4>
      <ul>
        {p.data.resources?.map((r) => (
          <li key={r.name}>
            {r.name}: {r.quantity ?? 'unknown'} {r.unit}
            {r.currency ? ` ${r.currency}` : ''} over {r.horizon_months} months
          </li>
        ))}
      </ul>
      {p.data.milestones?.map((m) => (
        <details key={m.key}>
          <summary>
            Milestone {m.key} · {m.deliverable ?? 'deliverable unknown'}
          </summary>
          <dl>
            <dt>Accountable owner</dt>
            <dd>{m.owner ?? 'Unknown'}</dd>
            <dt>Acceptance</dt>
            <dd>
              {m.acceptance?.metric ?? 'Unknown'}{' '}
              {words(m.acceptance?.comparator ?? 'at_least')}{' '}
              {m.acceptance?.threshold ?? 'unknown'}{' '}
              {m.acceptance?.unit ?? 'unit unknown'}; method:{' '}
              {m.acceptance?.method ?? 'unknown'}
            </dd>
            <dt>Feasibility and relevance</dt>
            <dd>
              {m.feasibility ?? 'unknown'}: {m.feasibility_reason ?? 'Unknown'}.{' '}
              {m.relevance ?? 'Relevance unknown'}
            </dd>
            <dt>Start / deadline / timezone</dt>
            <dd>
              {m.start_at ?? 'Unknown'} → {m.deadline ?? 'Unknown'};{' '}
              {m.timezone ?? 'timezone unknown'}
            </dd>
            <dt>Prerequisites</dt>
            <dd>
              {m.dependencies?.join(', ') ||
                'No milestone dependencies declared'}
            </dd>
            <dt>Resources</dt>
            <dd>
              {m.resources
                ?.map(
                  (r) =>
                    `${r.name}: ${r.quantity ?? 'unknown'} ${r.unit}${r.currency ? ` ${r.currency}` : ''} / ${r.horizon_months} months`,
                )
                .join('; ') || 'Unknown'}
            </dd>
            <dt>Stage risks / mitigation</dt>
            <dd>
              {m.stage_risks ?? 'Unknown'} / {m.mitigation ?? 'Unknown'}
            </dd>
            <dt>Mitigation cost / residual risks</dt>
            <dd>
              {cost(m.mitigation_cost)} / {m.residual_risks ?? 'Unknown'}
            </dd>
            <dt>Warning indicators</dt>
            <dd>{m.warning_indicators ?? 'Unknown'}</dd>
            <dt>Proceed / hold / revise / stop</dt>
            <dd>
              {m.proceed_when ?? 'Unknown'} / {m.hold_when ?? 'Unknown'} /{' '}
              {m.revise_when ?? 'Unknown'} / {m.stop_when ?? 'Unknown'}
            </dd>
          </dl>
        </details>
      ))}
    </>
  );
}

function Controls({
  detail,
  busy,
  save,
  amend,
}: {
  detail: ReviewDetail;
  busy: boolean;
  save: (
    action: ActionInput['action'],
    reason: string,
    ack?: boolean,
    option?: string,
  ) => Promise<void>;
  amend: () => void;
}) {
  const [ack, setAck] = useState(false),
    [option, setOption] = useState(false),
    [confirmReason, setConfirmReason] = useState(''),
    [approveReason, setApproveReason] = useState(''),
    [reconsiderReason, setReconsiderReason] = useState('');
  return (
    <>
      <button type="button" onClick={amend} disabled={busy}>
        Amend roadmap as a new revision
      </button>
      {detail.current_status === 'draft' && (
        <form
          aria-label="Confirm roadmap risks and chosen option"
          onSubmit={(e) => {
            e.preventDefault();
            if (ack && option)
              void save(
                'confirm',
                confirmReason,
                true,
                detail.selection?.option,
              );
          }}
        >
          <h4>Confirm this exact risk revision and option</h4>
          <fieldset disabled={busy || detail.missing_information.length > 0}>
            <label>
              <input
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
                required
              />
              I acknowledge the displayed risk changes, costs, timing,
              uncertainty and residual risk for this exact plan.
            </label>
            <label>
              <input
                type="checkbox"
                checked={option}
                onChange={(e) => setOption(e.target.checked)}
                required
              />
              I explicitly confirm continuing with {detail.selection?.option};
              this does not change the selected option.
            </label>
            <TextField
              label="Risk confirmation reason"
              value={confirmReason}
              set={setConfirmReason}
              required
            />
            <button type="submit">Confirm exact roadmap and risks</button>
          </fieldset>
        </form>
      )}
      {detail.current_status === 'confirmed' && (
        <form
          aria-label="Approve confirmed roadmap"
          onSubmit={(e) => {
            e.preventDefault();
            void save('approve', approveReason);
          }}
        >
          <fieldset disabled={busy}>
            <TextField
              label="Roadmap approval reason"
              value={approveReason}
              set={setApproveReason}
              required
            />
            <button type="submit">Approve this confirmed roadmap</button>
          </fieldset>
        </form>
      )}
      <form
        aria-label="Request decision reconsideration"
        onSubmit={(e) => {
          e.preventDefault();
          void save('reconsider', reconsiderReason);
        }}
      >
        <fieldset disabled={busy}>
          <TextField
            label="Reconsideration reason"
            value={reconsiderReason}
            set={setReconsiderReason}
            required
          />
          <button type="submit" className="secondary">
            Pause planning for reconsideration
          </button>
        </fieldset>
      </form>
    </>
  );
}

function ForecastHistory({ forecast }: { forecast: Forecast }) {
  const f = forecast.data;
  return (
    <>
      <h4>
        Original frozen forecast · {forecast.id} v{forecast.version}
      </h4>
      <dl>
        <dt>Issued / option / choice</dt>
        <dd>
          {forecast.issued_at}; {f.option};{' '}
          {forecast.selected_option
            ? 'selected option at issuance'
            : 'unchosen scenario — unobserved'}
        </dd>
        <dt>Metric / population / resolution</dt>
        <dd>
          {f.metric}; {f.population}; {f.outcome_type ?? 'unclassified'};{' '}
          {f.resolution_rule ?? 'No frozen resolution rule; scoring abstains'}
        </dd>
        <dt>Units and window</dt>
        <dd>
          {f.context.unit} {f.context.currency ?? ''};{' '}
          {f.context.horizon_months} months; {f.target_start} →{' '}
          {forecast.target_end}
        </dd>
        <dt>Original point / baseline</dt>
        <dd>
          {f.point ?? 'Not estimable'} / {f.baseline ?? 'Unknown'} as of{' '}
          {f.baseline_as_of ?? 'unknown'}
        </dd>
        <dt>Method / uncertainty</dt>
        <dd>
          {forecast.method_identity}; {f.uncertainty}
        </dd>
        <dt>Invalidation / change triggers</dt>
        <dd>
          {f.invalidation_conditions}; {f.change_triggers}
        </dd>
        <dt>Explicit assumptions</dt>
        <dd>
          {f.assumptions
            .map((a) => `${a.name}: ${a.value} ${a.unit}`)
            .join('; ')}
        </dd>
      </dl>
      {f.calculation && (
        <p>
          Exact saved metric: {f.calculation.metric}={f.calculation.value}{' '}
          {f.calculation.unit}; calculation{' '}
          {f.calculation.calculation.record_id} v
          {f.calculation.calculation.version}.
        </p>
      )}
      {forecast.previous_forecast && (
        <p>
          New revision of {forecast.previous_forecast.record_id} v
          {forecast.previous_forecast.version}. The original record and its own
          outcome comparisons remain unchanged.
        </p>
      )}
    </>
  );
}

function OutcomeScores({
  data,
  inspect,
}: {
  data: ReviewWorkspaceData;
  inspect: (kind: 'record' | 'anchor', id: string) => void;
}) {
  const r = data.outcomes;
  return (
    <section aria-label="Forecast and outcome review">
      <h3>Frozen forecast versus matched outcomes</h3>
      <p>
        {r.total_visible_forecasts} authorized forecast records; {r.scored}{' '}
        scored pairs; {r.excluded} exclusions.{' '}
        {r.abstained
          ? 'No supported matched pairs: scoring abstains.'
          : 'Descriptive arithmetic only; fixture scores do not establish real calibration.'}
      </p>
      {r.groups.map((g, i) => (
        <article key={i}>
          <h4>
            {g.method === 'brier' ? 'Brier score' : 'MAE / RMSE'} · {g.cohort}{' '}
            forecasts
          </h4>
          <p>
            {g.metric}; {g.population}; {g.context.unit}{' '}
            {g.context.currency ?? ''} / {g.context.horizon_months} months.
            Resolution: {g.resolution_rule}.
          </p>
          <p>
            n={g.n}; denominator={g.denominator}.{' '}
            {g.method === 'brier'
              ? `Brier=${g.brier}`
              : `MAE=${g.mae}; RMSE=${g.rmse}`}
            . These are not measured confidence or independent samples.
          </p>
        </article>
      ))}
      {r.rows.map((row) => (
        <article key={row.forecast.record_id}>
          <h4>
            {row.metric ?? 'Content withheld'} · {words(row.state)}
          </h4>
          {row.metric && (
            <>
              <p>
                {row.population}; {row.context?.unit}{' '}
                {row.context?.currency ?? ''}; horizon{' '}
                {row.context?.horizon_months} months. Window {row.target_start}{' '}
                → {row.target_end}.
              </p>
              <p>
                Original point: {row.point ?? 'not estimable'}; matched outcome:{' '}
                {row.outcome ?? 'not observed'}.{' '}
                {row.scored
                  ? 'Included once in its compatible score group.'
                  : `Excluded: ${row.exclusion}`}
              </p>
              <p>
                Issuance: {row.issued_at}. Event: {row.event_time ?? 'none'};
                data available: {row.available_at ?? 'none'}; entered:{' '}
                {row.entered_at ?? 'none'}. Late entries/corrections do not
                rewrite issuance.
              </p>
              {row.external_changes && (
                <p>
                  External changes: {row.external_changes}; implementation
                  deviations: {row.implementation_deviations}.
                </p>
              )}
            </>
          )}
          {!row.metric && <p>{row.exclusion}</p>}
          <button
            type="button"
            onClick={() => inspect('anchor', row.forecast.record_id)}
          >
            Inspect exact forecast {row.forecast.record_id}
          </button>
          {row.observation && (
            <button
              type="button"
              className="secondary"
              onClick={() => inspect('record', row.observation!.record_id)}
            >
              Inspect exact observation {row.observation.record_id}
            </button>
          )}
        </article>
      ))}
      <details>
        <summary>Scoring method, exclusions and limitations</summary>
        <p>
          {r.method_version}; precision {r.precision}, {r.rounding}. Values
          retain their units; no pooling across incompatible
          definitions/currencies/horizons.
        </p>
        <ul>
          {r.limitations.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}

function Panel({ workspace, role }: { workspace: Workspace; role: Role }) {
  const { data, busy, error, status, load, perform, key } = useReview(
    role,
    workspace.case.id,
    workspace.case.version,
  );
  const [editing, setEditing] = useState<string | null>(null),
    [revision, setRevision] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null),
    alert = useRef<HTMLParagraphElement>(null);
  const canWrite = role === 'analyst' || role === 'steward';
  useEffect(() => {
    if (busy) return;
    if (error) alert.current?.focus();
    else if (data?.detail || data?.anchor) heading.current?.focus();
  }, [data, busy, error]);
  const inspect = (kind: 'record' | 'anchor', id: string) => {
    setEditing(null);
    setRevision(null);
    void load(kind === 'record' ? { record: id } : { anchor: id });
  };
  const refresh = () => {
    setEditing(null);
    setRevision(null);
    void load();
  };
  const mutation = (reason: string) => ({
    expected_revision: data!.revision,
    expected_case_version: workspace.case.version,
    reason,
  });
  const detail = data?.detail,
    plan = detail?.plan,
    anchor = data?.anchor;
  const actionable =
    !!detail &&
    !!plan &&
    ['draft', 'confirmed', 'approved'].includes(detail.current_status ?? '');
  const parent = detail?.parent ?? anchor;
  const selectedForecast =
    parent?.record?.kind === 'forecast' ? parent.record : null;
  const forecastRow = selectedForecast
    ? data?.outcomes.rows.find(
        (r) => r.forecast.record_id === selectedForecast.id,
      )
    : undefined;
  const sourceSelection =
    anchor?.record?.kind === 'selection' ? anchor.record : null;
  let next =
    'Choose an explicit saved selection or forecast. Create a selection above first if needed, then refresh.';
  if (
    (detail ?? data?.existing_plan)?.current_status ===
    'reconsideration_requested'
  )
    next =
      'Planning paused. Record a new explicit selection above, then draft a new plan. Previous choices remain unchanged.';
  else if (
    detail?.current_status === 'stale' ||
    detail?.current_status === 'superseded'
  )
    next =
      'Historical plan only. Inspect current choice and case; amend the latest plan or obtain a new comparison/selection before planning.';
  else if (detail?.missing_information.length)
    next =
      'Complete the missing SMART information in an explicit amendment before confirmation/approval.';
  else if (detail?.current_status === 'draft')
    next =
      'Review risk changes and explicitly confirm both this revision and the chosen option.';
  else if (detail?.current_status === 'confirmed')
    next = 'Approve this exact confirmed plan with a separate reason.';
  else if (detail?.currently_approved)
    next =
      'Record manual milestone progress; then inspect the frozen forecast and append matched outcome/missingness data.';
  else if (sourceSelection && data?.existing_plan)
    next =
      'A roadmap already exists for this selection. Inspect it below to review its current status and permitted actions.';
  else if (sourceSelection)
    next =
      sourceSelection.lineage.case.version !== workspace.case.version ||
      (parent?.comparison &&
        Date.parse(parent.comparison.freshness.review_at) <=
          Date.parse(data?.checked_at ?? ''))
        ? 'This selection belongs to an earlier case/review. Renew the comparison and record a new explicit selection before planning.'
        : data?.anchor_is_current_selection
          ? 'Draft a plan for this exact explicit choice.'
          : 'Historical choice: select the current choice before planning.';
  else if (selectedForecast)
    next =
      'Inspect the original forecast and append compatible observed/missing/censored/not-yet-due data. No causal conclusion follows.';
  if (!canWrite)
    next =
      'Inspect authorized exact history and forecast/outcome pairs. A permitted Analyst or Steward performs workflow changes.';
  return (
    <div className="review-workspace">
      {busy && (
        <p role="status">Checking current workflow access and eligibility…</p>
      )}
      {error && (
        <p role="alert" tabIndex={-1} ref={alert}>
          {error}
        </p>
      )}
      {status && <p role="status">{status}</p>}
      <button type="button" onClick={refresh}>
        Retry / refresh roadmap and outcomes
      </button>
      <div hidden={busy}>
        {data && (
          <>
            <p>{data.notice}</p>
            <p>
              <strong>Next action:</strong> {next}
            </p>
            {!canWrite && (
              <p>
                Read-only {role} session. No add, revise, confirm, approve or
                check-in controls are available.
              </p>
            )}
            <h3 ref={heading} tabIndex={-1}>
              Roadmap / outcome history
            </h3>
            <label>
              Inspect an exact selection or forecast
              <select
                value={anchor?.summary.id ?? ''}
                onChange={(e) => {
                  if (e.target.value) inspect('anchor', e.target.value);
                }}
              >
                <option value="">Choose a saved record</option>
                {data.commitments
                  .filter(
                    (x) => x.kind === 'selection' || x.kind === 'forecast',
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.kind} · {c.id} v{c.version} · case v{c.case_version}
                    </option>
                  ))}
              </select>
            </label>
            {!data.history.length ? (
              <p>No roadmap or outcome records yet.</p>
            ) : (
              <ul className="review-history">
                {data.history.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => inspect('record', s.id)}
                    >
                      Inspect {words(s.kind)} · {s.id} v{s.version}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {parent?.record && (
              <article aria-label="Authorized exact decision context">
                <p>
                  Historical council execution: {parent.historical_execution}.
                  Current content eligibility:{' '}
                  {parent.current_content_eligibility}; checked{' '}
                  {parent.checked_at}. This is permission to inspect fictional
                  content, not factual truth.
                </p>
                {sourceSelection && (
                  <p>
                    Explicit chosen option: {sourceSelection.option}. Original
                    recommendation:{' '}
                    {parent.comparison?.data.recommended_option ?? 'undecided'}.
                    Dissent: {parent.comparison?.data.dissent}.
                  </p>
                )}
                {selectedForecast && (
                  <ForecastHistory forecast={selectedForecast} />
                )}
                {parent.comparison && (
                  <details>
                    <summary>
                      Exact historical decision, case, evidence and calculation
                      lineage
                    </summary>
                    <ComparisonHistory comparison={parent.comparison} />
                  </details>
                )}
              </article>
            )}
            {sourceSelection && data.existing_plan && (
              <button
                type="button"
                onClick={() =>
                  inspect('record', data.existing_plan!.summary.id)
                }
              >
                Inspect existing roadmap
              </button>
            )}
            {canWrite &&
              sourceSelection &&
              data.anchor_is_current_selection &&
              !data.existing_plan &&
              sourceSelection.lineage.case.version ===
                workspace.case.version && (
                <RoadmapEditor
                  key={`draft:${sourceSelection.id}`}
                  busy={busy}
                  amend={false}
                  onSave={async (values, reason) =>
                    perform(async (signal) => {
                      const body = {
                        ...mutation(reason),
                        selection: ref(sourceSelection),
                        data: values,
                      };
                      const result = await reviewApi.draft(
                        role,
                        workspace.case.id,
                        { ...body, idempotency_key: key(body) },
                        signal,
                      );
                      return { id: result.summary.id, kind: 'record' };
                    }, true)
                  }
                />
              )}
            {detail?.record && (
              <article aria-label="Saved Stage 4B record">
                <p>
                  Immutable {words(detail.record.kind)} v{detail.record.version}
                  ; entered {detail.record.freshness.created_at}. Actor:{' '}
                  {detail.record.owner_name} ({detail.record.owner_id}). Reason:{' '}
                  {detail.record.reason}. Synthetic, unverified; factual support
                  ineligible.
                </p>
                <PlanHistory detail={detail} />
                {detail.record.kind === 'roadmap_action' && (
                  <p>
                    Explicit action: {detail.record.action}; risk
                    acknowledgement:{' '}
                    {detail.record.acknowledged_risks
                      ? 'recorded'
                      : 'not part of this action'}
                    ; option confirmation:{' '}
                    {detail.record.confirmed_option ??
                      'see referenced confirmation'}
                    ; confirmation reference:{' '}
                    {detail.record.confirmation?.record_id ?? 'none'}.
                  </p>
                )}
                {detail.record.kind === 'milestone_checkin' && (
                  <p>
                    Milestone {detail.record.data.milestone}:{' '}
                    {detail.record.data.status}; explicit decision{' '}
                    {detail.record.data.decision}. Measured{' '}
                    {detail.record.data.measurement ?? 'not supplied'}{' '}
                    {detail.record.data.measurement_unit ?? ''}. Event{' '}
                    {detail.record.data.event_time}; available{' '}
                    {detail.record.data.available_at};{' '}
                    {detail.record.late ? 'late' : 'not late'}.{' '}
                    {detail.record.data.note}. Warnings:{' '}
                    {detail.record.data.warnings}; deviations:{' '}
                    {detail.record.data.deviations}. This records progress; it
                    executes no action.
                  </p>
                )}
                {detail.record.kind === 'outcome_observation' && (
                  <>
                    <p>
                      State {words(detail.record.data.state)}; value{' '}
                      {detail.record.data.value ?? 'not observed'}. Event{' '}
                      {detail.record.data.event_time}; available{' '}
                      {detail.record.data.available_at}; entered{' '}
                      {detail.record.freshness.created_at}. Source:{' '}
                      {detail.record.data.source_reference} (inert manual
                      reference).
                    </p>
                    <p>
                      {detail.record.data.explanation}. External changes:{' '}
                      {detail.record.data.external_changes}; deviations:{' '}
                      {detail.record.data.implementation_deviations}. Supersedes{' '}
                      {detail.record.data.supersedes?.record_id ??
                        'no previous observation'}
                      ; linked check-in{' '}
                      {detail.record.data.checkin?.record_id ?? 'none'}. Earlier
                      records remain inspectable.
                    </p>
                  </>
                )}
                {canWrite && actionable && plan && (
                  <>
                    <Controls
                      key={plan.id}
                      detail={detail}
                      busy={busy}
                      amend={() => setEditing(plan.id)}
                      save={async (action, reason, ack = false, option) =>
                        perform(async (signal) => {
                          const body = {
                            ...mutation(reason),
                            action,
                            risk_hash: plan.risk_hash,
                            acknowledged_risks: ack,
                            confirmed_option: option ?? null,
                            confirmation:
                              action === 'approve' ? detail.confirmation : null,
                          };
                          const result = await reviewApi.action(
                            role,
                            workspace.case.id,
                            plan.id,
                            { ...body, idempotency_key: key(body) },
                            signal,
                          );
                          return { id: result.summary.id, kind: 'record' };
                        }, true)
                      }
                    />
                    {editing === plan.id && (
                      <RoadmapEditor
                        key={`amend:${plan.id}`}
                        initial={plan.data}
                        busy={busy}
                        amend
                        onSave={async (values, reason) =>
                          perform(async (signal) => {
                            const body = {
                              ...mutation(reason),
                              selection: plan.selection,
                              previous_plan: ref(plan),
                              data: values,
                            };
                            const result = await reviewApi.draft(
                              role,
                              workspace.case.id,
                              { ...body, idempotency_key: key(body) },
                              signal,
                            );
                            return { id: result.summary.id, kind: 'record' };
                          }, true)
                        }
                      />
                    )}
                    {detail.currently_approved && (
                      <CheckinForm
                        key={`checkin:${detail.record.id}`}
                        plan={plan}
                        busy={busy}
                        onSave={async (values, reason) =>
                          perform(async (signal) => {
                            const body = { ...mutation(reason), data: values };
                            const result = await reviewApi.checkin(
                              role,
                              workspace.case.id,
                              plan.id,
                              { ...body, idempotency_key: key(body) },
                              signal,
                            );
                            return { id: result.summary.id, kind: 'record' };
                          }, true)
                        }
                      />
                    )}
                  </>
                )}
              </article>
            )}
            {canWrite &&
              selectedForecast?.selected_option &&
              forecastRow?.state !== 'withheld' && (
                <ObservationForm
                  key={`observation:${selectedForecast.id}:${forecastRow?.observation?.record_id ?? 'first'}`}
                  forecast={selectedForecast}
                  latest={forecastRow}
                  checkins={data.history
                    .filter((h) => h.kind === 'milestone_checkin')
                    .map(ref)}
                  busy={busy}
                  onSave={async (values, reason) =>
                    perform(async (signal) => {
                      const body = { ...mutation(reason), data: values };
                      const result = await reviewApi.observe(
                        role,
                        workspace.case.id,
                        { ...body, idempotency_key: key(body) },
                        signal,
                      );
                      return { id: result.summary.id, kind: 'record' };
                    })
                  }
                />
              )}
            {canWrite &&
              selectedForecast &&
              anchor?.record?.kind === 'forecast' &&
              data.anchor_is_current_selection &&
              selectedForecast.lineage.case.version ===
                workspace.case.version && (
                <>
                  <button
                    type="button"
                    onClick={() => setRevision(selectedForecast.id)}
                  >
                    Revise forecast as a new commitment
                  </button>
                  {revision === selectedForecast.id && (
                    <ForecastRevisionForm
                      key={`revision:${selectedForecast.id}`}
                      forecast={selectedForecast}
                      busy={busy}
                      onSave={async (values, reason) =>
                        perform(async (signal) => {
                          const body = {
                            expected_case_version: workspace.case.version,
                            expected_selection_version: 1 as const,
                            previous_forecast: ref(selectedForecast),
                            data: values,
                            reason,
                          };
                          const result = await decisionApi.forecast(
                            role,
                            workspace.case.id,
                            selectedForecast.selection.record_id,
                            { ...body, idempotency_key: key(body) },
                            signal,
                          );
                          return { id: result.summary.id, kind: 'anchor' };
                        }, true)
                      }
                    />
                  )}
                </>
              )}
            <OutcomeScores data={data} inspect={inspect} />
          </>
        )}
      </div>
    </div>
  );
}

export function ReviewWorkspace(props: { workspace: Workspace; role: Role }) {
  const [open, setOpen] = useState(false);
  const context = JSON.stringify([
    props.workspace.case.version,
    props.workspace.memory.map((m) => [
      m.record.id,
      m.record.version,
      m.record.lifecycle,
    ]),
  ]);
  return (
    <section
      className="section"
      aria-label="Confirmed roadmaps and outcome review"
    >
      <h2>Roadmaps and outcome review · Stage 4B</h2>
      <details onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>Plan the chosen option and review outcomes</summary>
        {open && (
          <Panel
            key={`${props.workspace.case.id}:${props.role}:${context}`}
            {...props}
          />
        )}
      </details>
    </section>
  );
}
