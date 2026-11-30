import { test, type TestInfo } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const samples = new WeakMap<
  TestInfo,
  { at: number; phases: { name: string; milliseconds: number }[] }
>();
export function beginPhases() {
  samples.set(test.info(), { at: performance.now(), phases: [] });
}
export function markPhase(name: string) {
  const sample = samples.get(test.info());
  if (!sample) throw new Error('Missing phase timing initialization');
  const now = performance.now();
  sample.phases.push({ name, milliseconds: now - sample.at });
  sample.at = now;
}
export async function finishPhases() {
  markPhase('remaining actions and cleanup');
  const info = test.info();
  const body = JSON.stringify(
    {
      title: info.title,
      project: info.project.name,
      status: info.status,
      phases: samples.get(info)!.phases,
    },
    null,
    2,
  );
  await writeFile(info.outputPath('phase-timings.json'), body);
  await info.attach('phase timings', { body, contentType: 'application/json' });
}
