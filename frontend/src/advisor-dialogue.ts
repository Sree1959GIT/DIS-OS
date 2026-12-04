import type { AdvisorInput, Understanding } from './advisor-api';

export type Prompt =
  | 'opening'
  | 'specific'
  | 'impact'
  | 'goal'
  | 'constraints'
  | 'uncertainty'
  | 'timing'
  | 'reflect';
export type Dialogue = {
  confirmed?: boolean;
  explicitUnknowns?: AdvisorInput['unknown_fields'];
  understanding: Understanding;
  impact?: AdvisorInput['impact'];
  turns: AdvisorInput['transcript'];
  answered: Prompt[];
};
export const emptyDialogue = (): Dialogue => ({
  understanding: {},
  turns: [],
  answered: [],
});
export const simpleIntent =
  'Should our fictional team use a short weekly meeting or an asynchronous update?';
export const complexIntent =
  'Should our fictional studio open an overseas office while protecting our budget and existing team?';

export function promptFor(
  state: Dialogue,
  context: Understanding = {},
): Prompt {
  const u = { ...context, ...state.understanding };
  if (!u.question) return 'opening';
  if (
    u.question.trim().split(/\s+/).length < 5 &&
    !state.answered.includes('specific')
  )
    return 'specific';
  if (!state.impact) return 'impact';
  if (!u.goal && !state.answered.includes('goal')) return 'goal';
  if (state.impact === 'complex') {
    if (
      /budget|cost|capacity|resources|team/i.test(u.question) &&
      !u.constraints?.length &&
      !state.answered.includes('constraints')
    )
      return 'constraints';
    if (!u.uncertainties?.length && !state.answered.includes('uncertainty'))
      return 'uncertainty';
    if (
      /urgent|deadline|when|timing/i.test(u.question) &&
      !u.timing &&
      !state.answered.includes('timing')
    )
      return 'timing';
  }
  return 'reflect';
}
export const prompts: Record<Prompt, string> = {
  opening:
    'What decision are you facing? You can start with a general question.',
  specific:
    'Let’s make that concrete. What business choice or question would you like to clarify? You do not need to invent alternatives.',
  impact:
    'How much is at stake? Is this a small, reversible choice, or does it involve costs, other people or lasting risks? You can also say you are not sure.',
  goal: 'What would a useful outcome look like for you? A short answer is enough; you may leave it unknown.',
  constraints:
    'You mentioned a team, budget, costs or capacity. What must this decision protect? Leave numbers unknown if you do not have them.',
  uncertainty:
    'What is the most important thing you still need to learn? This helps decide whether an evidence or risk perspective would be useful.',
  timing:
    'Is there a real decision or review deadline? We will not infer one from your question.',
  reflect:
    'Here is the decision as I currently understand it. Is this right, or would you like to correct it before we propose any work?',
};
export function reply(
  state: Dialogue,
  text: string,
  impact?: AdvisorInput['impact'],
  context: Understanding = {},
): Dialogue {
  const current = promptFor(state, context);
  if (state.turns.length > 38) return state;
  const u = { ...state.understanding };
  const value = text.trim();
  if (!value) return state;
  if (current === 'opening' || current === 'specific') u.question = value;
  if (current === 'goal') u.goal = value === 'Leave unknown' ? null : value;
  if (current === 'constraints')
    u.constraints = value === 'Leave unknown' ? [] : [value];
  if (current === 'uncertainty')
    u.uncertainties = value === 'Leave unknown' ? [] : [value];
  if (current === 'timing') u.timing = value === 'Leave unknown' ? null : value;
  const field = (
    {
      opening: 'question',
      specific: 'question',
      goal: 'goal',
      constraints: 'constraints',
      uncertainty: 'uncertainties',
      timing: 'timing',
    } as Partial<
      Record<Prompt, NonNullable<AdvisorInput['unknown_fields']>[number]>
    >
  )[current];
  const cleared = new Set(state.explicitUnknowns ?? []);
  if (field) {
    if (
      value === 'Leave unknown' &&
      current !== 'opening' &&
      current !== 'specific'
    )
      cleared.add(field);
    else cleared.delete(field);
  }
  return {
    understanding: u,
    explicitUnknowns: [...cleared],
    impact: impact ?? state.impact,
    answered: [...state.answered, current],
    turns: [
      ...state.turns,
      { speaker: 'advisor', kind: 'offline_prompt', text: prompts[current] },
      { speaker: 'user', kind: 'user_statement', text: value },
    ] as AdvisorInput['transcript'],
  };
}
export function suggestedRoles(
  impact: Dialogue['impact'],
  more = false,
): string[] {
  return impact === 'complex' || more
    ? ['business_analyst', 'risk_advocate', 'verifier', 'advisor']
    : ['conversation_advisor'];
}
export function contextMatches(question: string, candidate: string): boolean {
  const words = question.toLocaleLowerCase().match(/[a-z]{4,}/g) ?? [];
  const meaningful = words.filter(
    (w) =>
      ![
        'should',
        'would',
        'could',
        'fictional',
        'decision',
        'which',
        'about',
        'their',
        'there',
      ].includes(w),
  );
  return (
    !meaningful.length ||
    meaningful.some((word) => candidate.toLocaleLowerCase().includes(word))
  );
}
