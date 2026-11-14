import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const record = {
  id: '1',
  title: 'Demo workspace brief',
  domain: 'case_context',
  lifecycle: 'canonical',
  authority: 'authoritative',
  version: 1,
  owner_id: 'synthetic-owner',
  owner_name: 'Demo evidence steward',
  source: {
    title: 'Synthetic Sprint 0 sample',
    reference: 'synthetic:seed/1',
    kind: 'synthetic',
  },
  freshness: {
    created_at: '2026-10-01T00:00:00Z',
    effective_at: '2026-10-01T00:00:00Z',
    review_at: '2026-12-01T00:00:00Z',
    expires_at: '2026-12-08T00:00:00Z',
  },
  access_class: 'internal',
};

function mockApi(records = [record]) {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (url: string) =>
        new Response(
          JSON.stringify(
            url.endsWith('workspace')
              ? {
                  name: 'Synthetic business workspace',
                  role: 'viewer',
                  demo: true,
                }
              : { schema_version: '1.0', records },
          ),
          { status: 200 },
        ),
    ),
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('workspace shell', () => {
  it('shows a loading state before the API responds', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Opening your demo workspace',
    );
  });

  it('renders synthetic records, six areas and accessible provenance', async () => {
    mockApi();
    render(<App />);
    expect(await screen.findByText('Demo workspace brief')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(6);
    await userEvent.click(screen.getByText('Demo workspace brief'));
    expect(screen.getByText('synthetic:seed/1')).toBeVisible();
    expect(
      screen.getByText(/does not support a real business claim/),
    ).toBeVisible();
    expect(fetch).toHaveBeenCalledWith(
      '/api/context-registry',
      expect.objectContaining({
        headers: { Authorization: 'Bearer demo-viewer' },
      }),
    );
  });

  it('shows an empty result without inventing records', async () => {
    mockApi([]);
    render(<App />);
    expect(
      await screen.findByText('No records are available to this role.'),
    ).toBeInTheDocument();
  });

  it('handles API failure and recovers on retry', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 503 })),
    );
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Check that the local API is running.',
    );
    mockApi();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Demo workspace brief')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('gives a clear access error on denied sessions', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 403 })),
    );
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This demo session cannot open the workspace.',
    );
  });
});
