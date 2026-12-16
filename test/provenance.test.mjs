import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provenance } from '@iniz/ui';

const html = (props) => renderToStaticMarkup(h(Provenance, props));

test('label, a dot, then the source in its own element', () => {
  const out = html({ label: 'via MCP', source: 'claude-code' });
  assert.match(out, /class="os-provenance"/);
  assert.match(out, /class="os-provenance">via MCP<span/);
  assert.match(out, /class="os-provenance-sep" aria-hidden="true">·</);
  assert.match(out, /class="os-provenance-source">claude-code</);
  assert.doesNotMatch(out, /<a /);
});

test('href makes the source a link', () => {
  const out = html({ label: 'via MCP', source: 'claude-code', href: '/tools/claude-code' });
  assert.match(
    out,
    /<a [^>]*class="os-provenance-source"[^>]*href="\/tools\/claude-code"|<a [^>]*href="\/tools\/claude-code"[^>]*class="os-provenance-source"/,
  );
});

test('with no source the label stands alone', () => {
  const out = html({ label: 'uploaded' });
  assert.match(out, /uploaded/);
  assert.doesNotMatch(out, /sep|source|·/);
});
