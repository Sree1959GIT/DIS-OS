import test from 'node:test';
import assert from 'node:assert/strict';

import { once } from 'node:events';
import { stopOwnedProcess, spawnOwnedProcess } from './stop-owned-process.mjs';

test('owned tree exits before cleanup; repeat stop is safe', async () => {
  const child = spawnOwnedProcess(
    process.execPath,
    [
      '-e',
      `const {spawn}=require('node:child_process');
     const descendant=process.platform === 'win32' ? spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:['ignore','inherit','inherit']}) : {pid:process.pid};
     console.log(descendant.pid);setInterval(()=>{},1000);`,
    ],
    { windowsHide: true },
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
  const child = spawnOwnedProcess(process.execPath, ['-e', 'process.exit(0)'], {
    windowsHide: true,
  });
  await once(child, 'close');
  await stopOwnedProcess(child);
  assert.equal(child.exitCode, 0);
});

test('unregistered process is never terminated', async () => {
  await assert.rejects(stopOwnedProcess({}), /not registered/);
});

import { spawn } from 'node:child_process';
import { cleanupAll } from './cleanup.mjs';
test('parent exits first, surviving owned child is stopped, unrelated sibling survives', async () => {
  const sibling = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], {
    windowsHide: true,
  });
  const root = spawnOwnedProcess(process.execPath, [
    '-e',
    `const c=require('node:child_process').spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{detached:process.platform==='win32',stdio:'ignore',windowsHide:true});console.log(JSON.stringify({parent:process.pid,child:c.pid}));c.unref();setTimeout(()=>process.exit(0),100);`,
  ]);
  try {
    const [data] = await once(root.stdout, 'data');
    const ids = JSON.parse(String(data));
    await new Promise((r) => setTimeout(r, 300));
    assert.throws(() => process.kill(ids.parent, 0));
    process.kill(ids.child, 0);
    await stopOwnedProcess(root);
    if (process.platform === 'win32')
      assert.throws(() => process.kill(ids.child, 0));
    process.kill(sibling.pid, 0);
  } finally {
    await stopOwnedProcess(root);
    sibling.kill();
  }
});
for (const failures of [['browser'], ['fixture'], ['browser', 'fixture']])
  test('independent cleanup ' + failures.join('+'), async () => {
    const steps = [];
    const original = new Error('original assertion');
    let result;
    try {
      await cleanupAll(
        ['browser', 'fixture', 'database'].map((name) => async () => {
          steps.push(name);
          if (failures.includes(name)) throw new Error(name);
        }),
        original,
      );
    } catch (e) {
      result = e;
    }
    assert.deepEqual(steps, ['browser', 'fixture', 'database']);
    assert.equal(result.cause, original);
    assert.equal(result.errors[0], original);
    assert.equal(result.errors.length, failures.length + 1);
  });
