import type { components } from './api.generated';
import { request, type Role } from './case-api';
type S = components['schemas'];
export type EvalWorkspace = S['EvaluationWorkspace'];
export type EvalView = S['EvaluationView'];
export type EvalRecord = S['EvaluationRecord'];
export type EvalRef = S['EvidenceReference'];
export type Pair = S['PairView'];
export type Inputs = {
  datasets: S['DatasetCreate'];
  rubrics: S['RubricCreate'];
  splits: S['SplitCreate'];
  configurations: S['ConfigurationCreate'];
  reports: S['ReportCreate'];
  pairs: S['PairCreate'];
  ratings: S['RatingCreate'];
  unblindings: S['UnblindCreate'];
  activations: S['ActivationCreate'];
};
export type Common = 'expected_case_version' | 'reason' | 'idempotency_key';
export type Values<K extends keyof Inputs> = Omit<Inputs[K], Common> & {
  reason: string;
};
const base = (id: string) => '/' + encodeURIComponent(id) + '/evaluations';
export const evaluationApi = {
  load: (role: Role, id: string, signal: AbortSignal) =>
    request<EvalWorkspace>(role, base(id), 'GET', undefined, signal),
  read: (role: Role, id: string, record: string, signal: AbortSignal) =>
    request<EvalView>(
      role,
      base(id) + '/records/' + encodeURIComponent(record),
      'GET',
      undefined,
      signal,
    ),
  create: <K extends keyof Inputs>(
    role: Role,
    id: string,
    kind: K,
    body: Inputs[K],
    signal: AbortSignal,
  ) => request<EvalView>(role, base(id) + '/' + kind, 'POST', body, signal),
};
