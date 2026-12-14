import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Avatar } from '@iniz/ui';

const html = (props) => renderToStaticMarkup(h(Avatar, { name: 'Claude', ...props }));

test('a person stays the default: initials, no agent mark', () => {
  const out = html({ name: 'Priya Nair' });
  assert.match(out, />PN<\/span>/);
  assert.doesNotMatch(out, /data-kind|<svg/);
});

test('an agent shows a glyph instead of initials and keeps its name', () => {
  const out = html({ kind: 'agent', name: 'Claude', initials: 'AI' });
  assert.match(out, /aria-label="Claude"/);
  assert.match(out, /data-kind="agent"/);
  assert.match(out, /<svg [^>]*data-glyph="bot"/);
  assert.doesNotMatch(out, />AI</);
  assert.doesNotMatch(out, />C</);
});

test('an agent with a badge keeps the glyph and joins the badge words to its name', () => {
  const out = html({ kind: 'agent', badge: { glyph: 'tick', label: 'finished' } });
  assert.match(out, /aria-label="Claude, finished"/);
  assert.match(out, /data-kind="agent"[^>]*>.*data-glyph="bot"/);
});
