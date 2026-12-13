import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, Kbd } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const markup = renderToStaticMarkup(
  h(
    'body',
    null,
    h(Button, { 'data-case': 'md', shortcut: ['⌘', 'K'] }, 'Search'),
    h(Button, { 'data-case': 'sm', size: 'sm', shortcut: ['R'] }, 'Run'),
    h(Button, { 'data-case': 'primary', variant: 'primary', shortcut: ['⏎'] }, 'Save'),
    h('p', null, h(Kbd, { 'data-case': 'loose' }, 'K')),
  ),
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
  await page.setContent(withStyles(`<html data-scheme="light">${markup}</html>`, css));
});
after(() => browser?.close());

const key = (button) =>
  page
    .locator(`[data-case="${button}"] kbd`)
    .first()
    .evaluate((kbd) => {
      const style = kbd.ownerDocument.defaultView.getComputedStyle(kbd);
      const box = kbd.getBoundingClientRect();
      return { size: style.fontSize, height: box.height, width: box.width };
    });

for (const name of ['md', 'sm', 'primary']) {
  test(`a key cap in a ${name} button is 12px text on an 18px cap`, async () => {
    const cap = await key(name);
    assert.equal(cap.size, '12px');
    assert.equal(cap.height, 18);
    assert.ok(cap.width >= 18, 'at least 18px wide');
  });
}

test('a key cap in a button is as big as a loose one', async () => {
  const loose = await page
    .locator('[data-case="loose"]')
    .evaluate((kbd) => kbd.ownerDocument.defaultView.getComputedStyle(kbd).fontSize);
  assert.equal((await key('md')).size, loose);
});
