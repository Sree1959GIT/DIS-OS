import { expect, it } from 'vitest';
import {
  complexIntent,
  emptyDialogue,
  promptFor,
  reply,
  simpleIntent,
  contextMatches,
} from './advisor-dialogue';

it('asks for specificity, never requires invented options, and keeps continuity', () => {
  let d = reply(emptyDialogue(), 'Help me');
  expect(promptFor(d)).toBe('specific');
  d = reply(d, simpleIntent);
  expect(promptFor(d)).toBe('impact');
  d = reply(d, 'Small reversible choice', 'simple');
  expect(promptFor(d)).toBe('goal');
  d = reply(d, 'Fewer interruptions');
  expect(promptFor(d)).toBe('reflect');
  expect(
    d.turns.filter((t) => t.speaker === 'user').map((t) => t.text),
  ).toEqual([
    'Help me',
    simpleIntent,
    'Small reversible choice',
    'Fewer interruptions',
  ]);
  expect(d.understanding).not.toHaveProperty('options');
});

it('changes follow-ups for complex intent, known context and explicit unknowns', () => {
  let d = reply(emptyDialogue(), complexIntent);
  d = reply(d, 'Complex costs and people', 'complex');
  const context = { goal: 'Preserve capacity', constraints: ['No spending'] };
  expect(promptFor(d, context)).toBe('uncertainty');
  expect(promptFor(d)).toBe('goal');
  d = reply(d, 'Leave unknown', undefined, context);
  expect(promptFor(d, context)).toBe('reflect');
  expect(d.understanding.uncertainties).toEqual([]);
  expect(d.explicitUnknowns).toEqual(['uncertainties']);
  expect(promptFor(d)).toBe('goal'); // removing context never leaves its goal behind
});

it('bounds turns without silently truncating history and labels word matching honestly', () => {
  const d = emptyDialogue();
  d.turns = Array.from({ length: 40 }, () => ({
    speaker: 'user',
    kind: 'user_statement',
    text: 'Fictional statement',
  }));
  expect(reply(d, 'Another message')).toBe(d);
  expect(contextMatches('Overseas office capacity', 'Saved office pilot')).toBe(
    true,
  );
  expect(
    contextMatches('Overseas office capacity', 'Team weekly meeting'),
  ).toBe(false);
});
