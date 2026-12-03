import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { BusinessAnalyst } from './BusinessAnalyst';
import type { Workspace } from './case-api';

const workspace = {
  case: { id: 'fictional-case', version: 1 },
  can_edit: true,
} as Workspace;
const steward = 'steward';
const viewer = 'viewer';
afterEach(() => vi.unstubAllGlobals());
test('late completed approval cannot replace a newer cancel denial', async () => {
  const record = {
    id: 'review',
    version: 1,
    digest: 'snapshot',
    inputs: {
      case: {
        version: 1,
        question: 'Fictional?',
        options: ['A', 'B'],
        constraints: [],
      },
      assumptions: [],
    },
    status: 'preview',
  };
  let release!: (value: Response) => void;
  const held = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          available: true,
          setup_message: 'Mock configured',
          records: [],
        }),
      ),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify(record)))
    .mockReturnValueOnce(held)
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ detail: 'Newer cancellation access denied' }),
        { status: 403 },
      ),
    );
  vi.stubGlobal('fetch', fetch);
  render(<BusinessAnalyst workspace={workspace} role={steward} />);
  fireEvent.click(screen.getByText('Optional Business Analyst (Groq)'));
  await screen.findByText('Mock configured');
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Preview exact Business Analyst inputs',
    }),
  );
  await screen.findByRole('heading', { name: 'Review before approving' });
  fireEvent.change(screen.getByLabelText('Approval reason'), {
    target: { value: 'Fictional explicit approval' },
  });
  fireEvent.submit(screen.getByRole('form', { name: 'Approve Groq request' }));
  await screen.findByRole('button', {
    name: 'Cancel Business Analyst request',
  });
  fireEvent.click(
    screen.getByRole('button', { name: 'Cancel Business Analyst request' }),
  );
  await screen.findByRole('alert');
  await act(async () =>
    release(new Response(JSON.stringify({ ...record, status: 'completed' }))),
  );
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Newer cancellation access denied',
  );
  expect(screen.queryByText(/Groq — completed/)).not.toBeInTheDocument();
});
test('older allowed directory cannot restore BA history after newer denial', async () => {
  let release!: (response: Response) => void;
  const held = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const fetch = vi
    .fn()
    .mockReturnValueOnce(held)
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Current access denied' }), {
        status: 403,
      }),
    );
  vi.stubGlobal('fetch', fetch);
  render(<BusinessAnalyst workspace={workspace} role={steward} />);
  fireEvent.click(screen.getByText('Optional Business Analyst (Groq)'));
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  fireEvent.click(
    screen.getByRole('button', { name: 'Refresh Business Analyst history' }),
  );
  await screen.findByRole('alert');
  await act(async () =>
    release(
      new Response(
        JSON.stringify({
          available: true,
          setup_message: 'PROTECTED_OLD_SETUP',
          records: [],
        }),
      ),
    ),
  );
  expect(screen.queryByText('PROTECTED_OLD_SETUP')).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Current access denied');
});

test('closing the protected view prevents late setup from returning on reopen', async () => {
  let release!: (response: Response) => void;
  const held = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const fetch = vi
    .fn()
    .mockReturnValueOnce(held)
    .mockResolvedValue(
      new Response(
        JSON.stringify({
          available: false,
          setup_message: 'Current setup unavailable',
          records: [],
        }),
      ),
    );
  vi.stubGlobal('fetch', fetch);
  const { rerender } = render(
    <BusinessAnalyst key="steward" workspace={workspace} role={steward} />,
  );
  fireEvent.click(screen.getByText('Optional Business Analyst (Groq)'));
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  rerender(
    <BusinessAnalyst key="viewer" workspace={workspace} role={viewer} />,
  );
  fireEvent.click(screen.getByText('Optional Business Analyst (Groq)'));
  await screen.findByText('Current setup unavailable');
  await act(async () =>
    release(
      new Response(
        JSON.stringify({
          available: true,
          setup_message: 'PROTECTED_OLD_SETUP',
          records: [],
        }),
      ),
    ),
  );
  expect(screen.queryByText('PROTECTED_OLD_SETUP')).not.toBeInTheDocument();
});
