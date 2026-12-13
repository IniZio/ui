import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = (name) =>
  readFile(new URL(`../src/components/${name}/${name}.html`, import.meta.url), 'utf8');

/** A host whose base layer colours every heading, under the one layer line a product writes first. */
const HOST = `@layer theme, base, os, components, utilities;
@layer base { h1, h2, h3, h4, h5, h6 { color: rgb(255, 0, 170); } }`;

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
});
after(() => browser?.close());

const titleColours = async (selector, html, host) => {
  const head = host ? `<style>${HOST}</style>` : '';
  await page.setContent(
    withStyles(`<html data-scheme="light"><head>${head}</head><body>${html}</body></html>`, css),
  );
  return page
    .locator(selector)
    .evaluateAll((els) => els.map((el) => el.ownerDocument.defaultView.getComputedStyle(el).color));
};

// Every heading its fixture renders: the four titles of the pilot issue, and the other library headings.
for (const component of [
  'PageHead',
  'Panel',
  'Dialog',
  'Sheet',
  'EmptyState',
  'ErrorState',
  'Popover',
  'SplitView',
]) {
  const selector = 'h1, h2, h3, h4, h5, h6';
  {
    test(`${component}: a host colour rule on h1..h6 does not change the title colour`, async () => {
      const html = await fixture(component);
      const alone = await titleColours(selector, html, false);
      const hosted = await titleColours(selector, html, true);
      assert.ok(alone.length > 0, 'the fixture has a title');
      assert.ok(!alone.includes('rgb(255, 0, 170)'));
      assert.deepEqual(hosted, alone);
    });
  }
}
