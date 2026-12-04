import type { components } from './api.generated';
import { connectedFetch } from './storage-status';

export type Case = components['schemas']['DecisionCase'];
export type Workspace = components['schemas']['CaseWorkspace'];
export type MemoryView = components['schemas']['MemoryView'];
export type ClaimView = components['schemas']['ClaimView'];
export type Role = components['schemas']['Role'];
export type Audit = components['schemas']['AuditEvent'];
export type CaseInput = components['schemas']['CaseInput'];
export type CaseUpdate = components['schemas']['CaseUpdate'];
export type SourceInput = components['schemas']['SourceInput'];
export type ExcerptInput = components['schemas']['ExcerptInput'];
export type MemoryUpdate = components['schemas']['MemoryUpdate'];
export type Transition = components['schemas']['TransitionInput'];
export type ClaimInput = components['schemas']['ClaimInput'];
export type ClaimUpdate = components['schemas']['ClaimUpdate'];
export type EvidenceReference = components['schemas']['EvidenceReference'];
export type LinkedEvidenceView = components['schemas']['LinkedEvidenceView'];

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function request<T>(
  role: Role,
  path: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  return scopedRequest<T>(role, `/api/cases${path}`, method, body, signal);
}

export async function scopedRequest<T>(
  role: Role,
  path: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await connectedFetch(path, {
      method,
      signal,
      headers: {
        Authorization: `Bearer demo-${role}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(
      0,
      'The local API is unavailable. Check it is running, then try again.',
    );
  }
  if (!response.ok) {
    const data: { detail?: unknown } = await response.json().catch(() => ({}));
    const optionErrors = Array.isArray(data.detail)
      ? data.detail
          .filter(
            (e: unknown): e is { loc: unknown[]; msg: string } =>
              typeof e === 'object' &&
              e !== null &&
              'loc' in e &&
              Array.isArray(e.loc) &&
              (e.loc.includes('options') ||
                /\/(roadmaps|observations|check-ins|forecasts|evaluations)(?:\/|$)/.test(
                  path,
                )) &&
              'msg' in e &&
              typeof e.msg === 'string',
          )
          .map((e) => e.msg.replace(/^Value error, /, ''))
      : [];
    const message =
      typeof data.detail === 'string'
        ? data.detail
        : optionErrors.length
          ? optionErrors.join(' ')
          : response.status === 422
            ? 'Check the required fields, dates and text lengths.'
            : response.status === 404
              ? 'This case or item is unavailable to your demo session.'
              : response.status >= 500
                ? 'The local API could not complete this request. Try again.'
                : 'Your demo session cannot perform this action.';
    throw new ApiError(response.status, message);
  }
  return (await response.json()) as T;
}

const casePath = (id: string) => `/${encodeURIComponent(id)}`;
export const casesApi = {
  list: (role: Role, signal?: AbortSignal) =>
    request<Case[]>(role, '', 'GET', undefined, signal),
  open: (role: Role, id: string, signal?: AbortSignal) =>
    request<Workspace>(role, casePath(id), 'GET', undefined, signal),
  create: (role: Role, data: CaseInput) =>
    request<Case>(role, '', 'POST', data),
  update: (role: Role, id: string, data: CaseUpdate) =>
    request<Case>(role, casePath(id), 'PUT', data),
  source: (role: Role, id: string, data: SourceInput) =>
    request<MemoryView>(role, `${casePath(id)}/sources`, 'POST', data),
  excerpt: (role: Role, id: string, data: ExcerptInput) =>
    request<MemoryView>(role, `${casePath(id)}/excerpts`, 'POST', data),
  memory: (role: Role, id: string, record: string, data: MemoryUpdate) =>
    request<MemoryView>(
      role,
      `${casePath(id)}/memory/${encodeURIComponent(record)}`,
      'PUT',
      data,
    ),
  transition: (role: Role, id: string, record: string, data: Transition) =>
    request<MemoryView>(
      role,
      `${casePath(id)}/memory/${encodeURIComponent(record)}/transitions`,
      'POST',
      data,
    ),
  claim: (role: Role, id: string, data: ClaimInput) =>
    request<ClaimView>(role, `${casePath(id)}/claims`, 'POST', data),
  updateClaim: (role: Role, id: string, claim: string, data: ClaimUpdate) =>
    request<ClaimView>(
      role,
      `${casePath(id)}/claims/${encodeURIComponent(claim)}`,
      'PUT',
      data,
    ),
  inspectEvidence: (
    role: Role,
    id: string,
    claim: string,
    reference: EvidenceReference,
    signal?: AbortSignal,
  ) =>
    request<LinkedEvidenceView>(
      role,
      `${casePath(id)}/claims/${encodeURIComponent(claim)}/evidence/${encodeURIComponent(reference.record_id)}?version=${reference.version}`,
      'GET',
      undefined,
      signal,
    ),
  audit: (role: Role, id: string, signal?: AbortSignal) =>
    request<Audit[]>(role, `${casePath(id)}/audit`, 'GET', undefined, signal),
};
