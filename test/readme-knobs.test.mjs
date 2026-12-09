import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const osCss = await readFile(
  fileURLToPath(import.meta.resolve('@inizio/ui/os.css')),
  'utf8',
);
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
    '<html><body><button class="os-button" data-variant="primary" data-size="md">Save</button></body></html>',
  );
  await page.addStyleTag({ content: osCss });
});
after(() => browser?.close());

const read = (name) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
const colorOf = (token) =>
  page.evaluate((t) => {
    const probe = document.createElement('i');
    probe.style.color = `var(${t})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
const button = (prop) =>
  page.locator('.os-button').evaluate((el, p) => getComputedStyle(el)[p], prop);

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
  assert.match(await button('fontFamily'), /^Inter\b/);
  assert.doesNotMatch(before.font, /^Inter\b/);
});

test('dark mode follows the product color-scheme', async () => {
  await page.addStyleTag({ content: knobs });
  const surface = () =>
    page.evaluate(() => {
      const probe = document.createElement('i');
      probe.style.background = 'var(--os-bg)';
      document.body.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    });
  const light = await surface();
  await page.addStyleTag({ content: ':root { color-scheme: dark; }' });
  assert.notEqual(await surface(), light);
});
