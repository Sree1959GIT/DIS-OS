import type { components } from './api.generated';
import { authState } from './auth-state';
type Management = components['schemas']['ManagementView'];

// Request order and the exact authentication snapshot own publication, including
// asynchronous body parsing. Aborting transport alone cannot enforce ownership.
export class ManagementLoader {
  private sequence = 0;
  private disposed = false;
  constructor(
    private publish: (data: Management | undefined) => void,
    private error: (message: string) => void,
  ) {}
  dispose() {
    this.disposed = true;
    ++this.sequence;
  }
  async load() {
    const ticket = ++this.sequence;
    const owner = authState.snapshot();
    const current = () =>
      !this.disposed &&
      ticket === this.sequence &&
      owner === authState.snapshot() &&
      owner.phase === 'ready' &&
      owner.view?.management === true;
    if (!current()) return;
    this.publish(undefined);
    try {
      const response = await fetch('/api/auth/management', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!current()) return;
      if (!response.ok)
        throw new Error(
          'Recent sign-in and explicit management capability required.',
        );
      const next = (await response.json()) as Management;
      if (!current()) return;
      this.publish(next);
      this.error('');
    } catch (cause) {
      if (!current()) return;
      this.publish(undefined);
      this.error(
        cause instanceof Error ? cause.message : 'Account request unavailable.',
      );
    }
  }
}
