import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LinkChip, LinkChips, Thumb } from '@iniz/ui';
import { readFileSync } from 'node:fs';
import { launch, open } from './support/styled-page.mjs';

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

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

test('a chip alone hugs its content in a grid, a column and a block', async () => {
  const chip = html({ href: '/a', label: 'Saved' });
  const body =
    '<div style="display:grid;width:600px">' +
    chip +
    '</div>' +
    '<div style="display:flex;flex-direction:column;width:600px">' +
    chip +
    '</div>' +
    '<div style="width:600px">' +
    chip +
    '</div>';
  const page = await open(browser, body);
  const widths = await page
    .locator('.os-link-chip')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  assert.equal(widths.length, 3);
  for (const w of widths) assert.ok(w < 150, String(widths));
  assert.equal(new Set(widths.map((w) => Math.round(w))).size, 1, String(widths));
});

test('the picture specimen shows a real micro Thumb, in the story and the fixture', () => {
  const dir = 'src/components/LinkChip/';
  const story = readFileSync(dir + 'LinkChip.stories.tsx', 'utf8');
  assert.match(story, /<Thumb src=\{PAGES\[\d\]\} alt="" size="micro" \/>/);
  const fixture = readFileSync(dir + 'LinkChip.html', 'utf8');
  assert.match(
    fixture,
    /os-link-chip-lead" aria-hidden="true"><span class="os-thumb" data-size="micro"><img class="os-thumb-image" src="\/specimen\/pages\/blue\.svg"/,
  );
});
