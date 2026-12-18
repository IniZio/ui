import assert from 'node:assert/strict';
import process from 'node:process';
import { afterEach, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderGlyph } from '@iniz/ui';

// A glyph slot takes a glyph name or a node. A string that is not a glyph name got past the type, and
// is never meant as text: it renders nothing, and development says so once per string.

const html = (glyph) => renderToStaticMarkup(h('span', null, renderGlyph(glyph)));
const mode = process.env.NODE_ENV;
afterEach(() => {
  process.env.NODE_ENV = mode;
});

const errors = (t) => {
  const seen = [];
  t.mock.method(globalThis.console, 'error', (...args) => seen.push(args.join(' ')));
  return seen;
};

test('development: an unknown string renders nothing and is reported once per string', (t) => {
  process.env.NODE_ENV = 'development';
  const seen = errors(t);
  assert.equal(html('dev-unknown-a'), '<span></span>');
  assert.equal(html('dev-unknown-a'), '<span></span>');
  assert.equal(html('dev-unknown-b'), '<span></span>');
  assert.equal(seen.length, 2, seen.join('\n'));
  assert.match(seen[0], /"dev-unknown-a" is not a glyph name/);
  assert.match(seen[1], /"dev-unknown-b" is not a glyph name/);
});

test('production: an unknown string renders nothing and says nothing', (t) => {
  process.env.NODE_ENV = 'production';
  const seen = errors(t);
  assert.equal(html('prod-unknown'), '<span></span>');
  assert.deepEqual(seen, []);
});

test('a glyph name renders its icon, and says nothing', (t) => {
  process.env.NODE_ENV = 'development';
  const seen = errors(t);
  assert.match(html('upload'), /<svg[^>]*data-glyph="upload"/);
  assert.deepEqual(seen, []);
});

test('a node is placed as it is', (t) => {
  process.env.NODE_ENV = 'development';
  const seen = errors(t);
  assert.equal(html(h('b', null, 'B')), '<span><b>B</b></span>');
  assert.equal(html(null), '<span></span>');
  assert.equal(html(7), '<span>7</span>');
  assert.deepEqual(seen, []);
});
