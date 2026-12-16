import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Avatar } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// The letters of an avatar sit on the centre of its square whatever line height or type size the
// parent hands down, as when a product puts one in a row or a title with its own text rules.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SIZES = ['xs', 'sm', 'md', 'lg'];
const MARKS = [
  { label: 'initials', props: { name: 'Priya Nair' } },
  { label: 'monogram', props: { name: 'Claude', kind: 'agent', monogram: 'Cl' } },
];

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 600, height: 400 } });
});
after(() => browser?.close());

const offset = async (props, size, host) => {
  const markup = renderToStaticMarkup(h(Avatar, { ...props, size }));
  await page.setContent(
    withStyles(
      '<html><body><div id="host" style="' + host + '">' + markup + '</div></body></html>',
      css,
    ),
  );
  return page.locator('.os-avatar').evaluate((el) => {
    const range = globalThis.document.createRange();
    range.selectNodeContents(el);
    const letters = range.getBoundingClientRect();
    const square = el.getBoundingClientRect();
    return letters.top + letters.height / 2 - (square.top + square.height / 2);
  });
};

for (const { label, props } of MARKS) {
  for (const lineHeight of [16, 24, 32]) {
    test(label + ' stay centred in a parent of line-height ' + lineHeight + 'px', async () => {
      for (const size of SIZES) {
        const dy = await offset(props, size, 'line-height:' + lineHeight + 'px');
        assert.ok(Math.abs(dy) <= 0.5, size + ' is ' + dy + 'px off the centre');
      }
    });
  }

  test(label + ' ignore a parent type size', async () => {
    for (const size of SIZES) {
      const dy = await offset(props, size, 'font-size:20px;line-height:32px');
      assert.ok(Math.abs(dy) <= 0.5, size + ' is ' + dy + 'px off the centre');
    }
  });
}
