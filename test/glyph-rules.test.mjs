import test from 'node:test';
import assert from 'node:assert/strict';
import { GLYPHS, GRID, STROKE } from '../src/icons/glyphs.ts';
import { glyphProblems } from '../scripts/lib/glyph-rules.mjs';
import { pathBounds } from '../scripts/lib/svg-bounds.mjs';

const rule = { grid: GRID, stroke: STROKE };
const problems = (body) => glyphProblems('probe', { body, source: 'own' }, rule);

test('a glyph that obeys the rule has no problems', () => {
  assert.deepEqual(problems('<path d="M5 12h14"/>'), []);
  assert.deepEqual(problems('<path d="M12 5v14M5 12h14" fill="currentColor" stroke="none"/>'), []);
});

test('every shipped glyph obeys the rule', () => {
  for (const [name, glyph] of Object.entries(GLYPHS)) {
    assert.deepEqual(glyphProblems(name, glyph, rule), [], name);
  }
});

test('a glyph that sets its own stroke width fails', () => {
  assert.match(problems('<path d="M5 12h14" stroke-width="2"/>').join(), /stroke-width/);
});

test('a fill that is not currentColor fails', () => {
  assert.match(problems('<circle cx="12" cy="12" r="4" fill="#000"/>').join(), /currentColor/);
});

test('ink off centre by more than 0.6 fails, and by less passes', () => {
  assert.match(problems('<path d="M6 12h14"/>').join(), /off by/);
  assert.deepEqual(problems('<path d="M5.5 12h14"/>'), []);
});

test('ink that leaves the grid fails', () => {
  assert.match(problems('<path d="M0 12h24"/>').join(), /leaves the/);
});

test('markup outside the allowed shapes fails', () => {
  assert.match(problems('<path d="M5 12h14" style="stroke:red"/>').join(), /style/);
  assert.match(problems('<text x="1">a</text>').join(), /not allowed|cannot read/);
});

test('path bounds follow arcs and curves to their extremes', () => {
  const near = (actual, expected) =>
    actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-6));
  near(pathBounds('M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0'), [3, 3, 21, 21]);
  near(pathBounds('M0 0C10 0 10 10 0 10'), [0, 0, 7.5, 10]);
  near(pathBounds('m6 9 6 6 6-6'), [6, 9, 18, 15]);
});
