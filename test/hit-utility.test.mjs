import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

/** A product page in guest mode: the host sets its body type and leaves links to the browser, os.css loads beside it, no base.css. */
const HOST = 'body { padding: 40px; font: 17px/1.7 Georgia, serif; color: rgb(51, 17, 0); }';
const BODY = `
  <p><a class="os-hit" href="/x" data-probe="hit">Open</a></p>
  <p><a href="/x" data-probe="plain">Open</a></p>
  <div class="os-hit" data-probe="wrap"><span class="os-badge" data-probe="inner">3</span></div>
  <span class="os-badge" data-probe="alone">3</span>
`;
const PROPS = [
  'color',
  'font-family',
  'font-size',
  'line-height',
  'box-sizing',
  'text-decoration-line',
  'text-decoration-thickness',
  'text-underline-offset',
  'outline-style',
  'outline-color',
  'outline-width',
  'outline-offset',
];

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page = await context.newPage();
  await page.setContent(
    withStyles(`<html><head><style>${HOST}</style></head><body>${BODY}</body></html>`, css),
  );
});
after(() => browser?.close());

const read = (probe) =>
  page.locator(`[data-probe="${probe}"]`).evaluate((el, props) => {
    const style = el.ownerDocument.defaultView.getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, style.getPropertyValue(p)]));
  }, PROPS);

test('os-hit on a product link leaves its colour, decoration, type and focus ring to the host', async () => {
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').getAttribute('data-probe'), 'hit');
  const hit = await read('hit');
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').getAttribute('data-probe'), 'plain');
  assert.deepEqual(hit, await read('plain'));
});

test('os-hit still gives the link a 44px tap area under a coarse pointer', async () => {
  const hits = await page.locator('[data-probe="hit"]').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const at = (dx, dy) => el.ownerDocument.elementFromPoint(x + dx, y + dy) === el;
    return { up: at(0, -21), down: at(0, 21), height: r.height };
  });
  assert.ok(hits.height < 44, JSON.stringify(hits));
  assert.ok(hits.up && hits.down, JSON.stringify(hits));
});

test('a package element inside an os-hit wrapper still takes the package type', async () => {
  assert.deepEqual(await read('inner'), await read('alone'));
});
