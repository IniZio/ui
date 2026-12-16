import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LinkChip, LinkChips, Thumb } from '@iniz/ui';

const html = (props, row) => {
  const chip = h(LinkChip, props);
  return renderToStaticMarkup(row ? h(LinkChips, { 'aria-label': 'Shortcuts' }, chip) : chip);
};

test('a link chip is a link with a strong label', () => {
  const out = html({ href: '/saved', label: 'Weekly review' });
  assert.match(out, /^<a /);
  assert.match(out, /class="os-link-chip"/);
  assert.match(out, /href="\/saved"/);
  assert.match(out, /<span class="os-link-chip-label">Weekly review<\/span>/);
  assert.doesNotMatch(out, /os-link-chip-(lead|meta|count)/);
});

test('a glyph name renders the package glyph in the lead slot', () => {
  const out = html({ href: '/a', label: 'Saved', glyph: 'bell' });
  assert.match(
    out,
    /<span class="os-link-chip-lead"[^>]*><svg[^>]*class="os-icon"[^>]*data-glyph="bell"/,
  );
});

test('a picture node renders in the lead slot, as a Thumb does', () => {
  const picture = h(Thumb, { alt: '', size: 'micro' });
  const out = html({ href: '/a', label: 'Saved', picture });
  assert.match(out, /os-link-chip-lead/);
  assert.match(out, /class="os-thumb/);
});

test('meta and count follow the label, a zero count still shows', () => {
  const out = html({ href: '/a', label: 'Saved', meta: '2d ago', count: 0 });
  const at = (cls) => out.indexOf('os-link-chip-' + cls);
  assert.ok(at('label') > 0 && at('label') < at('meta') && at('meta') < at('count'));
  assert.match(out, /os-link-chip-count">0</);
});

test('link props and className pass through', () => {
  const out = html({
    href: '/a',
    label: 'Saved',
    className: 'host',
    target: '_blank',
    'data-x': '1',
  });
  assert.match(out, /class="os-link-chip host"/);
  assert.match(out, /target="_blank"/);
  assert.match(out, /data-x="1"/);
});

test('a row is a labelled list that holds each chip in a list item', () => {
  const out = html({ href: '/a', label: 'Saved' }, true);
  assert.match(out, /^<div[^>]*role="list"/);
  assert.match(out, /aria-label="Shortcuts"/);
  assert.match(out, /class="os-link-chip-row/);
  assert.match(out, /<div[^>]*role="listitem"[^>]*><a [^>]*class="os-link-chip"/);
});
