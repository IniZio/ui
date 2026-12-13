import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Textarea } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// An auto-growing text area is as tall as its text, from one line up to maxRows lines, and
// scrolls past that. A plain one keeps the height its rows give it.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const page_ = (props) =>
  withStyles(
    '<html><body>' +
      renderToStaticMarkup(h(Textarea, { 'aria-label': 'Note', ...props })) +
      '</body></html>',
    css,
  );

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
});
after(() => browser?.close());

const lines = (n) => Array.from({ length: n }, (_, i) => 'line ' + i).join('\n');
const measure = async (props, text) => {
  await page.setContent(page_(props));
  const box = page.getByRole('textbox', { name: 'Note' });
  await box.fill(text);
  return box.evaluate((el) => {
    const style = el.ownerDocument.defaultView.getComputedStyle(el);
    return {
      height: el.getBoundingClientRect().height,
      line: parseFloat(style.lineHeight),
      padding: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom),
      overflows: el.scrollHeight > el.clientHeight,
    };
  });
};

test('it grows by one line for each line of text', async () => {
  const one = await measure({ autoGrow: true, maxRows: 8 }, lines(3));
  const two = await measure({ autoGrow: true, maxRows: 8 }, lines(5));
  assert.equal(two.height - one.height, 2 * one.line);
  assert.equal(two.overflows, false);
});

test('it stops growing at maxRows and scrolls the rest', async () => {
  const capped = await measure({ autoGrow: true, maxRows: 4 }, lines(12));
  const four = await measure({ autoGrow: true, maxRows: 4 }, lines(4));
  assert.equal(capped.height, 4 * capped.line + capped.padding);
  assert.equal(four.height, capped.height);
  assert.equal(capped.overflows, true);
});

test('without autoGrow the height stays where its rows put it', async () => {
  const few = await measure({ rows: 2 }, lines(1));
  const many = await measure({ rows: 2 }, lines(12));
  assert.equal(many.height, few.height);
});

test('a maxRows the package cannot cap throws instead of growing without limit', () => {
  assert.throws(() => page_({ autoGrow: true, maxRows: 0 }), RangeError);
  assert.throws(() => page_({ autoGrow: true, maxRows: 2.5 }), RangeError);
});
