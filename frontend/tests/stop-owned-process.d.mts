import type { ChildProcess } from 'node:child_process';
export function stopOwnedProcess(child: ChildProcess): Promise<void>;
export function trackOwnedProcess<T extends ChildProcess>(child: T): T;
