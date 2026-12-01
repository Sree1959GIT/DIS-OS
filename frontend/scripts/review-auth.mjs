// Dedicated fictional-review browser; existing Chromium only, no downloads/trust installation.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.join(
  fileURLToPath(new URL('../../', import.meta.url)),
  '.cache',
  'playwright',
);
const { chromium } = await import('playwright');

const directory = path.resolve(process.argv[2] ?? '');
if (!process.argv[2])
  throw new Error('Supply the ignored fictional fixture directory.');
const config = JSON.parse(
  await readFile(path.join(directory, 'config.json'), 'utf8'),
);
const origin = new URL(config.origin);
if (
  origin.protocol !== 'https:' ||
  origin.hostname !== '127.0.0.1' ||
  !config.fictional_only
)
  throw new Error('Local fictional TLS configuration required.');
const spki = (await readFile(path.join(directory, 'spki.txt'), 'utf8')).trim();
if (!/^[A-Za-z0-9+/]{43}=$/.test(spki))
  throw new Error('Invalid fixture SPKI fingerprint.');
const context = await chromium.launchPersistentContext(
  path.join(directory, 'review-browser'),
  {
    headless: false,
    executablePath: chromium.executablePath(),
    args: [`--ignore-certificate-errors-spki-list=${spki}`],
  },
);
const page = context.pages()[0] ?? (await context.newPage());
await page.goto(origin.origin + '/?view=cases');
await new Promise((resolve) => context.on('close', resolve));
