import test from 'node:test';
import assert from 'node:assert/strict';
import { GLYPHS, GLYPH_NAMES } from '../src/icons/glyphs.ts';

const KINDS = ['file-image', 'file-video', 'file-audio'];

test('image, video and audio files have a kind glyph for tiles and rows', () => {
  for (const name of KINDS) {
    assert.ok(GLYPHS[name], name);
    assert.equal(GLYPHS[name].source, 'lucide', name);
  }
});

test('the kind glyphs are file outlines, so they read as files next to file-text', () => {
  const outline = /^<path d="(M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8|M11\.65 22H18a2 2 0 0 0 2-2V8)/;
  for (const name of KINDS) assert.match(GLYPHS[name].body, outline, name);
});

test('glyph names stay sorted, the order the Icon fixture lists them in', () => {
  assert.deepEqual([...GLYPH_NAMES], [...GLYPH_NAMES].sort());
});
