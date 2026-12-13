import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

const osCss = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
const section = readme.split('### Theme knobs')[1] ?? '';
const knobs = /```css\n([\s\S]*?)```/.exec(section)?.[1];

let browser;
let page;
before(async () => {
  assert.ok(knobs, 'README has a css block under "Theme knobs"');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
  await page.setContent(
    withStyles(
      '<html><body><button class="os-button" data-variant="primary" data-size="md">Save</button></body></html>',
      osCss,
    ),
  );
});
after(() => browser?.close());

const probe = (property, value) =>
  page.locator('body').evaluate(
    (body, [p, v]) => {
      const doc = body.ownerDocument;
      const el = doc.createElement('i');
      el.style.setProperty(p, v);
      body.append(el);
      const computed = doc.defaultView.getComputedStyle(el).getPropertyValue(p);
      el.remove();
      return computed;
    },
    [property, value],
  );
const read = (name) =>
  page
    .locator('html')
    .evaluate(
      (root, n) => root.ownerDocument.defaultView.getComputedStyle(root).getPropertyValue(n).trim(),
      name,
    );
const button = (prop) =>
  page
    .locator('.os-button')
    .evaluate((el, p) => el.ownerDocument.defaultView.getComputedStyle(el)[p], prop);
const colorOf = (token) => probe('color', `var(${token})`);

test('the README knob block changes the accent, the hue and the text face of the package', async () => {
  const before = {
    hue: await read('--k-hue'),
    font: await button('fontFamily'),
    accent: await colorOf('--os-accent'),
  };
  await page.addStyleTag({ content: knobs });
  assert.equal(await read('--k-hue'), '160');
  assert.notEqual(before.hue, '160');
  assert.notEqual(await colorOf('--os-accent'), before.accent);
  assert.match(await button('fontFamily'), /^"?IBM Plex Sans\b/);
  assert.doesNotMatch(before.font, /^"?IBM Plex Sans\b/);
});

test('dark mode follows the product color-scheme', async () => {
  await page.addStyleTag({ content: knobs });
  const light = await probe('background-color', 'var(--os-bg)');
  await page.addStyleTag({ content: ':root { color-scheme: dark; }' });
  assert.notEqual(await probe('background-color', 'var(--os-bg)'), light);
});
