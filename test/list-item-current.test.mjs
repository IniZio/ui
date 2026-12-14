import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

/* global document, getComputedStyle, window -- read inside page.evaluate */

// A list/detail screen marks the open row. current renders aria-current on the row, and aria-current
// or aria-selected draws the soft selection fill (--os-selected, ink 6.5%). data-* attributes and
// event handlers land on the item, the listitem that also holds the row's actions.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { List, ListItem, IconButton } from ${JSON.stringify(entry)};
window.menus = [];
createRoot(document.getElementById('root')).render(
  h(List, { 'aria-label': 'Versions' },
    h(ListItem, { title: 'Version 3', href: '#v3', current: 'page' }),
    h(ListItem, { title: 'Version 2', href: '#v2', 'data-version': '2',
      onContextMenu: (e) => { e.preventDefault(); window.menus.push('v2'); },
      actions: h(IconButton, { icon: 'archive', label: 'Archive version 2', size: 'sm' }) }),
    h(ListItem, { title: 'Version 1', 'aria-selected': true }),
    h(ListItem, { title: 'Version 0', onClick: () => {}, current: true }),
  ),
);`;

const bundle = async () => {
  const virtual = '\0current-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'current-entry',
        resolveId: (source) => (source.endsWith('current-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'current-entry', formats: ['iife'], name: 'Entry', fileName: 'entry' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: await bundle() });
  await page.getByRole('list').waitFor();
});
after(() => browser?.close());

/** The colour a token resolves to here, read through a probe element. */
const token = (name) =>
  page.evaluate((name) => {
    const probe = document.createElement('i');
    probe.style.background = 'var(' + name + ')';
    document.querySelector('.os-list').append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  }, name);

const fillOf = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);
const rowOf = (title) =>
  page
    .getByRole('listitem')
    .filter({ hasText: title })
    .locator(':scope > :is(a, button, div)')
    .first();

test('a current row says so and takes the selected fill', async () => {
  const link = page.getByRole('link', { name: 'Version 3' });
  assert.equal(await link.getAttribute('aria-current'), 'page');
  assert.equal(await fillOf(link), await token('--os-selected'));
});

test('current true marks a button row as aria-current true', async () => {
  const button = page.getByRole('button', { name: 'Version 0' });
  assert.equal(await button.getAttribute('aria-current'), 'true');
  assert.equal(await fillOf(button), await token('--os-selected'));
});

test('an aria-selected row takes the selected fill', async () => {
  assert.equal(await fillOf(rowOf('Version 1')), await token('--os-selected'));
});

test('a row that is not current keeps no fill', async () => {
  const link = page.getByRole('link', { name: 'Version 2' });
  assert.equal(await link.getAttribute('aria-current'), null);
  assert.notEqual(await fillOf(link), await token('--os-selected'));
});

test('a hovered current row takes the selected hover fill', async () => {
  const link = page.getByRole('link', { name: 'Version 3' });
  await link.hover();
  assert.equal(await fillOf(link), await token('--os-selected-hover'));
  await page.mouse.move(0, 0);
});

test('data attributes land on the item', async () => {
  const item = page.getByRole('listitem').filter({ hasText: 'Version 2' });
  assert.equal(await item.getAttribute('data-version'), '2');
});

test('a handler on the item hears its actions too', async () => {
  await page.getByRole('button', { name: 'Archive version 2' }).click({ button: 'right' });
  await page.getByRole('link', { name: 'Version 2' }).click({ button: 'right' });
  assert.deepEqual(await page.evaluate(() => window.menus), ['v2', 'v2']);
});
