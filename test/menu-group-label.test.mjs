import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

// A group heading may be a node, such as a span whose title holds the full text of a shortened
// label. The group keeps the heading's text as its accessible name.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Menu, MenuGroup, MenuItem, MenuRadioGroup, MenuRadioItem } from ${JSON.stringify(entry)};
const label = (text) => h('span', { title: text + ' in full' }, text);
createRoot(document.getElementById('root')).render(
  h(Menu, { open: true, trigger: h('button', null, 'Open') },
    h(MenuRadioGroup, { label: label('Versions'), defaultValue: 'a' },
      h(MenuRadioItem, { value: 'a' }, 'A')),
    h(MenuGroup, { label: label('Actions') }, h(MenuItem, null, 'Rename')),
  ),
);`;

const bundle = async () => {
  const virtual = '\0label-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'label-entry',
        resolveId: (source) => (source.endsWith('label-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'label-entry', formats: ['iife'], name: 'Label', fileName: 'label' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: await bundle() });
  await page.getByRole('menu').waitFor();
});
after(() => browser?.close());

for (const [component, text] of [
  ['MenuRadioGroup', 'Versions'],
  ['MenuGroup', 'Actions'],
]) {
  test(`${component} shows a node label and keeps its text as the group's name`, async () => {
    const group = page.getByRole('group', { name: text, exact: true });
    assert.equal(await group.count(), 1, `no group named ${text}`);
    assert.equal(
      await group.locator(`[title="${text} in full"]`).textContent(),
      text,
      'the label node is not rendered in the group',
    );
  });
}
