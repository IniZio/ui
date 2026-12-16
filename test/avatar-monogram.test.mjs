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

test('a person ignores the monogram', () => {
  const out = html({ name: 'Priya Nair', monogram: 'Cl' });
  assert.match(out, />PN<\/span>/);
  assert.doesNotMatch(out, /Cl|data-kind/);
});
