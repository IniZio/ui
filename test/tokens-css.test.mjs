import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const href = import.meta.resolve('@iniz/ui/tokens.css');
const tokens = await readFile(fileURLToPath(href), 'utf8');

test('the ./tokens.css export resolves to dist/tokens.css', () => {
  assert.match(href, /\/dist\/tokens\.css$/);
});

test('tokens.css declares the --os-* tokens and holds no component rule', () => {
  const selectors = [];
  postcss.parse(tokens).walkRules((rule) => selectors.push(rule.selector));
  assert.ok(selectors.length > 0);
  for (const selector of selectors) {
    assert.match(selector, /^:(root|where\(:root\))/, `"${selector}" is not a :root rule`);
  }
  assert.doesNotMatch(tokens, /\.os-/);
  for (const name of ['--os-raised', '--os-text', '--os-muted', '--os-line']) {
    assert.ok(tokens.includes(`${name}:`), `${name} is declared`);
  }
});

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
});
after(() => browser?.close());

test('a page that loads only tokens.css reads light and dark values of a token', async () => {
  const read = async (scheme) => {
    await page.setContent(
      `<html data-scheme="${scheme}"><head><style>${tokens}</style></head><body><i id="probe" style="color:var(--os-text)"></i></body></html>`,
    );
    return page
      .locator('#probe')
      .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).color);
  };
  const light = await read('light');
  const dark = await read('dark');
  assert.notEqual(light, dark);
  assert.notEqual(light, 'rgb(0, 0, 0)');
});
