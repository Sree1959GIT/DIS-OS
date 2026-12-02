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

test('concurrent and terminal stops share one cleanup result', async () => {
  const child = spawnOwnedProcess(process.execPath, [
    '-e',
    'console.log("ready");setInterval(()=>{},1000)',
  ]);
  await once(child.stdout, 'data');
  const first = stopOwnedProcess(child);
  assert.equal(stopOwnedProcess(child), first);
  await first;
  assert.equal(stopOwnedProcess(child), first);
  await stopOwnedProcess(child);
});

test('delayed first cleanup retains ownership after target exit', async () => {
  const child = spawnOwnedProcess(process.execPath, ['-e', 'process.exit(0)']);
  await once(child, 'close');
  await new Promise((resolve) => setTimeout(resolve, 100));
  await stopOwnedProcess(child);
});

test('failed target spawn reports explicit unconfirmed cleanup', async () => {
  const child = spawnOwnedProcess('dis-os-nonexistent-test-executable', []);
  await once(child, 'close');
  const result = stopOwnedProcess(child);
  await assert.rejects(result, /cleanup not confirmed/);
  assert.equal(stopOwnedProcess(child), result);
});

import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { EventEmitter } from 'node:events';
test('deterministic Linux control ownership: no numeric signals on delayed, concurrent or failed stop', async () => {
  const source = (
    await readFile(new URL('./stop-owned-process.mjs', import.meta.url), 'utf8')
  )
    .replace(/^import .*;\r?\n/gm, '')
    .replaceAll('export ', '')
    .replaceAll('import.meta.url', JSON.stringify(import.meta.url));
  for (const failure of [false, true, 'spawn']) {
    const child = new EventEmitter();
    child.stderr = new EventEmitter();
    let commands = 0;
    child.stdin = new EventEmitter();
    child.stdin.end = () => {
      commands++;
      queueMicrotask(() => {
        if (!failure) child.stderr.emit('data', 'DIS_OS_OWNED_JOB_CLOSED');
        child.emit('close', failure ? 1 : 0);
      });
    };
    const signals = [];
    const sandbox = {
      URL,
      WeakMap,
      Promise,
      Error,
      String,
      setTimeout,
      clearTimeout,
      spawn: () => child,
      fileURLToPath: (url) => String(url),
      process: { platform: 'linux', kill: (...args) => signals.push(args) },
    };
    vm.createContext(sandbox);
    vm.runInContext(
      source + ';globalThis.api={spawnOwnedProcess,stopOwnedProcess}',
      sandbox,
    );
    const owned = sandbox.api.spawnOwnedProcess('fixture', []);
    if (failure === 'spawn') {
      child.emit('error', new Error('injected supervisor spawn failure'));
      child.emit('close', -1);
    }
    const first = sandbox.api.stopOwnedProcess(owned);
    assert.equal(sandbox.api.stopOwnedProcess(owned), first);
    if (failure)
      await assert.rejects(
        first,
        /cleanup not confirmed|supervisor spawn failure/,
      );
    else await first;
    assert.equal(sandbox.api.stopOwnedProcess(owned), first);
    assert.equal(commands, failure === 'spawn' ? 0 : 1);
    assert.deepEqual(signals, []);
  }
});
