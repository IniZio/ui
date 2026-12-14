import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// A Sheet on the start edge is the mirror of the end sheet: full height, the same widths, docked to
// inline-start so a right-to-left page flips it, with its two inner corners rounded.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Sheet } from ${JSON.stringify(entry)};
createRoot(document.getElementById('root')).render(
  h(Sheet, { open: true, onOpenChange: () => {}, title: 'Contents', side: globalThis.SIDE, size: globalThis.SIZE }, 'Files'),
);`;

const bundle = async () => {
  const virtual = '\0start-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'start-entry',
        resolveId: (source) => (source.endsWith('start-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'start-entry', formats: ['iife'], name: 'Start', fileName: 'start' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let script;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  script = await bundle();
});
after(() => browser?.close());

const WIDTH = 820;
const open = async (side, { dir = 'ltr', size = 'md' } = {}) => {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 700 } });
  await page.setContent(
    withStyles(`<html dir="${dir}"><body><div id="root"></div></body></html>`, css),
  );
  await page.addScriptTag({
    content: `globalThis.SIDE = ${JSON.stringify(side)}; globalThis.SIZE = ${JSON.stringify(size)};`,
  });
  await page.addScriptTag({ content: script });
  const dialog = page.getByRole('dialog', { name: 'Contents' });
  await dialog.waitFor();
  await page.waitForTimeout(400);
  const geometry = await dialog.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const style = el.ownerDocument.defaultView.getComputedStyle(el);
    return {
      left: box.left,
      right: box.right,
      top: box.top,
      height: box.height,
      width: box.width,
      startRadius: style.borderStartStartRadius,
      endRadius: style.borderStartEndRadius,
    };
  });
  await page.close();
  return geometry;
};

test('a start sheet docks to the left edge of a left-to-right page, full height', async () => {
  const g = await open('start');
  assert.equal(g.left, 0);
  assert.equal(g.top, 0);
  assert.equal(g.height, 700);
  assert.equal(g.width, 480);
});

test('a start sheet docks to the right edge of a right-to-left page', async () => {
  const g = await open('start', { dir: 'rtl' });
  assert.equal(g.right, WIDTH);
});

test('a start sheet rounds its inner corners and keeps the docked side square', async () => {
  const g = await open('start');
  assert.equal(g.startRadius, '0px');
  assert.notEqual(g.endRadius, '0px');
});

test('a start sheet takes the same widths as an end sheet', async () => {
  for (const size of ['sm', 'md', 'lg']) {
    const start = await open('start', { size });
    const end = await open('end', { size });
    assert.equal(start.width, end.width, size);
  }
});

test('an end sheet still docks to the right edge of a left-to-right page', async () => {
  const g = await open('end');
  assert.equal(g.right, WIDTH);
});
