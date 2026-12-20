import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Property, PropertyList } from '@iniz/ui';
import { launch, open, token } from './support/styled-page.mjs';

// A link inside a plain value reads as a link at rest: accent colour, underlined, with the package focus ring.

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const list = (...rows) => h(PropertyList, { 'aria-label': 'Details' }, ...rows);
const link = h('a', { href: '#site' }, 'site');
const rowsOf = (props) => [
  h(Property, { key: 'plain', label: 'Kind', ...props }, 'Report'),
  h(Property, { key: 'link', label: 'In', ...props }, link),
];

const read = async (html, scheme = 'light') => {
  const page = await open(browser, html, { scheme });
  const result = await page.evaluate(() => {
    const s = (el) => {
      const c = globalThis.getComputedStyle(el);
      return { color: c.color, line: c.textDecorationLine };
    };
    const dds = [...globalThis.document.querySelectorAll('dd')];
    return { value: s(dds[0]), link: s(dds[1].querySelector('a')) };
  });
  await page.keyboard.press('Tab');
  result.focus = await page.evaluate(() => {
    const c = globalThis.getComputedStyle(globalThis.document.activeElement);
    return {
      tag: globalThis.document.activeElement.tagName,
      style: c.outlineStyle,
      width: c.outlineWidth,
      color: c.outlineColor,
    };
  });
  result.accent = await token(page, 'accent', 'color');
  result.ring = await token(page, 'focus', 'color');
  await page.context().close();
  return result;
};

const forms = {
  'no cut': {},
  'lines 1': { lines: 1 },
  'lines 2': { lines: 2 },
};

for (const [name, props] of Object.entries(forms)) {
  for (const scheme of ['light', 'dark']) {
    test(`a link in a value differs from plain text and is underlined at rest (${name}, ${scheme})`, async () => {
      const result = await read(renderToStaticMarkup(list(...rowsOf(props))), scheme);
      assert.notEqual(result.link.color, result.value.color);
      assert.equal(result.link.color, result.accent);
      assert.match(result.link.line, /underline/);
      assert.equal(result.focus.color, result.ring);
      assert.equal(result.focus.tag, 'A');
      assert.equal(result.focus.style, 'solid');
      assert.equal(result.focus.width, '2px');
    });
  }
}

test('the plain HTML form reads the same', async () => {
  const row = (label, value, lines = '') =>
    `<div class="os-property-list-row" data-kind="plain"${lines}><dt class="os-property-list-term">${label}</dt><dd class="os-property-list-value">${value}</dd></div>`;
  const html = `<dl class="os-property-list" aria-label="Details">${row('Kind', 'Report')}${row('In', '<a href="#site">site</a>', ' data-lines="1"')}</dl>`;
  const result = await read(html);
  assert.notEqual(result.link.color, result.value.color);
  assert.equal(result.link.color, result.accent);
  assert.match(result.link.line, /underline/);
});
