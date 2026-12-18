import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// The Table doc names the row height token, and no comment sits above a constant it does not describe.

const source = await readFile(
  fileURLToPath(import.meta.resolve('../src/components/Table/Table.tsx')),
  'utf8',
);

test('the Table doc says the rows take the row height token, not a pixel pitch', () => {
  const doc = source.match(/\/\*\* A data table[^\n]*\*\//)?.[0] ?? '';
  assert.match(doc, /row height token/);
  assert.doesNotMatch(doc, /36px/);
});

test('the CONTROL constant has only its own doc comment above it', () => {
  const above = source.slice(0, source.indexOf('const CONTROL'));
  assert.match(above, /\/\*\* A press inside one of these is the control's own[^\n]*\*\/\n$/);
  assert.doesNotMatch(source, /Hands element to the caller's ref/);
});
