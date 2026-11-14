// HTTP boundary is checked against the committed OpenAPI contract in backend tests.
export type Role = 'viewer' | 'analyst' | 'steward' | 'auditor';
export type Domain =
  | 'case_context'
  | 'canonical_evidence'
  | 'quantitative_lineage'
  | 'domain_policy'
  | 'risk_dissent'
  | 'decision_outcome_history';
export type Lifecycle =
  'draft' | 'extracted' | 'validated' | 'canonical' | 'expired' | 'retired';
export interface ContextRecord {
  id: string;
  title: string;
  domain: Domain;
  lifecycle: Lifecycle;
  authority: 'unverified' | 'reviewed' | 'authoritative';
  version: number;
  owner_id: string;
  owner_name: string;
  source: { title: string; reference: string; kind: string };
  freshness: {
    created_at: string;
    effective_at: string;
    review_at: string;
    expires_at: string;
  };
  access_class: 'internal' | 'restricted';
}
export interface Workspace {
  tenant_id: string;
  workspace_id: string;
  name: string;
  role: Role;
  demo: true;
}
export interface Registry {
  schema_version: '1.0';
  records: ContextRecord[];
}

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    signal,
    headers: { Authorization: 'Bearer demo-viewer' },
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        'This demo session cannot open the workspace. Restart the local app.',
      );
    }
    throw new Error(
      'The workspace is unavailable. Check that the local API is running.',
    );
  }
  return (await response.json()) as T;
}

export async function loadWorkspace(signal: AbortSignal) {
  const [workspace, registry] = await Promise.all([
    get<Workspace>('workspace', signal),
    get<Registry>('context-registry', signal),
  ]);
  return { workspace, registry };
}
