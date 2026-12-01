import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { AuthenticatedAccess } from './AuthenticatedAccess';
import { invalidateAuthentication } from './auth-state';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.querySelector('meta[name="dis-os-identity"]')?.remove();
});

it('ordinary tab return preserves a same-context draft, while identity invalidation clears it', async () => {
  class IsolatedChannel {
    onmessage: ((event: MessageEvent) => void) | null = null;
    closed = false;
    close() {
      this.closed = true;
    }
  }
  vi.stubGlobal('BroadcastChannel', IsolatedChannel);
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  const metadata = document.createElement('meta');
  metadata.name = 'dis-os-identity';
  metadata.content = 'local_authenticated';
  document.head.append(metadata);
  const fetch = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        mode: 'local_authenticated',
        status: 'active',
        user_id: 'fictional-user',
        display_name: 'Fictional user',
        csrf: 'fixture-csrf',
        session_id: 'fixture-session',
        memberships: [],
        active_membership: {
          id: 'fixture-membership',
          version: 1,
          workspace_id: 'fixture-workspace',
          role: 'analyst',
        },
        idle_expires: new Date(Date.now() + 1800000).toISOString(),
        absolute_expires: new Date(Date.now() + 28800000).toISOString(),
      }),
    ),
  );
  vi.stubGlobal('fetch', fetch);
  render(
    <AuthenticatedAccess>
      {() => (
        <label>
          Unsaved correction
          <input defaultValue="" />
        </label>
      )}
    </AuthenticatedAccess>,
  );
  const draft = await screen.findByLabelText('Unsaved correction');
  await userEvent.type(draft, 'Retain the corrected fictional date');
  fireEvent(document, new Event('visibilitychange'));
  expect(draft).toHaveValue('Retain the corrected fictional date');
  expect(fetch).toHaveBeenCalledTimes(1);
  act(() => invalidateAuthentication());
  expect(screen.queryByLabelText('Unsaved correction')).not.toBeInTheDocument();
});
