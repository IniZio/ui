import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  crossedBy,
  edgeSpeed,
  frameMode,
  frameOf,
  framedSelection,
  passedThreshold,
} from '../src/frame-maths.ts';

// The numbers behind the selection frame: when a press becomes a frame, which items a frame crosses,
// what the modifiers held at the press do, and how fast the view scrolls at its edges.

const rows = [
  { top: 0, bottom: 36, left: 0, right: 600 },
  { top: 36, bottom: 72, left: 0, right: 600 },
  { top: 72, bottom: 108, left: 0, right: 600 },
];

describe('threshold', () => {
  test('a move under 4px on both axes is still a click', () => {
    assert.equal(passedThreshold({ x: 10, y: 10 }, { x: 13, y: 7 }), false);
  });
  test('4px on either axis draws a frame', () => {
    assert.equal(passedThreshold({ x: 10, y: 10 }, { x: 14, y: 10 }), true);
    assert.equal(passedThreshold({ x: 10, y: 10 }, { x: 10, y: 6 }), true);
  });
});

describe('what a frame crosses', () => {
  test('the frame runs between the start and the pointer, in any direction', () => {
    assert.deepEqual(frameOf({ x: 50, y: 90 }, { x: 10, y: 20 }), {
      top: 20,
      bottom: 90,
      left: 10,
      right: 50,
    });
  });
  test('rows go by their vertical span: a frame clear of them to the side still crosses them', () => {
    const frame = { top: 40, bottom: 80, left: 700, right: 720 };
    assert.deepEqual(crossedBy(frame, rows, 'rows'), [1, 2]);
  });
  test('a frame that only touches a row edge does not cross it', () => {
    assert.deepEqual(crossedBy({ top: 36, bottom: 72, left: 0, right: 5 }, rows, 'rows'), [1]);
  });
  test('boxes go by both axes', () => {
    const tiles = [
      { top: 0, bottom: 100, left: 0, right: 100 },
      { top: 0, bottom: 100, left: 112, right: 212 },
      { top: 112, bottom: 212, left: 0, right: 100 },
      { top: 112, bottom: 212, left: 112, right: 212 },
    ];
    assert.deepEqual(
      crossedBy({ top: 50, bottom: 150, left: 50, right: 105 }, tiles, 'boxes'),
      [0, 2],
    );
    assert.deepEqual(crossedBy({ top: 50, bottom: 60, left: 104, right: 108 }, tiles, 'boxes'), []);
  });
});

describe('modifiers at the press', () => {
  const keys = (mods) => ({ shiftKey: false, metaKey: false, ctrlKey: false, ...mods });
  test('none replaces, Shift adds, Cmd or Ctrl toggles, and toggle wins over Shift', () => {
    assert.equal(frameMode(keys({})), 'replace');
    assert.equal(frameMode(keys({ shiftKey: true })), 'add');
    assert.equal(frameMode(keys({ metaKey: true })), 'toggle');
    assert.equal(frameMode(keys({ ctrlKey: true, shiftKey: true })), 'toggle');
  });
  const held = new Set(['a', 'b']);
  test('replace keeps only what the frame crosses', () => {
    assert.deepEqual([...framedSelection(held, ['b', 'c'], 'replace')].sort(), ['b', 'c']);
  });
  test('add keeps the selection held at the press and adds what the frame crosses', () => {
    assert.deepEqual([...framedSelection(held, ['b', 'c'], 'add')].sort(), ['a', 'b', 'c']);
  });
  test('toggle flips what the frame crosses against the selection held at the press', () => {
    assert.deepEqual([...framedSelection(held, ['b', 'c'], 'toggle')].sort(), ['a', 'c']);
  });
  test('a frame that crosses nothing leaves the held selection under add and toggle', () => {
    assert.deepEqual([...framedSelection(held, [], 'toggle')].sort(), ['a', 'b']);
    assert.deepEqual([...framedSelection(held, [], 'replace')], []);
  });
});

describe('scrolling at the edges', () => {
  const view = { top: 100, bottom: 420 };
  test('away from the edges the view stays put', () => {
    assert.equal(edgeSpeed(260, view), 0);
    assert.equal(edgeSpeed(132, view), 0);
  });
  test('inside an edge zone it scrolls at 480px/s, up at the top and down at the bottom', () => {
    assert.equal(edgeSpeed(110, view), -480);
    assert.equal(edgeSpeed(100, view), -480);
    assert.equal(edgeSpeed(400, view), 480);
  });
  test('past the edge it scrolls faster the further past', () => {
    assert.ok(edgeSpeed(440, view) > 480);
    assert.ok(edgeSpeed(460, view) > edgeSpeed(440, view));
    assert.ok(edgeSpeed(80, view) < -480);
  });
  test('the speed is capped at 1200px/s', () => {
    assert.equal(edgeSpeed(5000, view), 1200);
    assert.equal(edgeSpeed(-5000, view), -1200);
  });
});
