import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Panel } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A terminal panel is a dark well for command output. It stays dark in both colour schemes.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

test('the terminal variant renders data-variant="terminal"', () => {
  const out = renderToStaticMarkup(h(Panel, { variant: 'terminal', title: 'Shell' }, 'ls'));
  assert.match(out, /data-variant="terminal"/);
});

test('the body of a terminal is a focusable region so its scrolling works from the keyboard', () => {
  const out = renderToStaticMarkup(h(Panel, { variant: 'terminal', title: 'Shell' }, 'ls'));
  assert.match(out, /<div class="os-panel-body" tabindex="0">/);
});

test('the other variants keep a plain body', () => {
  const out = renderToStaticMarkup(h(Panel, { variant: 'well', title: 'Shell' }, 'ls'));
  assert.doesNotMatch(out, /tabindex/);
});

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 900, height: 700 } });
});
after(() => browser?.close());

// Chrome reports an oklch colour as oklch(), so each is painted on a 1px canvas to read its sRGB.
const grey = (colour) =>
  page.evaluate((colour) => {
    const ctx = Object.assign(globalThis.document.createElement('canvas'), {
      width: 1,
      height: 1,
    }).getContext('2d');
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return (r + g + b) / 3;
  }, colour);

for (const scheme of ['light', 'dark']) {
  test(`the terminal well and its head are dark in the ${scheme} scheme`, async () => {
    const body = renderToStaticMarkup(
      h(Panel, { variant: 'terminal', title: 'Shell' }, h('p', null, 'ls -la')),
    );
    await page.setContent(
      withStyles(`<html data-scheme="${scheme}"><body style="margin:0">${body}</body></html>`, css),
    );
    const read = (sel, prop) =>
      page.$eval(sel, (el, prop) => globalThis.getComputedStyle(el)[prop], prop);
    const root = await read('.os-panel', 'backgroundColor');
    const head = await read('.os-panel-head', 'backgroundColor');
    const text = await read('.os-panel-body', 'color');
    assert.ok((await grey(root)) < 70, `well ${root}`);
    assert.ok((await grey(head)) < 80, `head ${head}`);
    assert.ok((await grey(text)) > 170, `text ${text}`);
  });
}

test('the body sets the mono face at 12px over 18px and scrolls', async () => {
  const body = renderToStaticMarkup(h(Panel, { variant: 'terminal', title: 'Shell' }, 'ls'));
  await page.setContent(withStyles(`<html><body style="margin:0">${body}</body></html>`, css));
  const got = await page.$eval('.os-panel-body', (el) => {
    const c = globalThis.getComputedStyle(el);
    return { font: c.fontFamily, size: c.fontSize, lh: c.lineHeight, overflowY: c.overflowY };
  });
  assert.match(got.font, /Geist Mono|monospace/);
  assert.equal(got.size, '12px');
  assert.equal(got.lh, '18px');
  assert.equal(got.overflowY, 'auto');
});
