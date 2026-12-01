import { afterEach, expect, it, vi } from 'vitest';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'X-DIS-OS-Session': 'session-a' },
  });
async function setup() {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  fetch.mockResolvedValueOnce(
    response({
      mode: 'local_authenticated',
      status: 'pending',
      management: true,
      session_id: 'session-a',
    }),
  );
  const auth = await import('./auth-state');
  auth.enableAuthentication();
  await auth.refreshAuthentication();
  const { ManagementLoader } = await import('./management-loader');
  const publish = vi.fn(),
    error = vi.fn();
  return {
    fetch,
    auth,
    publish,
    error,
    loader: new ManagementLoader(publish, error),
  };
}
it('held success cannot restore data or clear a newer denial; current recovery can', async () => {
  const h = await setup();
  let release!: (r: Response) => void;
  h.fetch.mockImplementationOnce(
    () =>
      new Promise<Response>((r) => {
        release = r;
      }),
  );
  const old = h.loader.load();
  h.fetch.mockResolvedValueOnce(response({}, 401));
  await h.loader.load();
  expect(h.publish).toHaveBeenLastCalledWith(undefined);
  const calls = h.publish.mock.calls.length;
  release(response({ users: ['protected'] }));
  await old;
  expect(h.publish).toHaveBeenCalledTimes(calls);
  expect(h.error).toHaveBeenLastCalledWith(
    expect.stringContaining('capability'),
  );
  h.fetch.mockResolvedValueOnce(response({ users: ['current'] }));
  await h.loader.load();
  expect(h.publish).toHaveBeenLastCalledWith({ users: ['current'] });
  expect(h.error).toHaveBeenLastCalledWith('');
});
it.each(['logout', 'scope', 'unmount'])(
  'withholds late parsed content after %s',
  async (change) => {
    const h = await setup();
    let release!: (data: unknown) => void;
    h.fetch.mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ 'X-DIS-OS-Session': 'session-a' }),
      json: () =>
        new Promise((r) => {
          release = r;
        }),
    });
    const old = h.loader.load();
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    if (change === 'unmount') h.loader.dispose();
    else if (change === 'logout') h.auth.invalidateAuthentication();
    else {
      h.fetch.mockResolvedValueOnce(
        response({
          mode: 'local_authenticated',
          status: 'active',
          management: false,
          session_id: 'session-b',
        }),
      );
      await h.auth.refreshAuthentication();
    }
    const calls = h.publish.mock.calls.length;
    release({ users: ['old'] });
    await old;
    expect(h.publish).toHaveBeenCalledTimes(calls);
    expect(h.error).not.toHaveBeenCalled();
  },
);
