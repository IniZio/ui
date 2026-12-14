import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// SelectionBar takes a filter row's place while rows are selected: a clear button, the count, then the
// bulk actions at the far end. It is a toolbar that arrow keys move through, and it announces the count
// politely when the selection changes.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, SelectionBar } from ${JSON.stringify(entry)};
function Demo() {
  const [count, setCount] = useState(3);
  window.setCount = setCount;
  return h(SelectionBar, { count, onClear: () => setCount(0) },
    h(Button, { variant: 'quiet', size: 'sm' }, 'Copy links'),
    h(Button, { variant: 'quiet', size: 'sm', disabled: true }, 'Publish'),
    h(Button, { variant: 'danger', size: 'sm' }, 'Move to Trash'),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Demo));`;

const bundle = async () => {
  const virtual = '\0selection-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'selection-entry',
        resolveId: (source) => (source.endsWith('selection-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'selection-entry', formats: ['iife'], name: 'Entry', fileName: 'selection' },
    },
  });
  return [out].flat()[0].output[0].code;
};

const PAGE = '<html><body><div id="root"></div></body></html>';
let browser;
let page;
let code;
before(async () => {
  code = await bundle();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
beforeEach(async () => {
  page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await page.setContent(withStyles(PAGE, css));
  await page.addScriptTag({ content: code });
  await page.getByRole('toolbar', { name: 'Selection' }).waitFor();
});
after(() => browser?.close());

const bar = () => page.getByRole('toolbar', { name: 'Selection' });

test('the count is in a polite live region and follows the selection', async () => {
  const status = bar().getByRole('status');
  assert.equal((await status.textContent()).trim(), '3 selected');
  assert.notEqual(await status.getAttribute('aria-live'), 'assertive');
  await page.evaluate(() => globalThis.setCount(5));
  assert.equal((await status.textContent()).trim(), '5 selected');
});

test('the clear button is named and clears the selection', async () => {
  await bar().getByRole('button', { name: 'Clear selection' }).click();
  assert.equal((await bar().getByRole('status').textContent()).trim(), '0 selected');
});

test('clear, count and actions sit in reading order, the actions at the far end', async () => {
  const boxes = await Promise.all([
    bar().getByRole('button', { name: 'Clear selection' }).boundingBox(),
    bar().getByRole('status').boundingBox(),
    bar().getByRole('button', { name: 'Copy links' }).boundingBox(),
    bar().getByRole('button', { name: 'Move to Trash' }).boundingBox(),
    bar().boundingBox(),
  ]);
  const [clear, count, first, last, row] = boxes;
  assert.ok(clear.x < count.x && count.x < first.x && first.x < last.x);
  assert.ok(row.x + row.width - (last.x + last.width) <= 24, 'the actions are not at the far end');
  assert.ok(first.x - (count.x + count.width) > 100, 'the actions sit beside the count');
});

test('arrow keys move between the clear button and the enabled actions', async () => {
  const name = () =>
    page.evaluate(
      () =>
        globalThis.document.activeElement?.textContent ||
        globalThis.document.activeElement?.getAttribute('aria-label'),
    );
  await bar().getByRole('button', { name: 'Clear selection' }).focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await name(), 'Copy links');
  await page.keyboard.press('ArrowRight');
  assert.equal(await name(), 'Move to Trash');
  await page.keyboard.press('ArrowRight');
  assert.equal(await name(), 'Move to Trash');
  await page.keyboard.press('Home');
  assert.equal(await name(), 'Clear selection');
  await page.keyboard.press('End');
  assert.equal(await name(), 'Move to Trash');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await name(), 'Copy links');
});

test('plain HTML: arrow keys move through the bar the same way', async () => {
  const fixture = await readFile(
    join(import.meta.dirname, '../src/components/SelectionBar/SelectionBar.html'),
    'utf8',
  );
  const script = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  const plain = await browser.newPage({ viewport: { width: 1280, height: 768 } });
  await plain.setContent(withStyles(`<html><body>${fixture}</body></html>`, css));
  await plain.addScriptTag({ content: script });
  const named = () =>
    plain.evaluate(
      () =>
        globalThis.document.activeElement?.textContent ||
        globalThis.document.activeElement?.getAttribute('aria-label'),
    );
  await plain.getByRole('button', { name: 'Clear selection' }).focus();
  await plain.keyboard.press('ArrowRight');
  assert.equal(await named(), 'Copy links');
  await plain.keyboard.press('End');
  assert.equal(await named(), 'Move to Trash');
  await plain.keyboard.press('Home');
  assert.equal(await named(), 'Clear selection');
  await plain.close();
});

// The danger action is a quiet button in the danger tone, like its neighbours: no fill, no ring, no shadow.
const quietDanger = (button) =>
  button.evaluate((el) => {
    const s = globalThis.getComputedStyle(el);
    const probe = globalThis.document.createElement('span');
    probe.style.color = 'var(--os-bad)';
    globalThis.document.body.append(probe);
    const bad = globalThis.getComputedStyle(probe).color;
    probe.remove();
    return {
      color: s.color,
      bad,
      backgroundColor: s.backgroundColor,
      backgroundImage: s.backgroundImage,
      boxShadow: s.boxShadow,
    };
  });

const assertQuietDanger = (look) => {
  assert.equal(look.color, look.bad, 'the label is not in the danger tone');
  assert.equal(look.backgroundColor, 'rgba(0, 0, 0, 0)', 'the danger action has a fill');
  assert.equal(look.backgroundImage, 'none', 'the danger action has a light');
  assert.equal(look.boxShadow, 'none', 'the danger action is raised');
};

test('the danger action is a quiet button with danger text, never raised', async () => {
  assertQuietDanger(await quietDanger(bar().getByRole('button', { name: 'Move to Trash' })));
});

test('plain HTML: the danger action is a quiet button with danger text, never raised', async () => {
  const fixture = await readFile(
    join(import.meta.dirname, '../src/components/SelectionBar/SelectionBar.html'),
    'utf8',
  );
  const plain = await browser.newPage({ viewport: { width: 1280, height: 768 } });
  await plain.setContent(withStyles(`<html><body>${fixture}</body></html>`, css));
  assertQuietDanger(await quietDanger(plain.getByRole('button', { name: 'Move to Trash' })));
  await plain.close();
});
