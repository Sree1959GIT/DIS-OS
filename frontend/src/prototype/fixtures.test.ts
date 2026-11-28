import { describe, expect, it } from 'vitest';
import { caseURL, parseRoute, referenceURL } from './fixtures';

describe('isolated prototype route contract', () => {
  it('resolves stable public fixture and exact version routes without query content', () => {
    expect(parseRoute('')).toEqual({ screen: 'home' });
    expect(parseRoute(caseURL('meridian', 'choice'))).toEqual({
      screen: 'decisions',
      caseId: 'meridian',
      stage: 'choice',
    });
    expect(parseRoute(referenceURL('harbour', '1'))).toEqual({
      screen: 'references',
      caseId: 'harbour',
      version: '1',
    });
    expect(parseRoute('#/settings')).toEqual({ screen: 'settings' });
  });
  it('fails visibly for unknown cases, stages, extra paths and unsupported versions', () => {
    for (const route of [
      '#/decisions/private-case/choice',
      '#/decisions/meridian/admin',
      '#/references/meridian/2',
      '#/settings/secret',
      '#journey-main',
    ])
      expect(parseRoute(route)).toBeNull();
  });
});
