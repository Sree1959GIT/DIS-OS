import type { components } from './api.generated';
import { connectedFetch } from './storage-status';
import {
  ApiError,
  type Role,
  type EvidenceReference,
  type LinkedEvidenceView,
} from './case-api';

export type QuantInputData = components['schemas']['QuantInputData-Input'];
export type QuantInput = components['schemas']['QuantitativeInput'];
export type Spec = QuantInputData['specification'];
export type Units = components['schemas']['Units'];
export type DecisionNode = components['schemas']['DecisionNode-Input'];
export type Calculation = components['schemas']['CalculationResult'];
export type Summary = components['schemas']['CalculationSummary'];

async function request<T>(
  role: Role,
  caseId: string,
  path: string,
  method = 'GET',
  data?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await connectedFetch(
      `/api/cases/${encodeURIComponent(caseId)}${path}`,
      {
        method,
        signal,
        headers: {
          Authorization: `Bearer demo-${role}`,
          ...(data ? { 'Content-Type': 'application/json' } : {}),
        },
        body: data ? JSON.stringify(data) : undefined,
      },
    );
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new ApiError(
      0,
      'The local API is unavailable. Check it is running, then retry.',
    );
  }
  if (!response.ok) {
    const body: { detail?: unknown } = await response.json().catch(() => ({}));
    let message =
      typeof body.detail === 'string'
        ? body.detail
        : 'Calculation request could not be completed.';
    if (Array.isArray(body.detail) && typeof body.detail[0]?.msg === 'string') {
      const issue = body.detail[0];
      if (issue.type === 'string_pattern_mismatch')
        message =
          Array.isArray(issue.loc) && issue.loc.includes('currency')
            ? 'Enter a three-letter uppercase currency code.'
            : 'Enter an ordinary decimal with at most 12 fractional places; no exponents or non-finite values.';
      else if (issue.type === 'int_type')
        message = 'Enter whole-number counts, time horizon and seed.';
      else if (issue.type === 'missing')
        message = 'Complete all required inputs for the selected model.';
      else message = issue.msg.replace(/^Value error, /, '');
    }
    throw new ApiError(response.status, message);
  }
  return response.json() as Promise<T>;
}

export const quantApi = {
  inputs: (role: Role, id: string, signal?: AbortSignal) =>
    request<QuantInput[]>(
      role,
      id,
      '/quantitative-inputs',
      'GET',
      undefined,
      signal,
    ),
  input: (
    role: Role,
    id: string,
    record: string,
    version: number,
    signal?: AbortSignal,
  ) =>
    request<QuantInput>(
      role,
      id,
      `/quantitative-inputs/${encodeURIComponent(record)}?version=${version}`,
      'GET',
      undefined,
      signal,
    ),
  save: (role: Role, id: string, data: QuantInputData, signal?: AbortSignal) =>
    request<QuantInput>(role, id, '/quantitative-inputs', 'POST', data, signal),
  revise: (
    role: Role,
    id: string,
    record: QuantInput,
    data: QuantInputData,
    reason: string,
    signal?: AbortSignal,
  ) =>
    request<QuantInput>(
      role,
      id,
      `/quantitative-inputs/${encodeURIComponent(record.id)}`,
      'PUT',
      { ...data, expected_version: record.version, reason },
      signal,
    ),
  run: (role: Role, id: string, input: EvidenceReference, reason: string) =>
    request<Calculation>(role, id, '/calculations', 'POST', { input, reason }),
  results: (role: Role, id: string, signal?: AbortSignal) =>
    request<Summary[]>(role, id, '/calculations', 'GET', undefined, signal),
  result: (role: Role, id: string, result: string, signal?: AbortSignal) =>
    request<Calculation>(
      role,
      id,
      `/calculations/${encodeURIComponent(result)}`,
      'GET',
      undefined,
      signal,
    ),
  evidence: (
    role: Role,
    id: string,
    result: string,
    ref: EvidenceReference,
    signal?: AbortSignal,
  ) =>
    request<LinkedEvidenceView>(
      role,
      id,
      `/calculations/${encodeURIComponent(result)}/evidence/${encodeURIComponent(ref.record_id)}?version=${ref.version}`,
      'GET',
      undefined,
      signal,
    ),
};
