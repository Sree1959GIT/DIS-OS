import { useSyncExternalStore } from 'react';
import {
  acceptProtectedResponse,
  authenticatedMode,
  invalidateAuthentication,
  protectedRequest,
  authState,
} from './auth-state';

type Mode = 'memory' | 'sqlite' | undefined;
let mode: Mode;
let generation = 0;
const listeners = new Set<() => void>();
function publish(next: Mode) {
  mode = next;
  for (const listener of listeners) listener();
}
authState.subscribe(() => {
  if (authenticatedMode()) {
    ++generation;
    publish(undefined);
  }
});

// Metadata travels on the data response itself. No health polling, second
// request, or persistent browser state. Only the newest request may publish.
export async function connectedFetch(input: string, init: RequestInit) {
  const ticket = ++generation;
  const protectedInit = protectedRequest(init);
  publish(undefined);
  try {
    const response = await fetch(input, protectedInit.init);
    acceptProtectedResponse(response, protectedInit.generation);
    if (ticket === generation && !init.signal?.aborted) {
      const value = response.headers.get('X-DIS-OS-Storage-Mode');
      const schema = response.headers.get('X-DIS-OS-Storage-Schema');
      publish(
        response.ok && value === 'sqlite' && (schema === '1' || schema === '2')
          ? 'sqlite'
          : response.ok && value === 'memory' && schema === 'none'
            ? 'memory'
            : undefined,
      );
    }
    return response;
  } catch (error) {
    if (
      authenticatedMode() &&
      !init.signal?.aborted &&
      protectedInit.generation === authState.snapshot().generation
    )
      invalidateAuthentication();
    if (ticket === generation) publish(undefined);
    throw error;
  }
}

export function useStorageMode() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => mode,
  );
}
