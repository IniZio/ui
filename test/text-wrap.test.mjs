import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Text } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A long value with no space in it, such as a hash or a path, runs past a narrow box unless the
// Text is told it may break anywhere.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const VALUE = 'sha256-' + 'abcdef0123456789'.repeat(8);
const page_ = (props) =>
  withStyles(
    '<html><body><div style="width:160px">' +
      renderToStaticMarkup(h(Text, { as: 'p', ...props }, VALUE)) +
      '</div></body></html>',
    css,
  );

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
});
after(() => browser?.close());

const widths = async (props) => {
  await page.setContent(page_(props));
  return page.locator('.os-text').evaluate((el) => ({
    box: el.getBoundingClientRect().width,
    content: el.scrollWidth,
    lines: Math.round(
      el.getBoundingClientRect().height /
        parseFloat(el.ownerDocument.defaultView.getComputedStyle(el).lineHeight),
    ),
  }));
};

test('a long unbroken value runs past its box by default', async () => {
  const { box, content } = await widths({});
  assert.ok(content > box, 'expected the value to overflow, got ' + content + ' in ' + box);
});

test('wrap="anywhere" breaks it onto more lines inside the box', async () => {
  const { box, content, lines } = await widths({ wrap: 'anywhere' });
  assert.ok(content <= box, 'overflows: ' + content + ' in ' + box);
  assert.ok(lines > 1);
});

test('truncate still cuts one line when wrap is set', async () => {
  const { lines, content, box } = await widths({ wrap: 'anywhere', truncate: true });
  assert.equal(lines, 1);
  assert.ok(content >= box);
});
