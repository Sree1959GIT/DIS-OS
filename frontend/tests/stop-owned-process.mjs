import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const owned = new WeakMap();
export function spawnOwnedProcess(command, args, options = {}) {
  const windows = process.platform === 'win32';
  const python = fileURLToPath(
    new URL(
      windows
        ? '../../backend/.venv/Scripts/python.exe'
        : '../../backend/.venv/bin/python',
      import.meta.url,
    ),
  );
  const child = spawn(
    python,
    [
      fileURLToPath(
        new URL(
          windows ? './owned-job.py' : './owned-linux.py',
          import.meta.url,
        ),
      ),
      command,
      ...args,
    ],
    { ...options, detached: !windows, stdio: 'pipe', windowsHide: true },
  );
  const state = { closed: false, error: undefined, confirmed: false };
  let diagnostic = '';
  child.stderr.on('data', (chunk) => {
    diagnostic = (diagnostic + String(chunk)).slice(-200);
    if (diagnostic.includes('DIS_OS_OWNED_JOB_CLOSED')) state.confirmed = true;
  });
  // A handled result is registered immediately, including spawn failure.
  state.close = new Promise((resolve) => {
    child.once('error', (error) => {
      state.error = error;
    });
    child.once('close', (code) => {
      state.closed = true;
      state.code = code;
      resolve();
    });
  });
  owned.set(child, state);
  return child;
}
export function stopOwnedProcess(child) {
  const state = owned.get(child);
  if (!state)
    return Promise.reject(new Error('Process was not registered as owned'));
  state.stop ??= closeOwnedProcess(child, state);
  return state.stop;
}
async function closeOwnedProcess(child, state) {
  if (!state.closed) {
    child.stdin.on('error', () => {});
    child.stdin.end('x');
  }
  await Promise.race([
    state.close,
    new Promise((_, reject) => {
      const timer = setTimeout(
        () =>
          reject(
            new Error('Owned supervisor did not confirm closure within 5000ms'),
          ),
        5000,
      );
      timer.unref();
      state.close.then(() => clearTimeout(timer));
    }),
  ]);
  if (state.error) throw state.error;
  if (!state.confirmed)
    throw new Error(
      `Owned supervisor exited ${state.code}; cleanup not confirmed`,
    );
}
