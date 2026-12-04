import { useEffect, useRef, useState } from 'react';
import type { Role, Workspace } from './case-api';
import { decisionApi, type Comparison, type Selection } from './decision-api';
import { ComparisonForm, ForecastForm, SelectionForm } from './DecisionForms';
import { useCommitments } from './useCommitments';

function ExactHistory({ comparison }: { comparison: Comparison }) {
  return (
    <details>
      <summary>Exact historical case, evidence and calculation lineage</summary>
      <p>
        Case {comparison.lineage.case.record_id} v
        {comparison.lineage.case.version}; council{' '}
        {comparison.lineage.council_run.record_id} v
        {comparison.lineage.council_run.version}.
      </p>
      <p>Captured question: {comparison.snapshot.case.question}</p>
      {comparison.snapshot.case.intent && (
        <p>
          Captured user intent (not factual evidence):{' '}
          {JSON.stringify(comparison.snapshot.case.intent)}
        </p>
      )}
      <p>Captured options: {comparison.snapshot.case.options.join(' · ')}</p>
      <p>
        These are captured historical versions, not automatically current
        factual support.
      </p>
      {comparison.snapshot.evidence.map((e) => (
        <details key={`${e.excerpt.record.id}:${e.excerpt.record.version}`}>
          <summary>
            Historical excerpt {e.excerpt.record.title} v
            {e.excerpt.record.version}
          </summary>
          <p>{e.excerpt.record.excerpt}</p>
          <p>
            Captured source {e.captured_source.record.title} v
            {e.captured_source.record.version}:{' '}
            {e.captured_source.record.source?.reference}
          </p>
          <p>
            Owner {e.excerpt.record.owner_name}; {e.excerpt.record.lifecycle};
            authority {e.excerpt.record.authority}; review{' '}
            {e.excerpt.record.freshness.review_at}; expiry{' '}
            {e.excerpt.record.freshness.expires_at}.
          </p>
        </details>
      ))}
      {comparison.snapshot.calculations.map((c) => (
        <details key={c.id}>
          <summary>
            Historical calculation {c.id} v{c.version}; input v
            {c.input_reference.version}
          </summary>
          <p>{c.input_snapshot.data.assumption_statement}</p>
          <pre>
            {JSON.stringify(
              {
                input: c.input_reference,
                case: c.case_reference,
                specification: c.input_snapshot.data.specification,
                reproducibility: c.reproducibility,
                output: c.output,
                evidence: c.evidence_snapshots,
              },
              null,
              2,
            )}
          </pre>
        </details>
      ))}
      <pre>{JSON.stringify(comparison.lineage, null, 2)}</pre>
    </details>
  );
}

export function ComparisonHistory({ comparison }: { comparison: Comparison }) {
  return (
    <>
      <p>
        Original council status: {comparison.council_status}.{' '}
        {comparison.coverage_limitations.join('; ') ||
          'All scheduled roles completed.'}
      </p>
      <h4>
        Original recommendation:{' '}
        {comparison.data.recommended_option ?? 'Undecided'}
      </h4>
      <p>{comparison.data.recommendation_reason}</p>
      <p>Dissent: {comparison.data.dissent}</p>
      <p>Uncertainty: {comparison.data.uncertainty}</p>
      <p>
        Leading indicators: {comparison.data.leading_indicators.join(' · ')}
      </p>
      <p>
        Review: {comparison.data.review_at}; what would change this:{' '}
        {comparison.data.change_triggers.join(' · ')}
      </p>
      {comparison.data.options.map((o) => (
        <details key={o.option}>
          <summary>Comparison assessment: {o.option}</summary>
          <p>
            Feasibility ({o.feasibility}): {o.feasibility_reason}
          </p>
          <p>Resources: {o.resources}</p>
          <p>Dependencies: {o.dependencies}</p>
          <p>Qualitative risks: {o.qualitative_risks}</p>
          <p>Quantitative limits: {o.quantitative_limitations}</p>
          {o.quantitative_risks?.map((r, i) => (
            <p key={i}>
              Conditional metric: {r.metric} {r.value} {r.unit};{' '}
              {r.applicability}; calculation {r.calculation.record_id} v
              {r.calculation.version}
            </p>
          ))}
          <p>Mitigation: {o.mitigation}</p>
          <p>
            Mitigation cost ({o.mitigation_cost.status}):{' '}
            {o.mitigation_cost.value ?? 'Not estimable'}{' '}
            {o.mitigation_cost.context?.currency ?? ''};{' '}
            {o.mitigation_cost.explanation}
          </p>
          <p>Residual risks: {o.residual_risks}</p>
          <p>Missing information: {o.missing_information}</p>
        </details>
      ))}
      <h4>Explicit saved assumptions</h4>
      <ul>
        {comparison.data.assumptions.map((a, i) => (
          <li key={i}>
            {a.name}: {a.value} ({a.unit})
          </li>
        ))}
      </ul>
      {comparison.previous_comparison && (
        <p>
          Separate amendment of {comparison.previous_comparison.record_id} v
          {comparison.previous_comparison.version}; the original remains
          unchanged.
        </p>
      )}
    </>
  );
}

function Panel({ workspace, role }: { workspace: Workspace; role: Role }) {
  const {
    history,
    runs,
    view,
    busy,
    checkingForecast,
    error,
    refresh,
    perform,
    key,
    inspect,
  } = useCommitments(role, workspace.case.id);
  const canWrite = role === 'analyst' || role === 'steward';
  const record = view?.record,
    comparison = view?.comparison ?? null;
  const heading = useRef<HTMLHeadingElement>(null);
  const validationError = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (busy) return;
    if (error && view?.record?.kind === 'selection')
      validationError.current?.focus();
    else if (view?.record) heading.current?.focus();
  }, [view?.record, busy, error]);
  const writable =
    !!comparison &&
    Date.parse(comparison.freshness.review_at) >
      Date.parse(view?.checked_at ?? '') &&
    canWrite &&
    !!record &&
    record.lineage.case.version === workspace.case.version;
  return (
    <div className="commitments">
      <p>
        Fictional commitments and append-only audit follow the storage mode; the
        API never establishes production identity. Documentation Steward
        assembles exact structured user entries; it invents no facts or
        professional judgment.
      </p>
      {busy && (
        <p role="status">
          Checking current access and commitment history; prior content is
          withheld.
        </p>
      )}
      {error && (
        <p role="alert" ref={validationError} tabIndex={-1}>
          {error}
        </p>
      )}
      <button type="button" onClick={refresh}>
        Retry / refresh commitment history
      </button>
      <h3>Immutable commitment history</h3>
      {!history.length && !busy && (
        <p>
          No commitments yet. Complete an approved council, compare all options,
          then choose intentionally.
        </p>
      )}
      <ul>
        {history.map((h) => (
          <li key={h.id}>
            <button disabled={busy} onClick={() => void inspect(h.id)}>
              Inspect {h.kind} · {h.id} v{h.version} · case v{h.case_version}
            </button>
          </li>
        ))}
      </ul>
      {view && (
        <article aria-label="Saved commitment" hidden={checkingForecast}>
          <h3 ref={heading} tabIndex={-1}>
            Saved {view.summary.kind} · immutable v{view.summary.version}
          </h3>
          <p>{view.notice}</p>
          <p>
            Historical council execution: {view.historical_execution}. Current
            content eligibility: {view.current_content_eligibility}; checked{' '}
            {view.checked_at}.
          </p>
          {!record && (
            <p>
              Content withheld. Original records have not been erased or
              rewritten.
            </p>
          )}
          {record && comparison && (
            <>
              <p>
                Owner: {record.owner_name}; created{' '}
                {record.freshness.created_at}; consent{' '}
                {record.consent.reference} ({record.consent.recorded_at});
                authority {record.authority}; factual support: ineligible.
                Reason: {record.reason}
              </p>
              <ExactHistory comparison={comparison} />
              <ComparisonHistory comparison={comparison} />
              {record.kind === 'selection' && (
                <>
                  <h4>Explicit user choice: {record.option}</h4>
                  <p>
                    {record.differed_from_recommendation
                      ? 'This choice differs from the original recommendation; that is permitted.'
                      : 'This choice matches the original recommendation; it was still selected explicitly.'}
                  </p>
                  <p>Selection reason: {record.reason}</p>
                </>
              )}
              {record.kind === 'forecast' && (
                <>
                  <h4>Frozen forecast: {record.data.metric}</h4>
                  <p>
                    Option {record.data.option} ·{' '}
                    {record.selected_option
                      ? 'selected option'
                      : 'alternative scenario; no outcome observed'}{' '}
                    · {record.data.status}
                  </p>
                  <p>
                    Point: {record.data.point ?? 'Not estimable'}; baseline{' '}
                    {record.data.baseline ?? 'Unknown'} as of{' '}
                    {record.data.baseline_as_of ?? 'Unknown'}; unit{' '}
                    {record.data.context.unit}{' '}
                    {record.data.context.currency ?? ''}.
                  </p>
                  <p>
                    Issued {record.issued_at}; target {record.data.target_start}{' '}
                    through {record.target_end}; horizon{' '}
                    {record.data.context.horizon_months} calendar months.
                  </p>
                  <p>Method: {record.method_identity}</p>
                  <p>Uncertainty: {record.data.uncertainty}</p>
                  <p>Invalidation: {record.data.invalidation_conditions}</p>
                  <p>
                    Review {record.data.review_at}; triggers{' '}
                    {record.data.change_triggers}.
                  </p>
                  {record.data.status === 'not_estimable' && (
                    <p>
                      Not-estimable explanation:{' '}
                      {record.data.not_estimable_reason}. Evidence plan:{' '}
                      {record.data.evidence_plan}. Owner:{' '}
                      {record.data.evidence_plan_owner}.
                    </p>
                  )}
                  <ul>
                    {record.data.assumptions.map((a, i) => (
                      <li key={i}>
                        Explicit assumption {a.name}: {a.value} ({a.unit})
                      </li>
                    ))}
                  </ul>
                  <p>
                    Conditional user input/calculation, not measured real-world
                    confidence or an action's causal effect. No outcomes or
                    calibration are implemented in Stage 4A.
                  </p>
                  <pre>
                    {JSON.stringify(
                      {
                        comparison: record.comparison,
                        selection: record.selection,
                        lineage: record.lineage,
                        calculation: record.data.calculation,
                      },
                      null,
                      2,
                    )}
                  </pre>
                </>
              )}
              {writable && record.kind === 'comparison' && (
                <SelectionForm
                  comparison={record as Comparison}
                  caseVersion={workspace.case.version}
                  busy={busy}
                  onSave={(build) =>
                    void perform((signal) => {
                      const body = build();
                      return decisionApi.select(
                        role,
                        workspace.case.id,
                        record.id,
                        {
                          ...body,
                          idempotency_key: key({ parent: record.id, ...body }),
                        },
                        signal,
                      );
                    })
                  }
                />
              )}
              {writable && record.kind === 'selection' && (
                <ForecastForm
                  key={`${workspace.case.id}:${record.id}:${role}`}
                  selection={record as Selection}
                  comparison={comparison}
                  caseVersion={workspace.case.version}
                  busy={busy}
                  onSave={(build) =>
                    void perform((signal) => {
                      const body = build();
                      return decisionApi.forecast(
                        role,
                        workspace.case.id,
                        record.id,
                        {
                          ...body,
                          idempotency_key: key({ parent: record.id, ...body }),
                        },
                        signal,
                      );
                    }, record.id)
                  }
                />
              )}
              {canWrite && !writable && (
                <p>
                  This is a historical case revision. New choices/forecasts
                  require a new comparison of the current options; earlier
                  commitments remain unchanged.
                </p>
              )}
            </>
          )}
        </article>
      )}
      {canWrite && (
        <ComparisonForm
          workspace={workspace}
          role={role}
          runs={runs}
          busy={busy}
          previous={
            record?.kind === 'comparison' ? (record as Comparison) : null
          }
          onSave={(build) =>
            void perform((signal) => {
              const body = build();
              return decisionApi.compare(
                role,
                workspace.case.id,
                { ...body, idempotency_key: key(body) },
                signal,
              );
            })
          }
        />
      )}
      {!canWrite && (
        <p>
          Read-only demo session. Comparison, selection and forecast controls
          are unavailable.
        </p>
      )}
    </div>
  );
}

export function DecisionWorkspace(props: { workspace: Workspace; role: Role }) {
  const [open, setOpen] = useState(false);
  const contextVersion = JSON.stringify([
    props.workspace.case.version,
    props.workspace.memory.map((m) => [
      m.record.id,
      m.record.version,
      m.record.lifecycle,
    ]),
  ]);
  return (
    <section className="section" aria-label="Decision commitments">
      <h2>Decision commitments · Stage 4A</h2>
      <details onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>Compare options and freeze commitments</summary>
        {open && (
          <Panel
            key={`${props.workspace.case.id}:${props.role}:${contextVersion}`}
            {...props}
          />
        )}
      </details>
    </section>
  );
}
