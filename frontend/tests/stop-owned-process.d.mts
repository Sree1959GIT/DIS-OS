import type {
  ChildProcessWithoutNullStreams,
  SpawnOptions,
} from 'node:child_process';
export function spawnOwnedProcess(
  command: string,
  args: string[],
  options?: SpawnOptions,
): ChildProcessWithoutNullStreams;
export function stopOwnedProcess(
  child:
    ChildProcessWithoutNullStreams | import('node:child_process').ChildProcess,
): Promise<void>;
