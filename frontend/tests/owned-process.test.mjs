import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { stopOwnedProcess, trackOwnedProcess } from './stop-owned-process.mjs';

test('owned tree exits before cleanup; repeat stop is safe', async () => {
  const child = trackOwnedProcess(
    spawn(
      process.execPath,
      [
        '-e',
        `const {spawn}=require('node:child_process');
     const descendant=process.platform === 'win32' ? spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:['ignore','inherit','inherit']}) : {pid:process.pid};
     console.log(descendant.pid);setInterval(()=>{},1000);`,
      ],
      { windowsHide: true },
    ),
  );
  const [data] = await once(child.stdout, 'data');
  const descendant = Number(String(data).trim());
  assert.ok(descendant > 0);
  await stopOwnedProcess(child);
  if (process.platform === 'win32')
    assert.throws(() => process.kill(descendant, 0));
  await stopOwnedProcess(child);
});

test('already naturally exited owned process is accepted without killing another PID', async () => {
  const child = trackOwnedProcess(
    spawn(process.execPath, ['-e', 'process.exit(0)'], { windowsHide: true }),
  );
  await once(child, 'close');
  await stopOwnedProcess(child);
  assert.equal(child.exitCode, 0);
});

test('unregistered process is never terminated', async () => {
  await assert.rejects(stopOwnedProcess({}), /not registered/);
});
