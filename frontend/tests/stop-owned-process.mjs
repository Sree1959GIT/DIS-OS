import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const closures = new WeakMap();
export function trackOwnedProcess(child) {
  closures.set(child, once(child, 'close'));
  return child;
}

// Child close includes inherited stdio; exit alone can precede descendant exit.
export async function stopOwnedProcess(child) {
  const closed = closures.get(child);
  if (!closed) throw new Error('Process was not registered as owned');
  if (child.exitCode !== null || child.signalCode !== null) {
    await closed;
    return;
  }
  if (process.platform === 'win32') {
    await new Promise((resolve, reject) => {
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-File',
          fileURLToPath(new URL('./stop-owned-process.ps1', import.meta.url)),
          '-RootPid',
          String(child.pid),
        ],
        { windowsHide: true },
        (error, stdout, stderr) =>
          error
            ? reject(
                new Error(
                  `Owned tree termination failed: ${stderr || error.message}`,
                ),
              )
            : resolve(stdout),
      );
    });
  } else child.kill('SIGKILL');
  await closed;
}
