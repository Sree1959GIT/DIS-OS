import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
const view = (id = 'session-a') => ({
  mode: 'local_authenticated',
  status: 'active',
  csrf: 'csrf-not-provider-token',
  session_id: id,
  memberships: [],
  active_membership: { id: 'member', version: 1, role: 'steward' },
});
const response = (data: unknown, status = 200, session = 'session-a') =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-DIS-OS-Session': session,
      'X-DIS-OS-Storage-Mode': 'sqlite',
      'X-DIS-OS-Storage-Schema': '2',
    },
  });

it('uses opaque cookie transport/CSRF and removes the caller demo identity', async () => {
  const fetch = vi.fn().mockResolvedValue(response(view()));
  vi.stubGlobal('fetch', fetch);
  const auth = await import('./auth-state');
  auth.enableAuthentication();
  await auth.refreshAuthentication();
  const prepared = auth.protectedRequest({
    method: 'POST',
    headers: { Authorization: 'Bearer demo-steward' },
  });
  const headers = new Headers(prepared.init.headers);
  expect(headers.has('Authorization')).toBe(false);
  expect(headers.get('X-DIS-OS-CSRF')).toBe('csrf-not-provider-token');
  expect(prepared.init.credentials).toBe('same-origin');
});

it('a delayed old response cannot restore or invalidate the newer session', async () => {
  let release!: (response: Response) => void;
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(response(view()))
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          release = resolve;
        }),
    )
    .mockResolvedValueOnce(response(view('session-b')));
  vi.stubGlobal('fetch', fetch);
  const auth = await import('./auth-state');
  auth.enableAuthentication();
  await auth.refreshAuthentication();
  const { connectedFetch } = await import('./storage-status');
  const old = connectedFetch('/api/cases', {});
  const rejected = expect(old).rejects.toThrow('context changed');
  await auth.refreshAuthentication();
  release(response({ confidential: 'old scope' }));
  await rejected;
  expect(auth.authState.snapshot().view?.session_id).toBe('session-b');
  expect(auth.authState.snapshot().phase).toBe('ready');
});

it.each([401, 403, 404, 503])(
  'denial %s clears protected identity ownership',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(response(view()))
        .mockResolvedValueOnce(response({ detail: 'denied' }, status)),
    );
    const auth = await import('./auth-state');
    auth.enableAuthentication();
    await auth.refreshAuthentication();
    const { connectedFetch } = await import('./storage-status');
    await expect(connectedFetch('/api/cases/private', {})).rejects.toThrow(
      'access could not be verified',
    );
    expect(auth.authState.snapshot().view).toBeUndefined();
    expect(auth.authState.snapshot().phase).toBe('unavailable');
  },
);

it('ordinary same-context validation keeps the session and draft owner', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(response(view()))
      .mockResolvedValueOnce(response({ detail: 'correct date' }, 422)),
  );
  const auth = await import('./auth-state');
  auth.enableAuthentication();
  await auth.refreshAuthentication();
  const before = auth.authState.snapshot();
  const { connectedFetch } = await import('./storage-status');
  expect(
    (await connectedFetch('/api/cases/forecast', { method: 'POST' })).status,
  ).toBe(422);
  expect(auth.authState.snapshot()).toBe(before);
});

it('unreachable current API withholds authority and an older account lookup cannot restore it', async () => {
  let release!: (response: Response) => void;
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            release = resolve;
          }),
      )
      .mockRejectedValueOnce(new Error('offline')),
  );
  const auth = await import('./auth-state');
  auth.enableAuthentication();
  const old = auth.refreshAuthentication();
  await auth.refreshAuthentication();
  release(response(view()));
  await old;
  expect(auth.authState.snapshot().phase).toBe('unavailable');
  expect(auth.authState.snapshot().view).toBeUndefined();
});
