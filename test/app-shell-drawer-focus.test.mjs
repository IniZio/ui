import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

/* global document, window -- read inside page.evaluate */

// Opening the drawer below 1024px wide moves focus to the current item, scrolled into view: the first
// element with aria-current other than "false", or the selected row of a tree, which is its tab stop.
// With none, focus goes to the first item. React and os.js alike.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, Tree, TopBar } from ${JSON.stringify(entry)};
const kind = window.KIND;
const runs = (current) => Array.from({ length: 40 }, (_, i) => ({
  label: 'Run ' + i, href: '#r' + i, icon: 'play', current: current === i,
}));
let sidebar;
if (kind === 'link') sidebar = h(Sidebar, { groups: [{ links: runs(33) }] });
if (kind === 'none') sidebar = h(Sidebar, { groups: [{ links: runs(-1) }] });
if (kind === 'true') sidebar = h('nav', { 'aria-label': 'Files' },
  h('a', { href: '#top', 'aria-current': 'false' }, 'Top'),
  ...Array.from({ length: 40 }, (_, i) => h('p', { key: i }, 'Line ' + i)),
  h('a', { href: '#here', 'aria-current': 'true' }, 'Here'));
if (kind === 'tree') sidebar = h('div', null,
  h('a', { href: '#all' }, 'All files'),
  h(Tree, { 'aria-label': 'Files', selected: 'f33',
    nodes: Array.from({ length: 40 }, (_, i) => ({ value: 'f' + i, label: 'File ' + i, glyph: 'file-text' })) }));
createRoot(document.getElementById('root')).render(
  h(AppShell, { sidebar },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`;
const react = await bundle(SOURCE);

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const runLinks = (current) =>
  '<nav class="os-sidebar" aria-label="Sections"><div class="os-sidebar-groups"><div class="os-sidebar-group"><ul class="os-sidebar-list">' +
  range(
    40,
    (i) =>
      '<li><a class="os-sidebar-link" href="#r' +
      i +
      '"' +
      (i === current ? ' aria-current="page"' : '') +
      '><span class="os-sidebar-text">Run ' +
      i +
      '</span></a></li>',
  ) +
  '</ul></div></div></nav>';
const SIDES = {
  link: runLinks(33),
  none: runLinks(-1),
  true:
    '<nav aria-label="Files"><a href="#top" aria-current="false">Top</a>' +
    range(40, (i) => '<p>Line ' + i + '</p>') +
    '<a href="#here" aria-current="true">Here</a></nav>',
  tree:
    '<div><a href="#all">All files</a><ul class="os-tree" role="tree" aria-label="Files">' +
    range(
      40,
      (i) =>
        '<li role="treeitem" class="os-tree-item" aria-level="1" aria-selected="' +
        (i === 33) +
        '" tabindex="' +
        (i === 33 ? 0 : -1) +
        '"><div class="os-tree-row"><span class="os-tree-text">File ' +
        i +
        '</span></div></li>',
    ) +
    '</ul></div>',
};
const shell = (side) =>
  '<div class="os-app-shell" data-sidebar=""><div class="os-app-shell-body"><div class="os-app-shell-side" id="side">' +
  side +
  '</div><main class="os-app-shell-main"><button type="button" aria-label="Toggle sidebar" aria-controls="side" aria-expanded="false">Menu</button><p>The page.</p></main></div></div>';

const loaders = {
  React: async (page, kind) => {
    await page.setContent(
      withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
    );
    await page.evaluate((k) => {
      window.KIND = k;
    }, kind);
    await page.addScriptTag({ content: react });
  },
  'plain HTML': async (page, kind) => {
    await page.setContent(
      withStyles('<html><body style="margin:0">' + shell(SIDES[kind]) + '</body></html>', css),
    );
    await page.addScriptTag({ content: script });
  },
};

const expected = { link: 'Run 33', tree: 'File 33', true: 'Here', none: 'Run 0' };

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

for (const [kind, load] of Object.entries(loaders)) {
  describe(kind, () => {
    for (const [side, name] of Object.entries(expected)) {
      test(`at 800px opening the drawer focuses ${name} (${side}) and shows it`, async () => {
        const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
        page.setDefaultTimeout(5000);
        try {
          await load(page, side);
          const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
          await toggle.focus();
          await page.keyboard.press('Enter');
          await page.locator('[data-drawer]').waitFor({ state: 'attached' });
          await page.waitForFunction(
            () =>
              document.activeElement !== document.querySelector('[aria-label="Toggle sidebar"]'),
          );
          const focus = await page.evaluate(() => {
            const el = document.activeElement;
            const r = el.getBoundingClientRect();
            return {
              text: el.textContent.trim(),
              top: r.top,
              bottom: r.bottom,
              height: window.innerHeight,
            };
          });
          assert.equal(focus.text, name);
          assert.ok(focus.top >= 0 && focus.bottom <= focus.height, 'the focused item is in view');
        } finally {
          await page.close();
        }
      });
    }
  });
}
