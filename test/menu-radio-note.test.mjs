import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// A radio item has its own value for the group, so a muted note such as "Latest" comes in as
// `note`. It sits in the row after the label, in muted text, and is part of the item's name.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Menu, MenuRadioGroup, MenuRadioItem } from ${JSON.stringify(entry)};
createRoot(document.getElementById('root')).render(
  h(Menu, { open: true, trigger: h('button', null, 'Open') },
    h(MenuRadioGroup, { label: 'Versions', defaultValue: 'v1' },
      h(MenuRadioItem, { value: 'v2', note: 'Latest' }, 'Version 2'),
      h(MenuRadioItem, { value: 'v1' }, 'Version 1'),
    ),
  ),
);`;

const bundle = async () => {
  const virtual = '\0note-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'note-entry',
        resolveId: (source) => (source.endsWith('note-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'note-entry', formats: ['iife'], name: 'Note', fileName: 'note' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: await bundle() });
  await page.getByRole('menu').waitFor();
});
after(() => browser?.close());

test('the note is in the row, after the label, in muted text', async () => {
  const row = page.getByRole('menuitemradio', { name: /Version 2/ });
  const note = row.getByText('Latest', { exact: true });
  assert.equal(await note.count(), 1, 'no note in the row');
  const read = await row.evaluate((el) => {
    const win = el.ownerDocument.defaultView;
    const all = [...el.querySelectorAll('*')];
    const label = all.find((c) => c.textContent === 'Version 2');
    const note = all.find((c) => c.textContent === 'Latest');
    const muted = el.ownerDocument.createElement('i');
    muted.style.color = 'var(--os-muted)';
    el.append(muted);
    const mutedColour = win.getComputedStyle(muted).color;
    muted.remove();
    return {
      labelRight: label.getBoundingClientRect().right,
      noteLeft: note.getBoundingClientRect().left,
      noteColour: win.getComputedStyle(note).color,
      labelColour: win.getComputedStyle(label).color,
      mutedColour,
    };
  });
  assert.ok(read.noteLeft >= read.labelRight, 'the note is not after the label');
  assert.equal(read.noteColour, read.mutedColour);
  assert.notEqual(read.noteColour, read.labelColour);
});

test('an item with no note has no note column', async () => {
  const row = page.getByRole('menuitemradio', { name: 'Version 1' });
  assert.equal(await row.getByText('Latest').count(), 0);
});

test('the note does not change the value the group reports', async () => {
  await page.getByRole('menuitemradio', { name: /Version 2/ }).click();
  assert.equal(
    await page.getByRole('menuitemradio', { name: /Version 2/ }).getAttribute('aria-checked'),
    'true',
  );
  assert.equal(
    await page.getByRole('menuitemradio', { name: 'Version 1' }).getAttribute('aria-checked'),
    'false',
  );
});
