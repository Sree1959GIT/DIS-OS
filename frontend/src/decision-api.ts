import type { components } from './api.generated';
import { request, type Role } from './case-api';

export type CommitmentView = components['schemas']['CommitmentView'];
export type CommitmentSummary = components['schemas']['CommitmentSummary'];
export type Comparison = components['schemas']['ComparisonRecord'];
export type Selection = components['schemas']['SelectionRecord'];
export type ComparisonInput = components['schemas']['ComparisonCreate'];
export type SelectionInput = components['schemas']['SelectionCreate'];
export type ForecastInput = components['schemas']['ForecastCreate'];
export type Assessment = components['schemas']['OptionAssessment'];
export type Assumption = components['schemas']['AssumedValue'];
export type ForecastData = components['schemas']['ForecastData'];
const base = (id: string) => `/${encodeURIComponent(id)}`;
export const decisionApi = {
  history: (role: Role, id: string, signal?: AbortSignal) =>
    request<CommitmentSummary[]>(
      role,
      `${base(id)}/commitments`,
      'GET',
      undefined,
      signal,
    ),
  inspect: (role: Role, id: string, record: string, signal?: AbortSignal) =>
    request<CommitmentView>(
      role,
      `${base(id)}/commitments/${encodeURIComponent(record)}`,
      'GET',
      undefined,
      signal,
    ),
  compare: (
    role: Role,
    id: string,
    data: ComparisonInput,
    signal?: AbortSignal,
  ) =>
    request<CommitmentView>(
      role,
      `${base(id)}/comparisons`,
      'POST',
      data,
      signal,
    ),
  select: async (
    role: Role,
    id: string,
    comparison: string,
    data: SelectionInput,
    signal?: AbortSignal,
  ) => {
    const result = await request<CommitmentView>(
      role,
      `${base(id)}/comparisons/${encodeURIComponent(comparison)}/selections`,
      'POST',
      data,
      signal,
    );
    window.dispatchEvent(
      new CustomEvent('dis-os:selection-changed', { detail: { caseId: id } }),
    );
    return result;
  },
  forecast: (
    role: Role,
    id: string,
    selection: string,
    data: ForecastInput,
    signal?: AbortSignal,
  ) =>
    request<CommitmentView>(
      role,
      `${base(id)}/selections/${encodeURIComponent(selection)}/forecasts`,
      'POST',
      data,
      signal,
    ),
};
