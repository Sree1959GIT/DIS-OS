import type { components } from './api.generated';
import { request, type Role } from './case-api';
export type Registry = components['schemas']['CouncilRegistry'];
export type Plan = components['schemas']['TeamPlan'];
export type RunView = components['schemas']['CouncilRunView'];
export type Member = components['schemas']['TeamMember'];
export type Round = components['schemas']['CouncilRound'];
export type Output = components['schemas']['SpecialistOutput'];
export type Proposal = components['schemas']['ProposalInput'];
export type Update = components['schemas']['TeamUpdate'];
export type Approval = components['schemas']['StartCouncil'];
const path = (id: string, suffix: string) =>
  `/${encodeURIComponent(id)}/council${suffix}`;
export const councilApi = {
  registry: (role: Role, id: string, signal?: AbortSignal) =>
    request<Registry>(
      role,
      path(id, '/registry?adaptive=true'),
      'GET',
      undefined,
      signal,
    ),
  teams: (role: Role, id: string, signal?: AbortSignal) =>
    request<Plan[]>(role, path(id, '/teams'), 'GET', undefined, signal),
  propose: (role: Role, id: string, data: Proposal, signal?: AbortSignal) =>
    request<Plan>(role, path(id, '/teams'), 'POST', data, signal),
  revise: (
    role: Role,
    id: string,
    team: string,
    data: Update,
    signal?: AbortSignal,
  ) => request<Plan>(role, path(id, `/teams/${team}`), 'PUT', data, signal),
  start: (
    role: Role,
    id: string,
    team: string,
    data: Approval,
    signal?: AbortSignal,
  ) =>
    request<RunView>(
      role,
      path(id, `/teams/${team}/runs`),
      'POST',
      data,
      signal,
    ),
  runs: (role: Role, id: string, signal?: AbortSignal) =>
    request<RunView[]>(role, path(id, '/runs'), 'GET', undefined, signal),
  run: (role: Role, id: string, run: string, signal?: AbortSignal) =>
    request<RunView>(role, path(id, `/runs/${run}`), 'GET', undefined, signal),
  cancel: (
    role: Role,
    id: string,
    run: string,
    version: number,
    reason: string,
    signal?: AbortSignal,
  ) =>
    request<RunView>(
      role,
      path(id, `/runs/${run}/cancel`),
      'POST',
      { expected_control_version: version, reason },
      signal,
    ),
};
