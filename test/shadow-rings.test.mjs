import assert from 'node:assert/strict';
import { test } from 'node:test';
import { edgeOf, parseShadow, ringColours } from '../gates/shadow.ts';

// What Chrome reports for box-shadow: colour first, lengths in px, inset last.
const INVALID =
  'oklch(0.52 0.2 27) 0px 0px 0px 1px inset, rgba(0, 0, 0, 0.05) 0px 1px 1px 0px inset, color(srgb 1 1 1 / 0.9) 0px 1px 0px 0px';
const ROUND = 'rgb(255, 255, 255) 0px 0px 0px 2px, rgba(0, 0, 0, 0.2) 0px 1px 2px -1px';

test('a computed box-shadow is split into its layers', () => {
  const layers = parseShadow(INVALID);
  assert.equal(layers.length, 3);
  assert.deepEqual(layers[0], {
    colour: 'oklch(0.52 0.2 27)',
    x: 0,
    y: 0,
    blur: 0,
    spread: 1,
    inset: true,
  });
  assert.equal(layers[1].colour, 'rgba(0, 0, 0, 0.05)');
  assert.equal(layers[2].inset, false);
  assert.deepEqual(parseShadow('none'), []);
});

test('only a layer with no offset and no blur is a ring', () => {
  assert.deepEqual(ringColours(INVALID), ['oklch(0.52 0.2 27)']);
  assert.deepEqual(ringColours(ROUND), ['rgb(255, 255, 255)']);
  assert.deepEqual(ringColours('rgba(0, 0, 0, 0.2) 0px 0px 0px 0px'), []);
});

test('the edge read gives the wanted colour when a ring has it, and the rings otherwise', () => {
  assert.equal(edgeOf(INVALID, 'oklch(0.52 0.2 27)'), 'oklch(0.52 0.2 27)');
  assert.equal(edgeOf(INVALID, 'rgb(1, 2, 3)'), 'rings: oklch(0.52 0.2 27)');
  assert.equal(edgeOf('rgba(0, 0, 0, 0.2) 0px 1px 2px 0px', 'rgb(1, 2, 3)'), 'no ring');
  assert.equal(edgeOf('none', 'rgb(1, 2, 3)'), 'no ring');
});

test('a layer that is not understood fails loudly', () => {
  assert.throws(() => parseShadow('0px 0px'), /not understood/);
});
