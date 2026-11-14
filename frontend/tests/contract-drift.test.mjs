import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtemp,
  readFile,
  writeFile,
  unlink,
  rmdir,
  mkdir,
} from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

test('the CLI rejects a temporary incompatible schema and leaves committed files unchanged', async () => {
  const schemaPath = new URL(
    '../../backend/tests/openapi.json',
    import.meta.url,
  );
  const clientPath = new URL('../src/api.generated.ts', import.meta.url);
  const originalSchema = await readFile(schemaPath, 'utf8');
  const originalClient = await readFile(clientPath, 'utf8');
  const cache = fileURLToPath(new URL('../../.cache/', import.meta.url));
  await mkdir(cache, { recursive: true });
  const directory = await mkdtemp(path.join(cache, 'contract-drift-'));
  const temporarySchema = path.join(directory, 'mismatch.json');
  const generator = fileURLToPath(
    new URL('../scripts/generate-api.mjs', import.meta.url),
  );
  const run = (args) =>
    spawnSync(process.execPath, [generator, '--check', ...args], {
      encoding: 'utf8',
    });
  try {
    const changed = JSON.parse(originalSchema);
    changed.components.schemas.VersionResponse.properties.application.type =
      'integer';
    await writeFile(temporarySchema, JSON.stringify(changed), 'utf8');
    const mismatch = run(['--schema', temporarySchema]);
    assert.equal(mismatch.status, 1, mismatch.stderr);
    assert.match(mismatch.stderr, /API client drift/);
    const restored = run([]);
    assert.equal(restored.status, 0, restored.stderr);
    assert.equal(await readFile(schemaPath, 'utf8'), originalSchema);
    assert.equal(await readFile(clientPath, 'utf8'), originalClient);
  } finally {
    await unlink(temporarySchema).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rmdir(directory);
  }
});
