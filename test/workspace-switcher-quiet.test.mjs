import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorkspaceSwitcher } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const html = (props) => renderToStaticMarkup(h(WorkspaceSwitcher, { name: 'Northwind', ...props }));

test('the default variant keeps its tile and its up-down glyph', () => {
  const out = html({});
  assert.match(out, /data-variant="default"/);
  assert.match(out, /os-workspace-switcher-mark/);
  assert.match(out, /data-glyph="chevron-up-down"/);
});

test('quiet has no tile, even with an initial, and a chevron-down glyph', () => {
  const out = html({ variant: 'quiet', initial: 'Z' });
  assert.match(out, /data-variant="quiet"/);
  assert.doesNotMatch(out, /os-workspace-switcher-mark/);
  assert.doesNotMatch(out, />Z</);
  assert.match(out, /data-glyph="chevron-down"/);
  assert.doesNotMatch(out, /chevron-up-down/);
});

test('quiet keeps the hidden switch text and the name', () => {
  const out = html({ variant: 'quiet' });
  assert.match(out, />Northwind<\/span>/);
  assert.match(out, />, switch workspace</);
});

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/WorkspaceSwitcher/WorkspaceSwitcher.html', import.meta.url),
  'utf8',
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
});
after(() => browser?.close());

const QUIET = '.os-workspace-switcher[data-variant="quiet"][data-state="rest"]';

test('quiet is as wide as its content and its glyph is 12px', async () => {
  await page.setContent(withStyles('<html><body>' + fixture + '</body></html>', css));
  const read = await page.locator(QUIET).evaluate((el) => {
    const width = (node) => node.getBoundingClientRect().width;
    const cs = globalThis.getComputedStyle(el);
    const name = el.querySelector('.os-workspace-switcher-name');
    const glyph = el.querySelector('svg');
    return {
      width: width(el),
      content:
        parseFloat(cs.paddingLeft) +
        width(name) +
        parseFloat(cs.columnGap) +
        width(glyph) +
        parseFloat(cs.paddingRight),
      glyph: [width(glyph), glyph.getBoundingClientRect().height],
      display: cs.display,
    };
  });
  assert.equal(read.display, 'inline-flex');
  assert.equal(read.width, read.content);
  assert.deepEqual(read.glyph, [12, 12]);
});

test('quiet shrinks in a narrow row and the name ends in an ellipsis', async () => {
  const markup = renderToStaticMarkup(
    h(
      'div',
      { id: 'row', style: { display: 'flex', width: '80px' } },
      h(WorkspaceSwitcher, { name: 'A workspace with a very long name', variant: 'quiet' }),
    ),
  );
  await page.setContent(withStyles('<html><body>' + markup + '</body></html>', css));
  const read = await page.locator('#row').evaluate((row) => {
    const name = row.querySelector('.os-workspace-switcher-name');
    return {
      button: row.firstElementChild.getBoundingClientRect().width,
      clipped: name.scrollWidth > name.clientWidth,
      overflow: globalThis.getComputedStyle(name).textOverflow,
    };
  });
  assert.ok(read.button <= 80, 'the button is ' + read.button + 'px in an 80px row');
  assert.equal(read.clipped, true);
  assert.equal(read.overflow, 'ellipsis');
});
