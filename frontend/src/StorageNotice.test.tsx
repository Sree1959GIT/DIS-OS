import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { StorageNotice } from './StorageNotice';
import { connectedFetch } from './storage-status';

const reply = (mode: string, schema = mode === 'sqlite' ? '1' : 'none') =>
  new Response('{}', {
    headers: {
      'X-DIS-OS-Storage-Mode': mode,
      'X-DIS-OS-Storage-Schema': schema,
    },
  });
afterEach(() => vi.unstubAllGlobals());

it('reconciles both directions on data responses without health requests', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(<StorageNotice />);
  for (const mode of ['sqlite', 'memory', 'sqlite']) {
    fetcher.mockResolvedValueOnce(reply(mode));
    await act(async () => {
      await connectedFetch('/api/cases', {});
    });
    expect(screen.getByLabelText('Storage mode')).toHaveTextContent(
      mode === 'sqlite' ? 'Local SQLite storage' : 'In-memory storage',
    );
  }
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(screen.getByLabelText('Storage mode')).toHaveTextContent(
    'Do not enter real or confidential data',
  );
});

it('fails closed on outage, failed/missing/invalid metadata and recovers', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(<StorageNotice />);
  fetcher.mockResolvedValueOnce(reply('sqlite'));
  await act(async () => {
    await connectedFetch('/api/cases', {});
  });
  fetcher.mockRejectedValueOnce(new Error('offline'));
  await act(async () => {
    await expect(connectedFetch('/api/cases', {})).rejects.toThrow('offline');
  });
  expect(screen.getByLabelText('Storage mode')).toHaveTextContent(
    'Storage mode unavailable',
  );
  for (const response of [
    new Response('{}'),
    reply('unknown'),
    reply('sqlite', '999'),
    new Response('{}', { status: 503 }),
  ]) {
    fetcher.mockResolvedValueOnce(response);
    await act(async () => {
      await connectedFetch('/api/cases', {});
    });
    expect(screen.getByLabelText('Storage mode')).toHaveTextContent(
      'Storage mode unavailable',
    );
  }
  fetcher.mockResolvedValueOnce(reply('memory'));
  await act(async () => {
    await connectedFetch('/api/cases', {});
  });
  expect(screen.getByLabelText('Storage mode')).toHaveTextContent(
    'In-memory storage',
  );
});

it('clears pending status and ignores old success/failure and aborted responses', async () => {
  let resolveOld!: (r: Response) => void;
  let rejectOld!: (e: Error) => void;
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(<StorageNotice />);
  for (const lateFailure of [false, true]) {
    fetcher.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve, reject) => {
          resolveOld = resolve;
          rejectOld = reject;
        }),
    );
    let pending!: Promise<Response>;
    act(() => {
      pending = connectedFetch('/api/cases?old', {});
    });
    expect(screen.getByLabelText('Storage mode')).toHaveTextContent(
      'Storage mode unavailable',
    );
    fetcher.mockResolvedValueOnce(reply('memory'));
    await act(async () => {
      await connectedFetch('/api/cases?new', {});
    });
    await act(async () => {
      if (lateFailure) {
        rejectOld(new Error('late failure'));
        await pending.catch(() => {});
      } else {
        resolveOld(reply('sqlite'));
        await pending;
      }
    });
    expect(screen.getByLabelText('Storage mode')).toHaveTextContent(
      'In-memory storage',
    );
  }
  const controller = new AbortController();
  controller.abort();
  fetcher.mockResolvedValueOnce(reply('sqlite'));
  await act(async () => {
    await connectedFetch('/api/cases', { signal: controller.signal });
  });
  expect(screen.getByLabelText('Storage mode')).toHaveTextContent(
    'Storage mode unavailable',
  );
});
