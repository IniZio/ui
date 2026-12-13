import test from 'node:test';
import assert from 'node:assert/strict';
import { GLYPHS } from '../src/icons/glyphs.ts';

test('status-info is an i in a disc, not a dashed ring', () => {
  const { body } = GLYPHS['status-info'];
  assert.doesNotMatch(body, /dasharray/);
  assert.match(body, /fill="currentColor"/);
  assert.match(body, /fill-rule="evenodd"/);
});
