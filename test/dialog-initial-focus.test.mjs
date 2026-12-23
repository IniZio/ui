import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));

const bundle = async () => {
  const virtual = '\0focus-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'focus-entry',
        resolveId: (source) => (source.endsWith('focus-entry') ? virtual : null),
        load: (source) =>
          source === virtual
            ? `import { createElement as h, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Dialog } from ${JSON.stringify(entry)};
function App({ aim }) {
  const [open, setOpen] = useState(false);
  const field = useRef(null);
  return h('div', null,
    h(Button, { id: 'opener', onClick: () => setOpen(true) }, 'Open'),
    h(Dialog, {
      open, onOpenChange: setOpen, title: 'Rename', text: 'Give it a new name.',
      initialFocus: aim ? field : undefined,
      actions: h(Button, { id: 'confirm', variant: 'primary' }, 'Save'),
    }, h('input', { id: 'name', ref: field, 'aria-label': 'Name' })),
  );
}
const aim = globalThis.aim;
createRoot(document.getElementById('root')).render(h(App, { aim }));`
            : null,
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'focus-entry', formats: ['iife'], name: 'Focus', fileName: 'focus' },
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

const open = async (aim, how) => {
  const page = await browser.newPage();
  await page.setContent(
    withStyles(`<html data-scheme="light"><body><div id="root"></div></body></html>`, css),
  );
  await page.evaluate((value) => (globalThis.aim = value), aim);
  await page.addScriptTag({ content: script });
  if (how === 'keyboard') {
    await page.locator('#opener').focus();
    await page.keyboard.press('Enter');
  } else {
    await page.locator('#opener').click();
  }
  await page.locator('[role="dialog"]:focus-within').waitFor();
  const focused = await page.evaluate(
    () =>
      globalThis.document.activeElement?.getAttribute('role') ||
      globalThis.document.activeElement?.id,
  );
  await page.close();
  return focused;
};

for (const how of ['pointer', 'keyboard']) {
  test(`a dialog opened by ${how} focuses the element initialFocus names`, async () => {
    assert.equal(await open(true, how), 'name');
  });
}

test('a dialog without initialFocus keeps its own start: the popup from a pointer', async () => {
  assert.equal(await open(false, 'pointer'), 'dialog');
});
