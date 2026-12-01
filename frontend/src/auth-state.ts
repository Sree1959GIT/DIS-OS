import type { components } from './api.generated';

export type Session = components['schemas']['SessionView'];
type State = {
  phase: 'loading' | 'ready' | 'unavailable';
  view?: Session;
  generation: number;
};
let state: State = { phase: 'loading', generation: 0 };
let requestVersion = 0;
let enabled = false;
const listeners = new Set<() => void>();
export const authState = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  snapshot: () => state,
};
function publish(next: State) {
  state = next;
  for (const listener of listeners) listener();
}
export function authenticatedMode() {
  return enabled;
}
export function enableAuthentication() {
  const first = !enabled;
  enabled = true;
  return first;
}
export function invalidateAuthentication() {
  if (!enabled) return;
  ++requestVersion;
  publish({ phase: 'unavailable', generation: state.generation + 1 });
}
export async function refreshAuthentication() {
  const ticket = ++requestVersion;
  // Withhold while current authority is being established.
  publish({ phase: 'loading', generation: state.generation + 1 });
  try {
    const response = await fetch('/api/auth/session', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Account status unavailable');
    const view = (await response.json()) as Session;
    if (view.mode !== 'local_authenticated')
      throw new Error('Identity mode changed');
    if (ticket === requestVersion)
      publish({ phase: 'ready', view, generation: state.generation + 1 });
  } catch {
    if (ticket === requestVersion)
      publish({ phase: 'unavailable', generation: state.generation + 1 });
  }
}
export async function accountRequest<T>(
  path: string,
  body: unknown = {},
): Promise<T> {
  const csrf = state.view?.csrf;
  const generation = state.generation;
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-DIS-OS-CSRF': csrf ?? '',
      },
      body: JSON.stringify(body),
    });
  } catch {
    if (generation === state.generation) invalidateAuthentication();
    throw new Error(
      'Account service unavailable; protected content withheld. Reload account status.',
    );
  }
  if (generation !== state.generation)
    throw new Error('Account context changed; reload account status.');
  const data = (await response.json()) as T & { detail?: string };
  if (!response.ok) {
    if ([401, 403].includes(response.status) || response.status >= 500)
      invalidateAuthentication();
    throw new Error(
      typeof data.detail === 'string'
        ? data.detail
        : 'Account action unavailable.',
    );
  }
  return data;
}
export function protectedRequest(init: RequestInit) {
  const generation = state.generation;
  if (!enabled) return { init, generation };
  const headers = new Headers(init.headers);
  headers.delete('Authorization');
  headers.set('X-DIS-OS-CSRF', state.view?.csrf ?? '');
  return {
    init: { ...init, headers, credentials: 'same-origin' as const },
    generation,
  };
}
export function acceptProtectedResponse(
  response: Response,
  generation: number,
) {
  if (!enabled) return;
  if (generation !== state.generation)
    throw new Error('Account context changed; response withheld.');
  const session = response.headers.get('X-DIS-OS-Session');
  if (
    [401, 403, 404, 503].includes(response.status) ||
    session !== state.view?.session_id
  ) {
    invalidateAuthentication();
    throw new Error(
      'Current access could not be verified. Reload account status.',
    );
  }
}
