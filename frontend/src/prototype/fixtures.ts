export const stages = [
  ['overview', 'Overview'],
  ['evidence', 'Evidence'],
  ['analysis', 'Analysis & council'],
  ['compare', 'Compare'],
  ['choice', 'Your choice'],
  ['roadmap', 'Roadmap & outcomes'],
] as const;
export type Stage = (typeof stages)[number][0];
export const cases = [
  {
    id: 'meridian',
    name: 'Meridian workshops',
    question:
      'Should Meridian expand its workshop, or test demand with a smaller pilot first?',
    category: 'Capacity',
    state: 'Needs review',
    owner: 'Fictional Maya',
    options: ['Run a small pilot', 'Expand the workshop'],
    source: 'Fictional capacity note',
    excerpts: {
      '1': 'A small trial could use the existing room, subject to an owner checking availability.',
      '3': 'Room availability remains unconfirmed. A named owner must check before any trial.',
    },
    unknown: 'Room availability and supplier costs',
    assumption: 'A small trial may reveal useful demand signals.',
    risk: 'Expansion introduces a larger commitment before demand is understood.',
  },
  {
    id: 'harbour',
    name: 'Harbour supplies',
    question:
      'Should Harbour trial a second supplier before changing its supply arrangement?',
    category: 'Supply',
    state: 'In progress',
    owner: 'Fictional Sam',
    options: ['Trial a second supplier', 'Keep the current arrangement'],
    source: 'Fictional supplier note',
    excerpts: {
      '1': 'A second supplier could be trialled if an owner confirms the quality review.',
      '3': 'Quality review and supplier terms remain unconfirmed. A named owner must check before a trial.',
    },
    unknown: 'Quality review and supplier terms',
    assumption: 'A trial may expose delivery trade-offs.',
    risk: 'Keeping one arrangement leaves the alternatives untested.',
  },
] as const;
export type CaseId = (typeof cases)[number]['id'];
export type Version = '1' | '3';
export type Appearance = 'light' | 'dark' | 'system';
export const appearanceKey = 'dis-os-prototype-appearance';
export type Route = {
  screen: 'home' | 'decisions' | 'references' | 'activity' | 'settings';
  caseId?: CaseId;
  stage?: Stage;
  version?: Version;
};
export function parseRoute(hash: string): Route | null {
  const parts = hash.replace(/^#\/?/, '').split('/');
  if (!parts[0]) return { screen: 'home' };
  if (
    parts.length === 1 &&
    ['home', 'decisions', 'references', 'activity', 'settings'].includes(
      parts[0],
    )
  )
    return { screen: parts[0] as Route['screen'] };
  const caseId = cases.find((c) => c.id === parts[1])?.id;
  if (
    caseId &&
    parts[0] === 'decisions' &&
    parts.length === 3 &&
    stages.some((s) => s[0] === parts[2])
  )
    return { screen: 'decisions', caseId, stage: parts[2] as Stage };
  if (
    caseId &&
    parts[0] === 'references' &&
    parts.length === 3 &&
    ['1', '3'].includes(parts[2])
  )
    return { screen: 'references', caseId, version: parts[2] as Version };
  return null;
}
export const caseURL = (id: CaseId, stage: Stage = 'overview') =>
  `#/decisions/${id}/${stage}`;
export const referenceURL = (id: CaseId, version: Version) =>
  `#/references/${id}/${version}`;
