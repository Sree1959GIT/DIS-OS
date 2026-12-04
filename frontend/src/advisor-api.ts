import type { components } from './api.generated';
import { scopedRequest as request, type Role } from './case-api';

export type Understanding = Partial<components['schemas']['Understanding']>;
export function wireUnderstanding(
  value: Understanding,
): components['schemas']['Understanding'] {
  return {
    ...value,
    assumptions: value.assumptions ?? [],
    constraints: value.constraints ?? [],
    uncertainties: value.uncertainties ?? [],
  };
}
export type AdvisorInput = components['schemas']['AdvisorInput'];
export type AdvisorPlan = components['schemas']['AdvisorPlan'];
export type AdvisorProposal = components['schemas']['AdvisorProposal'];
export type ContextSelection = components['schemas']['ContextSelection'];
export type PlanSummary = components['schemas']['AdvisorPlanSummary'];
export type Perspective = components['schemas']['PlannedPerspective'];
export type Specialist = components['schemas']['Specialist'];

// Reuse the established identity/storage transport; encode the distinct route
// without ever accepting a caller-supplied identity or arbitrary origin.
const endpoint = (path: string) => `/api/advisor${path}`;
export const advisorApi = {
  preview: (role: Role, input: AdvisorInput, signal?: AbortSignal) =>
    request<AdvisorProposal>(role, endpoint('/preview'), 'POST', input, signal),
  list: (role: Role, signal?: AbortSignal) =>
    request<PlanSummary[]>(role, endpoint('/plans'), 'GET', undefined, signal),
  get: (role: Role, id: string, version?: number, signal?: AbortSignal) =>
    request<AdvisorPlan>(
      role,
      endpoint(
        `/plans/${encodeURIComponent(id)}${version ? `?version=${version}` : ''}`,
      ),
      'GET',
      undefined,
      signal,
    ),
  save: (
    role: Role,
    data: components['schemas']['SaveAdvisorPlan'],
    id?: string,
    signal?: AbortSignal,
  ) =>
    request<AdvisorPlan>(
      role,
      endpoint(`/plans${id ? `/${encodeURIComponent(id)}` : ''}`),
      id ? 'PUT' : 'POST',
      data,
      signal,
    ),
  approve: (
    role: Role,
    id: string,
    data: components['schemas']['ApproveAdvisorPlan'],
    signal?: AbortSignal,
  ) =>
    request<AdvisorPlan>(
      role,
      endpoint(`/plans/${encodeURIComponent(id)}/approval`),
      'POST',
      data,
      signal,
    ),
};
