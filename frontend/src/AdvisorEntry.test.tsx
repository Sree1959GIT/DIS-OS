import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { AdvisorEntry, intake, officeExample } from './AdvisorEntry';

afterEach(() => vi.unstubAllGlobals());

it('explores and corrects a summary without requesting account or business data', async () => {
  const fetch = vi.fn(() => Promise.reject(new Error('Unexpected network')));
  vi.stubGlobal('fetch', fetch);
  render(<AdvisorEntry />);
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', { name: 'Try the fictional office decision' }),
  );
  await user.clear(
    screen.getByLabelText('What would a good outcome look like?'),
  );
  await user.type(
    screen.getByLabelText('What would a good outcome look like?'),
    'A corrected explicit goal',
  );
  await user.click(
    screen.getByRole('button', { name: 'Review my decision summary' }),
  );
  expect(screen.getByText('A corrected explicit goal')).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Correct my understanding' }),
  );
  expect(
    screen.getByLabelText('What would a good outcome look like?'),
  ).toHaveValue('A corrected explicit goal');
  expect(fetch).not.toHaveBeenCalled();
});

it('sends only explicitly retained context and keeps assumptions distinct from evidence', () => {
  const minimal = intake(officeExample, false);
  expect(minimal.intent).toBeNull();
  expect(minimal.constraints).toEqual([]);
  expect(minimal.options).toEqual([
    'Open a small office',
    'Serve remotely',
    'Defer expansion',
  ]);
  const saved = intake(officeExample, true);
  expect(saved.intent?.assumptions).toEqual([
    'A team member could lead a short pilot.',
    'Clients may accept remote delivery.',
  ]);
  expect(saved.intent?.uncertainties).toHaveLength(2);
  expect(saved.intent).not.toHaveProperty('evidence');
  expect(
    intake(
      {
        ...officeExample,
        outcome: '',
        timing: '',
        uncertainty: '',
        assumptions: '',
      },
      true,
    ).intent,
  ).toMatchObject({
    desired_outcome: null,
    timing: null,
    uncertainties: [],
    assumptions: [],
  });
});
