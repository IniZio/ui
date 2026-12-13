import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import * as ui from '@inizio/ui';

const root = fileURLToPath(new URL('..', import.meta.url));

/** The rows of the Parts for composing table in docs/extending.md, as names and kind. */
async function partRows() {
  const doc = await readFile(root + 'docs/extending.md', 'utf8');
  const section = doc.split('## Parts for composing')[1];
  return [...section.matchAll(/^\| (.+?) +\| .+? \| (\w+) +\|$/gm)]
    .map(([, names, kind]) => ({ names: [...names.matchAll(/`([^`]+)`/g)].map((m) => m[1]), kind }))
    .filter((row) => row.kind !== 'Kind');
}

test('every export the parts table names is a runtime export of the package', async () => {
  const exports = (await partRows()).filter((row) => row.kind === 'export');
  assert.ok(exports.length > 5);
  assert.ok((await partRows()).some((row) => row.kind === 'class'));
  for (const name of exports.flatMap((row) => row.names)) assert.ok(name in ui, name);
});

test('every class and token the parts table names is in public-api.lock', async () => {
  const lock = await readFile(root + 'public-api.lock', 'utf8');
  const names = new Set(lock.split('\n'));
  const rows = (await partRows()).filter((row) => row.kind === 'class' || row.kind === 'tokens');
  for (const name of rows.flatMap((row) => row.names)) assert.ok(names.has(name), name);
});

test('os-hit gives a 44px tap area under a coarse pointer only', async () => {
  const css = await readFile(fileURLToPath(import.meta.resolve('@inizio/ui/os.css')), 'utf8');
  const coarse = css.split('@media (pointer: coarse)').slice(1);
  assert.ok(
    coarse.some((block) => /\.os-hit::before \{[^}]*max\(100%, var\(--os-hit\)\)/.test(block)),
  );
  assert.doesNotMatch(css.split('@media (pointer: coarse)')[0], /\.os-hit\b/);
});
