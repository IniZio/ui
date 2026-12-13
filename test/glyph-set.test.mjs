import test from 'node:test';
import assert from 'node:assert/strict';
import { GLYPHS } from '../src/icons/glyphs.ts';

test('the glyphs a product needs for panes, review states, code and places are in the set', () => {
  for (const name of [
    'panel-right',
    'git-pull-request-closed',
    'code',
    'map-pin',
    'eye-off',
    'layers',
    'unlink',
    'file-x',
    'message-square-plus',
  ]) {
    assert.ok(GLYPHS[name], name);
  }
});

test('status-info is an i in a disc, not a dashed ring', () => {
  const { body } = GLYPHS['status-info'];
  assert.doesNotMatch(body, /dasharray/);
  assert.match(body, /fill="currentColor"/);
  assert.match(body, /fill-rule="evenodd"/);
});
