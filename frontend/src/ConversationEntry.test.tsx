import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ConversationEntry } from './ConversationEntry';
import {
  advisorApi,
  type AdvisorProposal,
  type ContextSelection,
  type Understanding,
} from './advisor-api';

vi.mock('./advisor-api', async (original) => ({
  ...(await original<typeof import('./advisor-api')>()),
  advisorApi: { list: vi.fn(async () => []), preview: vi.fn() },
}));
vi.mock('./ConversationContext', () => ({
  ConversationContext: ({
    onUse,
  }: {
    onUse: (context: ContextSelection[], values: Understanding) => void;
  }) => (
    <>
      <p>Scoped context panel</p>
      <button
        onClick={() =>
          onUse(
            [
              {
                case: {
                  record_id: '00000000-0000-0000-0000-000000000123',
                  version: 1,
                },
                fields: ['goal', 'constraints', 'assumptions'],
                memory: [],
                current_confirmed: true,
              },
            ],
            {
              goal: 'Saved derived goal',
              constraints: ['Protect capacity'],
              assumptions: ['Saved context assumption'],
            },
          )
        }
      >
        Review saved context fixture
      </button>
    </>
  ),
}));
afterEach(() => {
  vi.clearAllMocks();
  history.replaceState(null, '', '/');
});
async function simple() {
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', { name: 'Try a simple fictional decision' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Small and reversible' }),
  );
  await user.type(screen.getByLabelText('Your reply'), 'Fewer interruptions');
  await user.click(screen.getByRole('button', { name: 'Send reply' }));
  await user.click(
    screen.getByRole('button', { name: 'Yes, that captures my decision' }),
  );
  return user;
}

it('supports an anonymous conversation and correction without inventing a profile or options', async () => {
  render(<ConversationEntry />);
  const user = await simple();
  expect(
    screen.getByText(/Provisional offline suggestion: One-to-one advisor/),
  ).toBeVisible();
  expect(screen.getByText(/no remembered profile/)).toBeVisible();
  expect(advisorApi.preview).not.toHaveBeenCalled();
  await user.click(
    screen.getByRole('button', { name: 'Correct intent before planning' }),
  );
  await user.clear(screen.getByLabelText('Correct goal'));
  await user.type(
    screen.getByLabelText('Correct goal'),
    'A corrected user goal',
  );
  await user.click(
    screen.getByRole('button', { name: 'Review corrected understanding' }),
  );
  expect(screen.getByText('A corrected user goal')).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Yes, that captures my decision' }),
  ).toBeVisible();
});

it('cancelled late previews cannot republish success or restore a valid scope', async () => {
  let resolve!: (value: AdvisorProposal) => void;
  vi.mocked(advisorApi.preview).mockReturnValue(
    new Promise((r) => {
      resolve = r;
    }),
  );
  render(<ConversationEntry />);
  const user = await simple();
  await user.click(
    screen.getByRole('button', {
      name: 'Review and save the proposal in a workspace',
    }),
  );
  expect(
    screen.getByRole('button', { name: 'Update team proposal' }),
  ).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Update team proposal' }),
  );
  await user.click(screen.getByRole('button', { name: 'Stop waiting' }));
  await act(async () =>
    resolve({
      mode: 'one_to_one',
      explanation: 'Obsolete private success',
      summary: {
        question: 'Old scope',
        assumptions: [],
        constraints: [],
        uncertainties: [],
      },
      contexts: [],
      perspectives: [],
      missing_information: [],
      omissions: [],
      digest: '0'.repeat(64),
      execution_allowed: false,
      schema_version: 'advisor-plan-1.0',
      policy_version: 'advisor-rules-1.0',
      limits: {
        duration_ms: 1000,
        cost_microusd: 100,
        token_units: 4000,
        concurrency: 2,
      },
    } as AdvisorProposal),
  );
  expect(
    screen.queryByText('Obsolete private success'),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('form', { name: 'Save proposed team' }),
  ).not.toBeInTheDocument();
  expect(screen.getByText(/Stopped waiting/)).toBeVisible();
});

it('clearing a saved assumption remains explicit, and unrelated correction never adopts derived context', async () => {
  vi.mocked(advisorApi.preview).mockReturnValue(new Promise(() => {}));
  render(<ConversationEntry />);
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', {
      name: 'Use permitted saved context or sign in',
    }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Try a complex fictional decision' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Review saved context fixture' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Costs, people or lasting risks' }),
  );
  await user.click(screen.getByRole('button', { name: 'Leave unknown' }));
  await user.click(
    screen.getByRole('button', { name: 'Yes, that captures my decision' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Correct intent before planning' }),
  );
  await user.clear(screen.getByLabelText('Correct assumptions'));
  await user.click(
    screen.getByRole('button', { name: 'Review corrected understanding' }),
  );
  expect(
    screen.queryByText('Saved context assumption', { exact: true }),
  ).not.toBeInTheDocument();
  expect(screen.getByText('Saved derived goal', { exact: true })).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Yes, that captures my decision' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Update team proposal' }),
  );
  const input = vi.mocked(advisorApi.preview).mock.calls.at(-1)![1];
  expect(input.unknown_fields).toContain('assumptions');
  expect(input.understanding.goal).toBeUndefined();
  expect(input.understanding.constraints).toEqual([]);
  await user.click(screen.getByRole('button', { name: 'Stop waiting' }));
  await user.click(
    screen.getByRole('button', { name: 'Exclude all saved context' }),
  );
  expect(
    screen.queryByText('Saved derived goal', { exact: true }),
  ).not.toBeInTheDocument();
});
