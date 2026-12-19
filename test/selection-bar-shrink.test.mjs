import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, open } from './support/styled-page.mjs';
import { bundle } from './support/react-page.mjs';

// The bar form is a flex item in the pane's column, next to a sibling that is as tall as the pane.
// It must keep its header height there, not shrink to nothing and let its content hang out.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const fixture = await readFile(
  join(import.meta.dirname, '../src/components/SelectionBar/SelectionBar.html'),
  'utf8',
);
const PLAIN_BAR = fixture.split('\n').find((line) => line.includes('data-variant="bar"'));
const COLUMN = 'display:flex;flex-direction:column;height:400px;overflow-y:auto;margin:0;padding:0';
const SIBLING = '<div id="sibling" style="height:100%;flex:none"></div>';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const mount = {
  async html() {
    return open(
      browser,
      `<style>body{margin:0}</style><div id="pane" style="${COLUMN}">${PLAIN_BAR}${SIBLING}</div>`,
    );
  },
  async react() {
    const page = await open(browser, `<style>body{margin:0}</style><div id="root"></div>`);
    await page.addScriptTag({
      content: await bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { SelectionBar } from ${JSON.stringify(entry)};
createRoot(globalThis.document.getElementById('root')).render(
  h('div', { id: 'pane', style: { display: 'flex', flexDirection: 'column', height: 400, overflowY: 'auto' } },
    h(SelectionBar, { variant: 'bar', count: 3, onClear() {} }),
    h('div', { id: 'sibling', style: { height: '100%', flex: 'none' } })));`),
    });
    return page;
  },
};

for (const kind of ['react', 'html']) {
  describe(`${kind}: the bar form in a column next to a full-height sibling`, () => {
    let got;
    let page;
    before(async () => {
      page = await mount[kind]();
      got = await page.evaluate(() => {
        const bar = globalThis.document.querySelector('.os-selection-bar').getBoundingClientRect();
        const sibling = globalThis.document.getElementById('sibling').getBoundingClientRect();
        return { height: bar.height, bottom: bar.bottom, siblingTop: sibling.top };
      });
    });
    after(() => page?.context().close());

    test('it keeps the title bar height', () => {
      assert.equal(got.height, 48);
    });

    test('the sibling starts where the bar ends', () => {
      assert.equal(got.siblingTop, got.bottom);
    });
  });
}
