import { useEffect, useRef, useState } from 'react';
import type { Role, Workspace } from './case-api';
import { LinkedEvidence } from './EvidenceLinks';
import {
  quantApi,
  type Calculation,
  type QuantInput,
  type Summary,
} from './quant-api';
import { parameterRows, QuantitativeEditor } from './QuantitativeEditor';

function Parameters({ record }: { record: QuantInput }) {
  return (
    <>
      <p>{record.data.assumption_statement}</p>
      <p className="hint">
        Explicit user assumptions · input v{record.version} · captured case v
        {record.case_snapshot.version} · {record.owner_name}
      </p>
      <details>
        <summary>
          Captured case context · v{record.case_snapshot.version}
        </summary>
        <p>{record.case_snapshot.question}</p>
        <p>
          Options: {record.case_snapshot.options.join(' · ') || 'None captured'}
        </p>
        <p>
          Constraints:{' '}
          {record.case_snapshot.constraints.join(' · ') || 'None captured'}
        </p>
      </details>
      <table className="quant-table">
        <caption>Retained input values</caption>
        <tbody>
          {parameterRows(record.data.specification).map(([name, value], i) => (
            <tr key={i}>
              <th scope="row">{name}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Panel({ workspace, role }: { workspace: Workspace; role: Role }) {
  const caseId = workspace.case.id;
  const [inputs, setInputs] = useState<QuantInput[]>([]);
  const [history, setHistory] = useState<Summary[]>([]);
  const [selected, setSelected] = useState<QuantInput | null>(null);
  const [result, setResult] = useState<Calculation | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [runReason, setRunReason] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const actionRequest = useRef<AbortController | null>(null);
  const canWrite = role === 'analyst' || role === 'steward';
  const latest = inputs.find((record) => record.id === selected?.id);
  function resultUrl(id: string | null) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('calculation', id);
    else url.searchParams.delete('calculation');
    window.history.replaceState(null, '', url);
  }
  async function refreshLists(signal?: AbortSignal) {
    const [saved, results] = await Promise.all([
      quantApi.inputs(role, caseId, signal),
      quantApi.results(role, caseId, signal),
    ]);
    if (signal?.aborted) return;
    setInputs(saved);
    setHistory(results);
  }
  useEffect(() => {
    const controller = new AbortController();
    const id = new URLSearchParams(window.location.search).get('calculation');
    Promise.all([
      quantApi.inputs(role, caseId, controller.signal),
      quantApi.results(role, caseId, controller.signal),
      id
        ? quantApi.result(role, caseId, id, controller.signal)
        : Promise.resolve(null),
    ]).then(
      ([saved, results, value]) => {
        if (!controller.signal.aborted) {
          setInputs(saved);
          setHistory(results);
          setResult(value);
          setSelected(value?.input_snapshot ?? null);
          setLoading(false);
        }
      },
      (cause) => {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Calculation history unavailable.',
          );
          setLoading(false);
        }
      },
    );
    return () => {
      controller.abort();
      actionRequest.current?.abort();
    };
  }, [caseId, role, attempt]);
  useEffect(() => {
    if (result) heading.current?.focus();
  }, [result]);
  async function selectInput(id: string, version: number) {
    actionRequest.current?.abort();
    const controller = new AbortController();
    actionRequest.current = controller;
    setSelected(null);
    setResult(null);
    resultUrl(null);
    setBusy(true);
    setError('');
    try {
      const record = await quantApi.input(
        role,
        caseId,
        id,
        version,
        controller.signal,
      );
      if (!controller.signal.aborted) setSelected(record);
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : 'Input unavailable.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  async function openResult(id: string) {
    actionRequest.current?.abort();
    const controller = new AbortController();
    actionRequest.current = controller;
    setResult(null);
    setSelected(null);
    setBusy(true);
    setError('');
    try {
      const value = await quantApi.result(role, caseId, id, controller.signal);
      if (!controller.signal.aborted) {
        setResult(value);
        setSelected(value.input_snapshot);
        resultUrl(id);
      }
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error ? cause.message : 'Result unavailable.',
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <div className="quant-panel">
      <p className="case-notice">
        Local illustrative scenarios only. No model supplies missing values. All
        inputs, history and results follow the storage mode above. A successful
        calculation never makes evidence authoritative.
      </p>
      {loading && <p role="status">Loading quantitative inputs and history…</p>}
      {busy && <p role="status">Loading or calculating…</p>}
      {error && (
        <div role="alert" className="form-error">
          <p>{error}</p>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setError('');
              setLoading(true);
              setResult(null);
              setSelected(null);
              resultUrl(null);
              setAttempt(attempt + 1);
            }}
          >
            Reload calculation history
          </button>
        </div>
      )}
      {!loading && (
        <>
          {canWrite ? (
            <details>
              <summary>Prepare a new quantitative scenario</summary>
              <QuantitativeEditor
                workspace={workspace}
                onSave={async (data, _reason, signal) => {
                  const record = await quantApi.save(
                    role,
                    caseId,
                    data,
                    signal,
                  );
                  if (signal.aborted) return;
                  await refreshLists(signal);
                  if (signal.aborted) return;
                  setSelected(record);
                  setResult(null);
                  resultUrl(null);
                }}
              />
            </details>
          ) : (
            <p>
              Read-only quantitative access. Preparing inputs and running
              calculations requires an analyst or steward.
            </p>
          )}
          <h3>Saved quantitative inputs</h3>
          {!inputs.length ? (
            <p>
              No quantitative inputs yet. Save explicit assumptions to begin.
            </p>
          ) : (
            <label>
              Saved scenario
              <select
                disabled={busy}
                value={selected?.id ?? ''}
                onChange={(e) => {
                  const record = inputs.find((r) => r.id === e.target.value);
                  if (record) void selectInput(record.id, record.version);
                }}
              >
                <option value="">Select saved inputs</option>
                {inputs.map((record) => (
                  <option value={record.id} key={record.id}>
                    {record.title} · latest v{record.version}
                  </option>
                ))}
              </select>
            </label>
          )}
          {selected && (
            <section
              aria-label="Selected quantitative inputs"
              className="quant-input"
            >
              <h4>
                {selected.title} · input v{selected.version}
              </h4>
              <label>
                Input version
                <select
                  value={selected.version}
                  disabled={busy}
                  onChange={(e) =>
                    void selectInput(selected.id, Number(e.target.value))
                  }
                >
                  {Array.from(
                    { length: latest?.version ?? selected.version },
                    (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        v{i + 1}
                        {i + 1 === latest?.version
                          ? ' · latest'
                          : ' · historical'}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <details>
                <summary>Inspect retained input values</summary>
                <Parameters record={selected} />
              </details>
              {canWrite && selected.version === latest?.version && (
                <details>
                  <summary>Revise quantitative assumptions</summary>
                  <QuantitativeEditor
                    key={`${selected.id}:${selected.version}`}
                    workspace={workspace}
                    initial={selected.data}
                    onSave={async (data, reason, signal) => {
                      const record = await quantApi.revise(
                        role,
                        caseId,
                        selected,
                        data,
                        reason,
                        signal,
                      );
                      if (signal.aborted) return;
                      await refreshLists(signal);
                      if (signal.aborted) return;
                      setSelected(record);
                      setResult(null);
                      resultUrl(null);
                    }}
                  />
                </details>
              )}
              {canWrite && selected.version !== latest?.version && (
                <p>
                  Historical input revision. Select the latest version to
                  prepare a new revision; you may rerun this exact saved
                  version.
                </p>
              )}
              {canWrite && (
                <form
                  className="case-form"
                  aria-label="Run selected quantitative inputs"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (busy) return;
                    setBusy(true);
                    setError('');
                    setResult(null);
                    try {
                      const value = await quantApi.run(
                        role,
                        caseId,
                        { record_id: selected.id, version: selected.version },
                        runReason,
                      );
                      await refreshLists();
                      setResult(value);
                      resultUrl(value.id);
                    } catch (cause) {
                      setError(
                        cause instanceof Error
                          ? cause.message
                          : 'Calculation declined.',
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <label>
                    Calculation run reason
                    <input
                      required
                      maxLength={500}
                      value={runReason}
                      onChange={(e) => setRunReason(e.target.value)}
                    />
                  </label>
                  <button disabled={busy} type="submit">
                    Run selected version
                  </button>
                </form>
              )}
            </section>
          )}
          {result && (
            <section
              className="quant-result"
              aria-label="Retained calculation result"
            >
              <h3 ref={heading} tabIndex={-1}>
                Illustrative calculation result
              </h3>
              <p>
                {result.input_snapshot.title} ·{' '}
                {result.input_snapshot.data.specification.engine.replaceAll(
                  '_',
                  ' ',
                )}{' '}
                · input v{result.input_reference.version} · captured case v
                {result.case_reference.version}
              </p>
              <p className="hint">
                Created{' '}
                {new Date(result.created_at).toLocaleString('en', {
                  timeZone: 'UTC',
                })}{' '}
                UTC. Result {result.id}. Every rerun creates a separate record.
              </p>
              <dl className="quant-metrics">
                {result.output.metrics.map((m) => (
                  <div key={m.name}>
                    <dt>{m.name}</dt>
                    <dd>
                      {m.display} <small>{m.unit}</small>
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="case-notice">
                {result.output.warnings.map((warning, i) => (
                  <p key={i}>{warning}</p>
                ))}
              </div>
              <h4>Sensitivity and trade-offs</h4>
              <ul>
                {result.output.sensitivity.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
              <h4>What would change this</h4>
              <ul>
                {result.output.what_would_change.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
              <details>
                <summary>Contributions and model ranges</summary>
                <dl className="metadata">
                  {result.output.details.map((m, i) => (
                    <div key={i}>
                      <dt>{m.name}</dt>
                      <dd>
                        {m.display} {m.unit}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
              <details>
                <summary>Exact assumptions and reproducible lineage</summary>
                <Parameters record={result.input_snapshot} />
                <dl className="metadata">
                  <div>
                    <dt>Exact input record / version</dt>
                    <dd>
                      {result.input_reference.record_id} · v
                      {result.input_reference.version}
                    </dd>
                  </div>
                  <div>
                    <dt>Engine / formula / schema</dt>
                    <dd>
                      {result.reproducibility.engine_version} /{' '}
                      {result.reproducibility.formula_version} /{' '}
                      {result.reproducibility.schema_version}
                    </dd>
                  </div>
                  <div>
                    <dt>Arithmetic and rounding</dt>
                    <dd>{result.reproducibility.arithmetic}</dd>
                  </div>
                  <div>
                    <dt>Runtime and library</dt>
                    <dd>
                      {result.reproducibility.runtime} /{' '}
                      {result.reproducibility.library_version}
                    </dd>
                  </div>
                  <div>
                    <dt>Configuration fingerprint</dt>
                    <dd>{result.reproducibility.configuration_sha256}</dd>
                  </div>
                  <div>
                    <dt>Audit reference</dt>
                    <dd>{result.audit_event_id}</dd>
                  </div>
                  {result.reproducibility.seed !== null && (
                    <>
                      <div>
                        <dt>Seed / sample count</dt>
                        <dd>
                          {result.reproducibility.seed} /{' '}
                          {result.reproducibility.sample_count}
                        </dd>
                      </div>
                      <div>
                        <dt>Random generator / percentiles</dt>
                        <dd>
                          {result.reproducibility.random_generator} /{' '}
                          {result.reproducibility.percentile_method}
                        </dd>
                      </div>
                    </>
                  )}
                </dl>
                <ul>
                  {result.input_snapshot.data.evidence?.map((ref) => (
                    <li key={`${ref.record_id}:${ref.version}`}>
                      <LinkedEvidence
                        role={role}
                        caseId={caseId}
                        claimId={result.id}
                        reference={ref}
                        title={
                          result.evidence_snapshots.find(
                            (s) => s.excerpt.record.id === ref.record_id,
                          )?.excerpt.record.title ?? 'Calculation evidence'
                        }
                        loadEvidence={(signal) =>
                          quantApi.evidence(
                            role,
                            caseId,
                            result.id,
                            ref,
                            signal,
                          )
                        }
                      />
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          )}
          <h3>Calculation history</h3>
          {!history.length ? (
            <p>
              No calculations yet. Running a saved input creates an immutable
              result.
            </p>
          ) : (
            <ol className="quant-history">
              {history.map((entry, i) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className="secondary"
                    disabled={busy}
                    onClick={() => void openResult(entry.id)}
                  >
                    Open calculation {i + 1}: {entry.title} · input v
                    {entry.input_reference.version}
                  </button>
                  <small>
                    {entry.engine.replaceAll('_', ' ')} ·{' '}
                    {new Date(entry.created_at).toLocaleString('en', {
                      timeZone: 'UTC',
                    })}{' '}
                    UTC
                  </small>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}

export function QuantitativeWorkspace({
  workspace,
  role,
}: {
  workspace: Workspace;
  role: Role;
}) {
  const [open, setOpen] = useState(() =>
    new URLSearchParams(window.location.search).has('calculation'),
  );
  return (
    <section className="section" aria-label="Quantitative analysis">
      <h2>Quantitative analysis</h2>
      <p>
        Compare stated preferences, evaluate payoffs, simulate explicit
        assumptions or update a documented probability model.
      </p>
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>Calculations and quantitative inputs</summary>
        {open && (
          <Panel
            key={`${workspace.case.id}:${role}`}
            workspace={workspace}
            role={role}
          />
        )}
      </details>
    </section>
  );
}
