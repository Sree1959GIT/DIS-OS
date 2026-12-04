import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { CaseAdvisor } from './CaseAdvisor';
import { casesApi, type Workspace } from './case-api';

vi.mock('./case-api', async (original) => ({
  ...(await original<typeof import('./case-api')>()),
  casesApi: { open: vi.fn() },
}));
vi.mock('./CaseWorkspace', () => ({ CaseEvidence: () => null }));
vi.mock('./CouncilWorkspace', () => ({ CouncilWorkspace: () => null }));
vi.mock('./DecisionWorkspace', () => ({ DecisionWorkspace: () => null }));
vi.mock('./ReviewWorkspace', () => ({ ReviewWorkspace: () => null }));
vi.mock('./QuantitativeWorkspace', () => ({
  QuantitativeWorkspace: () => null,
}));
vi.mock('./StorageNotice', () => ({ StorageNotice: () => null }));
const workspace = {
  case: {
    id: 'fictional',
    question: 'Protected fictional question',
    version: 1,
    options: ['A', 'B'],
    constraints: [],
    intent: null,
  },
  memory: [],
  claims: [],
  can_edit: true,
  can_audit: false,
  missing_information: [],
} as unknown as Workspace;
function deferred() {
  let resolve!: (value: Workspace) => void;
  const promise = new Promise<Workspace>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
afterEach(() => {
  vi.resetAllMocks();
  history.replaceState(null, '', '/');
});

it('withholds current content after denial and rejects an older successful response', async () => {
  history.replaceState(null, '', '/?view=advisor&case=fictional');
  const held = deferred();
  vi.mocked(casesApi.open)
    .mockResolvedValueOnce(workspace)
    .mockReturnValueOnce(held.promise)
    .mockRejectedValueOnce(new Error('Current access denied'))
    .mockResolvedValueOnce(workspace);
  render(<CaseAdvisor />);
  await screen.findByRole('heading', { name: workspace.case.question });
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Reload advisor case' }));
  await user.click(screen.getByRole('button', { name: 'Reload advisor case' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Current access denied',
  );
  await act(async () => held.resolve(workspace));
  expect(
    screen.queryByRole('heading', { name: workspace.case.question }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Current access denied');
  await user.click(screen.getByRole('button', { name: 'Reload advisor case' }));
  expect(
    await screen.findByRole('heading', { name: workspace.case.question }),
  ).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('role change discards the old pending response and clears protected context', async () => {
  const held = deferred();
  vi.mocked(casesApi.open)
    .mockReturnValueOnce(held.promise)
    .mockRejectedValueOnce(new Error('Viewer denied'));
  render(<CaseAdvisor />);
  await userEvent.selectOptions(
    screen.getByLabelText('Local demo session'),
    'viewer',
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('Viewer denied');
  await act(async () => held.resolve(workspace));
  expect(
    screen.queryByRole('heading', { name: workspace.case.question }),
  ).not.toBeInTheDocument();
});
