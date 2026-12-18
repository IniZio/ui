import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { endsWord, nextMatch, typeAhead, typed, WORD_MS } from '../src/type-ahead.ts';

// The word a person types on a list or a grid, and the item it lands on: which keys count, when a word
// ends, and which index a word picks from the current one.

const key = (value, held = {}) => ({
  key: value,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  ...held,
});

const FILES = [
  'Budget',
  'readme.md',
  'Release notes',
  'Report',
  'report-final',
  '  roadmap',
  'Zebra',
];

describe('typed', () => {
  test('a character starts a word, and one within 700 ms extends it', () => {
    const first = typed(undefined, key('r'), 1000);
    assert.deepEqual(first, { text: 'r', at: 1000 });
    assert.deepEqual(typed(first, key('e'), 1000 + WORD_MS), { text: 're', at: 1000 + WORD_MS });
  });

  test('a character after the pause starts a new word', () => {
    const first = typed(undefined, key('r'), 1000);
    assert.deepEqual(typed(first, key('p'), 1000 + WORD_MS + 1), { text: 'p', at: 1701 });
  });

  test('the pause counts from the last key, not the first', () => {
    let word = typed(undefined, key('r'), 0);
    word = typed(word, key('e'), 600);
    assert.equal(typed(word, key('p'), 1200)?.text, 'rep');
  });

  test("Space joins a word that has started and is not type-ahead's otherwise", () => {
    assert.equal(typed(undefined, key(' '), 0), undefined);
    const word = typed(undefined, key('r'), 0);
    assert.equal(typed(word, key(' '), 100)?.text, 'r ');
    assert.equal(typed(word, key(' '), 800), undefined);
  });

  test("Cmd, Ctrl and Alt, an IME composition and keys that are not one character are not type-ahead's", () => {
    for (const held of [
      { metaKey: true },
      { ctrlKey: true },
      { altKey: true },
      { isComposing: true },
    ])
      assert.equal(typed(undefined, key('a', held), 0), undefined, JSON.stringify(held));
    for (const named of ['Enter', 'Tab', 'Shift', 'Escape', 'ArrowDown', 'Backspace', 'Dead'])
      assert.equal(typed(undefined, key(named), 0), undefined, named);
  });

  test('Shift keeps a character, and an emoji is one character', () => {
    assert.equal(typed(undefined, key('R', { shiftKey: true }), 0)?.text, 'R');
    assert.equal(typed(undefined, key('😀'), 0)?.text, '😀');
  });
});

describe('endsWord', () => {
  test('Escape, the arrows, Home and End end it, a letter or Shift does not', () => {
    for (const k of ['Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'])
      assert.equal(endsWord(k), true, k);
    for (const k of ['a', ' ', 'Shift', 'Enter', 'Tab']) assert.equal(endsWord(k), false, k);
  });
});

describe('nextMatch', () => {
  test('one letter goes to the next item that starts with it, case apart', () => {
    assert.equal(nextMatch(FILES, 0, 'r'), 1);
    assert.equal(nextMatch(FILES, 1, 'R'), 2);
    assert.equal(nextMatch(FILES, 2, 'r'), 3);
  });

  test('it wraps past the end, and the current item comes last', () => {
    assert.equal(nextMatch(FILES, 6, 'b'), 0);
    assert.equal(nextMatch(FILES, 0, 'b'), 0);
    assert.equal(nextMatch(FILES, 3, 'r'), 4);
    assert.equal(nextMatch(FILES, 5, 'r'), 1);
  });

  test('leading whitespace in a title is ignored', () => {
    assert.equal(nextMatch(FILES, 4, 'r'), 5);
    assert.equal(nextMatch(FILES, 4, 'ro'), 5);
  });

  test('a longer word searches from the current item inclusive', () => {
    assert.equal(nextMatch(FILES, 3, 're'), 3);
    assert.equal(nextMatch(FILES, 3, 'rep'), 3);
    assert.equal(nextMatch(FILES, 1, 'rep'), 3);
    assert.equal(nextMatch(FILES, 3, 'repo'), 3);
    assert.equal(nextMatch(FILES, 3, 'report-'), 4);
    assert.equal(nextMatch(FILES, 4, 'rel'), 2);
  });

  test('a word with a space matches across it', () => {
    assert.equal(nextMatch(FILES, 0, 'release n'), 2);
    assert.equal(nextMatch(FILES, 0, 'release x'), undefined);
  });

  test('one letter repeated cycles through the items that start with it', () => {
    assert.equal(nextMatch(FILES, 1, 'rr'), 2);
    assert.equal(nextMatch(FILES, 2, 'rrr'), 3);
    assert.equal(nextMatch(FILES, 5, 'rrrr'), 1);
    assert.equal(nextMatch(['ab', 'b'], 0, 'aa'), 0);
  });

  test('no match is undefined, and so are no items', () => {
    assert.equal(nextMatch(FILES, 0, 'q'), undefined);
    assert.equal(nextMatch(FILES, 0, 'qq'), undefined);
    assert.equal(nextMatch([], 0, 'a'), undefined);
  });

  test('an item with no title never matches', () => {
    assert.equal(nextMatch(['', 'Apple'], 1, 'a'), 1);
    assert.equal(nextMatch(['', ''], 0, 'a'), undefined);
  });
});

describe('typeAhead', () => {
  const titles = () => FILES;

  test('"re" then "p" stays on the report it reached, and moves to it from elsewhere', () => {
    let step = typeAhead(undefined, key('r'), 0, titles, 0);
    assert.equal(step?.to, 1);
    step = typeAhead(step?.word, key('e'), 100, titles, 1);
    assert.equal(step?.to, 1);
    step = typeAhead(step?.word, key('p'), 200, titles, 1);
    assert.equal(step?.to, 3);
    step = typeAhead(step?.word, key('o'), 300, titles, 3);
    assert.equal(step?.to, 3);
  });

  test('after the pause the same keys start over from the item after the current one', () => {
    const first = typeAhead(undefined, key('r'), 0, titles, 0);
    const second = typeAhead(first?.word, key('r'), WORD_MS + 1, titles, 1);
    assert.equal(second?.word.text, 'r');
    assert.equal(second?.to, 2);
  });

  test('with no match the word keeps growing', () => {
    let step = typeAhead(undefined, key('x'), 0, titles, 0);
    assert.equal(step?.to, undefined);
    step = typeAhead(step?.word, key('b'), 100, titles, 0);
    assert.equal(step?.word.text, 'xb');
    assert.equal(step?.to, undefined);
  });

  test("a key that is not type-ahead's gives no step, and does not read the titles", () => {
    const read = () => assert.fail('titles read');
    assert.equal(typeAhead(undefined, key('Enter'), 0, read, 0), undefined);
    assert.equal(typeAhead(undefined, key('a', { metaKey: true }), 0, read, 0), undefined);
    assert.equal(typeAhead(undefined, key(' '), 0, read, 0), undefined);
  });
});
