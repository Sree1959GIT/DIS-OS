import { useEffect, useId, useRef, useState } from 'react';
import {
  casesApi,
  type EvidenceReference,
  type LinkedEvidenceView,
  type MemoryView,
  type Role,
} from './case-api';

const key = (ref: EvidenceReference) => `${ref.record_id}:${ref.version}`;
const options = (memory: MemoryView[], saved: EvidenceReference[]) => {
  const refs = [
    ...saved,
    ...memory
      .filter((m) => m.record.record_type === 'excerpt')
      .map((m) => ({
        record_id: m.record.id,
        version: m.record.version,
      })),
  ];
  return [...new Map(refs.map((ref) => [key(ref), ref])).values()];
};

export function readEvidenceSelection(
  data: FormData,
  memory: MemoryView[],
  saved: EvidenceReference[] = [],
): EvidenceReference[] {
  const chosen = new Set(data.getAll('evidence').map(String));
  return options(memory, saved).filter((ref) => chosen.has(key(ref)));
}

export function EvidencePicker({
  memory,
  selected = [],
  onChange,
}: {
  memory: MemoryView[];
  selected?: EvidenceReference[];
  onChange?: () => void;
}) {
  const choices = options(memory, selected);
  return (
    <label>
      Evidence excerpts (optional for an assumption)
      <select
        name="evidence"
        multiple
        defaultValue={selected.map(key)}
        onChange={onChange}
        size={Math.min(5, Math.max(2, choices.length))}
      >
        {choices.map((ref) => {
          const current = memory.find((m) => m.record.id === ref.record_id);
          const historical = current?.record.version !== ref.version;
          const label = `${current?.record.title ?? 'Evidence'} · v${ref.version}`;
          return (
            <option key={key(ref)} value={key(ref)}>
              {onChange
                ? `${label} · ${historical ? 'historical saved link' : 'current version'}`
                : label}
            </option>
          );
        })}
      </select>
      <small>
        {onChange
          ? 'Saved IDs and versions are kept unless you explicitly change this selection. Selecting a current version replaces a historical link only when you save.'
          : 'Links retain the version you select.'}{' '}
        Use Ctrl or Command for multiple excerpts.
      </small>
    </label>
  );
}

export function LinkedEvidence({
  role,
  caseId,
  claimId,
  reference,
  title,
  loadEvidence,
}: {
  role: Role;
  caseId: string;
  claimId: string;
  reference: EvidenceReference;
  title: string;
  loadEvidence?: (signal: AbortSignal) => Promise<LinkedEvidenceView>;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<LinkedEvidenceView | null>(null);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const region = useRef<HTMLElement>(null);
  const id = useId();
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (open && data) region.current?.focus();
  }, [open, data]);
  async function load() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setOpen(true);
    setLoading(true);
    setData(null);
    setError('');
    try {
      const response = loadEvidence
        ? await loadEvidence(controller.signal)
        : await casesApi.inspectEvidence(
            role,
            caseId,
            claimId,
            reference,
            controller.signal,
          );
      if (!controller.signal.aborted) setData(response);
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error ? cause.message : 'Evidence unavailable.',
        );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  function close() {
    request.current?.abort();
    setOpen(false);
    setData(null);
    setError('');
    setLoading(false);
    button.current?.focus();
  }
  return (
    <>
      <span>
        {title} · linked version {reference.version}
      </span>{' '}
      <button
        type="button"
        className="secondary"
        ref={button}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          if (open) close();
          else void load();
        }}
      >
        Inspect {title} · linked v{reference.version}
      </button>
      {open && (
        <section
          className="evidence-inspection"
          id={id}
          ref={region}
          tabIndex={-1}
          aria-label={`${title} linked v${reference.version} inspection`}
        >
          {loading && <p role="status">Loading exact linked evidence…</p>}
          {error && (
            <div role="alert">
              <p>{error}</p>
              <button
                type="button"
                className="secondary"
                onClick={() => void load()}
              >
                Retry evidence inspection
              </button>
            </div>
          )}
          {data && (
            <>
              <h4>
                {data.excerpt.record.version === data.current_excerpt_version
                  ? 'Current excerpt'
                  : 'Historical excerpt'}{' '}
                · linked v{data.excerpt.record.version}
              </h4>
              <p>
                Current excerpt version: {data.current_excerpt_version}. Viewing
                this saved version does not change the saved link or grant
                factual support.
              </p>
              <blockquote>{data.excerpt.record.excerpt}</blockquote>
              <dl className="metadata">
                <div>
                  <dt>Excerpt locator</dt>
                  <dd>{data.excerpt.record.locator}</dd>
                </div>
                <div>
                  <dt>Saved lifecycle / authority</dt>
                  <dd>
                    {data.excerpt.record.lifecycle} /{' '}
                    {data.excerpt.record.authority}
                  </dd>
                </div>
                <div>
                  <dt>Captured source ID / version</dt>
                  <dd>
                    {data.captured_source.record.id} · v
                    {data.captured_source.record.version}
                  </dd>
                </div>
                <div>
                  <dt>Captured source title</dt>
                  <dd>{data.captured_source.record.title}</dd>
                </div>
                <div>
                  <dt>Captured source reference</dt>
                  <dd>{data.captured_source.record.source.reference}</dd>
                </div>
                <div>
                  <dt>Source snapshot</dt>
                  <dd>
                    {data.captured_source.record.version ===
                    data.current_source_version
                      ? 'Current'
                      : 'Historical'}
                    ; current source version {data.current_source_version}
                  </dd>
                </div>
                <div>
                  <dt>Source owner</dt>
                  <dd>{data.captured_source.record.owner_name}</dd>
                </div>
                <div>
                  <dt>Provenance / consent</dt>
                  <dd>
                    {data.captured_source.record.source.kind} /{' '}
                    {data.captured_source.record.consent.basis}
                  </dd>
                </div>
              </dl>
              <p className="hint">
                Read-only snapshots are kept only until the API restarts.
                References are text; no source URL is fetched.
              </p>
            </>
          )}
          <button type="button" className="secondary" onClick={close}>
            Close evidence inspection
          </button>
        </section>
      )}
    </>
  );
}
