import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { StorageNotice } from './StorageNotice';

afterEach(() => vi.unstubAllGlobals());

it.each(['memory', 'sqlite'] as const)(
  'describes actual %s storage',
  async (mode) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ storage_mode: mode }), { status: 200 }),
      ),
    );
    render(<StorageNotice />);
    expect(
      await screen.findByText(
        mode === 'sqlite' ? /Local SQLite storage/ : /In-memory storage/,
      ),
    ).toBeVisible();
    expect(
      screen.getByText(/Do not enter real or confidential data/),
    ).toBeVisible();
  },
);

it('does not promise persistence when mode is unavailable', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('', { status: 503 })),
  );
  render(<StorageNotice />);
  expect(await screen.findByText(/Storage mode unavailable/)).toBeVisible();
  expect(
    screen.queryByText(/accepted fictional work and exact history survive/),
  ).not.toBeInTheDocument();
});
