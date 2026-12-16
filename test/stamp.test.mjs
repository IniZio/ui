import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Stamp } from '@iniz/ui';

const html = (props, kids = 'v7') => renderToStaticMarkup(h(Stamp, props, kids));

test('a stamp is a neutral span by default', () => {
  const out = html({});
  assert.match(out, /^<span /);
  assert.match(out, /class="os-stamp"/);
  assert.match(out, /data-tone="neutral"/);
  assert.doesNotMatch(out, /data-size/);
  assert.match(out, />v7<\/span>$/);
});

test('signal and sm are typed props that render as data attributes', () => {
  const out = html({ tone: 'signal', size: 'sm' });
  assert.match(out, /data-tone="signal"/);
  assert.match(out, /data-size="sm"/);
});

test('title and aria-label pass through', () => {
  const out = html({ title: 'Version 7', 'aria-label': 'Version 7' });
  assert.match(out, /title="Version 7"/);
  assert.match(out, /aria-label="Version 7"/);
});
