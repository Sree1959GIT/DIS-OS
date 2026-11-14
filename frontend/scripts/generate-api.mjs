import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';
import { format } from 'prettier';

const args = process.argv.slice(2);
const check = args.includes('--check');
const schemaIndex = args.indexOf('--schema');
const schemaPath =
  schemaIndex < 0
    ? fileURLToPath(
        new URL('../../backend/tests/openapi.json', import.meta.url),
      )
    : args[schemaIndex + 1];
if (!schemaPath) throw new Error('--schema requires a local JSON path');
const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
const ast = await openapiTS(schema, { alphabetize: true });
const content = await format(
  '// Generated from backend/tests/openapi.json. Do not edit manually.\n' +
    astToString(ast),
  { parser: 'typescript', singleQuote: true, trailingComma: 'all' },
);
const target = new URL('../src/api.generated.ts', import.meta.url);
if (check) {
  if ((await readFile(target, 'utf8')) !== content) {
    console.error(
      'API client drift: review the OpenAPI change and run npm run generate:api.',
    );
    process.exitCode = 1;
  } else console.log('PASS: generated API client matches OpenAPI.');
} else await writeFile(target, content, 'utf8');
