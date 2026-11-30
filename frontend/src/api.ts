import type { components, paths } from './api.generated';
import { connectedFetch } from './storage-status';

export type Role = components['schemas']['Role'];
export type Domain = components['schemas']['ContextDomain'];
export type Lifecycle = components['schemas']['Lifecycle'];
export type ContextRecord = components['schemas']['ContextRecord'];
export type Workspace = components['schemas']['WorkspaceResponse'];
export type Registry = components['schemas']['RegistryResponse'];
type WorkspacePath = '/api/workspace' | '/api/context-registry';
type ResponseFor<P extends WorkspacePath> =
  paths[P]['get']['responses'][200]['content']['application/json'];

async function get<P extends WorkspacePath>(
  path: P,
  signal: AbortSignal,
): Promise<ResponseFor<P>> {
  const response = await connectedFetch(path, {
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
  return (await response.json()) as ResponseFor<P>;
}

export async function loadWorkspace(signal: AbortSignal) {
  const [workspace, registry] = await Promise.all([
    get('/api/workspace', signal),
    get('/api/context-registry', signal),
  ]);
  return { workspace, registry };
}
