import type { components } from './api.generated';
import { request, type Role } from './case-api';

type Schema = components['schemas'];
export type ReviewWorkspaceData = Schema['ReviewWorkspace'];
export type ReviewDetail = Schema['ReviewDetail'];
export type Roadmap = Schema['RoadmapRecord'];
export type RoadmapData = Schema['RoadmapData'];
export type Milestone = Schema['Milestone'];
export type PlanRisk = Schema['PlanRisk'];
export type PlanResource = Schema['PlanResource'];
export type RoadmapInput = Schema['RoadmapCreate'];
export type ActionInput = Schema['RoadmapActionCreate'];
export type CheckinInput = Schema['CheckinCreate'];
export type ObservationInput = Schema['ObservationCreate'];
export type ObservationData = Schema['ObservationData'];
export type Forecast = Schema['ForecastRecord'];
export type ScoreRow = Schema['ScoreRow'];
export type Ref = Schema['EvidenceReference'];
export type MitigationCost = Schema['MitigationCost'];
export type ReviewQuery = { record?: string; anchor?: string };
const root = (id: string) => `/${encodeURIComponent(id)}`;
export const reviewApi = {
  load: (
    role: Role,
    caseId: string,
    query: ReviewQuery,
    signal?: AbortSignal,
  ) => {
    const search = new URLSearchParams();
    if (query.record) search.set('record_id', query.record);
    if (query.anchor) search.set('anchor_id', query.anchor);
    return request<ReviewWorkspaceData>(
      role,
      `${root(caseId)}/review?${search}`,
      'GET',
      undefined,
      signal,
    );
  },
  draft: (role: Role, id: string, body: RoadmapInput, signal?: AbortSignal) =>
    request<ReviewDetail>(role, `${root(id)}/roadmaps`, 'POST', body, signal),
  action: (
    role: Role,
    id: string,
    plan: string,
    body: ActionInput,
    signal?: AbortSignal,
  ) =>
    request<ReviewDetail>(
      role,
      `${root(id)}/roadmaps/${encodeURIComponent(plan)}/actions`,
      'POST',
      body,
      signal,
    ),
  checkin: (
    role: Role,
    id: string,
    plan: string,
    body: CheckinInput,
    signal?: AbortSignal,
  ) =>
    request<ReviewDetail>(
      role,
      `${root(id)}/roadmaps/${encodeURIComponent(plan)}/check-ins`,
      'POST',
      body,
      signal,
    ),
  observe: (
    role: Role,
    id: string,
    body: ObservationInput,
    signal?: AbortSignal,
  ) =>
    request<ReviewDetail>(
      role,
      `${root(id)}/observations`,
      'POST',
      body,
      signal,
    ),
};
