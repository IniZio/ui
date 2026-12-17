import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Avatar } from '@iniz/ui';

const html = (props) => renderToStaticMarkup(h(Avatar, { name: 'Claude', ...props }));

test('an agent with a monogram shows it in place of the bot glyph', () => {
  const out = html({ kind: 'agent', monogram: 'Cl' });
  assert.match(out, /data-kind="agent"/);
  assert.match(out, />Cl<\/span>/);
  assert.match(out, /aria-label="Claude"/);
  assert.doesNotMatch(out, /<svg/);
});

test('an agent without a monogram keeps the bot glyph', () => {
  const out = html({ kind: 'agent' });
  assert.match(out, /<svg [^>]*data-glyph="bot"/);
});

test('at xs a monogram shows only its first character, and the name stays whole', () => {
  const out = html({ kind: 'agent', monogram: 'Cl', size: 'xs' });
  assert.match(out, /data-monogram=""[^>]*><span[^>]*>C<\/span>/);
  assert.doesNotMatch(out, />Cl</);
  assert.match(out, /aria-label="Claude"/);
  assert.match(html({ kind: 'agent', monogram: 'Ünal', size: 'xs' }), />Ü<\/span>/);
});

test('from sm up a monogram keeps both characters', () => {
  for (const size of ['sm', 'md', 'lg']) {
    assert.match(html({ kind: 'agent', monogram: 'Cl', size }), />Cl<\/span>/, size);
  }
});

test('at xs a badge joins the name and the monogram still shows one character', () => {
  const out = html({
    kind: 'agent',
    monogram: 'Cl',
    size: 'xs',
    badge: { glyph: 'tick', label: 'finished' },
  });
  assert.match(out, /aria-label="Claude, finished"/);
  assert.match(out, /data-monogram=""[^>]*><span[^>]*>C<\/span>/);
});

test('a person ignores the monogram', () => {
  const out = html({ name: 'Priya Nair', monogram: 'Cl' });
  assert.match(out, />PN<\/span>/);
  assert.doesNotMatch(out, /Cl|data-kind/);
});
