import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// With phoneNav="bar" no drawer opens on a phone, so the sidebar toggle in the top bar would do
// nothing there. It is gone from sight and from the accessibility tree below 640px wide. Wider, and
// on a phone with the drawer, it is there as before. React and the plain-HTML form behave the same.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar } from ${JSON.stringify(entry)};
const links = [
  { label: 'Home', href: '#home', icon: 'message-square-plus', current: true },
  { label: 'Inbox', href: '#inbox', icon: 'inbox' },
];
const sidebar = h(Sidebar, { label: 'Tabs', groups: [{ links }] });
createRoot(document.getElementById('root')).render(
  h(AppShell, { sidebar, phoneNav: globalThis.mode },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`;
const react = await bundle(SOURCE);

const html = (
  mode,
) => `<div class="os-app-shell" data-sidebar=""${mode === 'bar' ? ' data-phone-nav="bar"' : ''}>
<div class="os-app-shell-body">
<div class="os-app-shell-side" id="app-side">
<nav class="os-sidebar" aria-label="Tabs"><div class="os-sidebar-groups"><div class="os-sidebar-group" data-bar="">
<ul class="os-sidebar-list"><li><a href="#home" class="os-sidebar-link" aria-current="page"><span class="os-sidebar-text">Home</span></a></li></ul>
</div></div></nav></div>
<main class="os-app-shell-main">
<header class="os-top-bar" data-variant="pane"><div class="os-top-bar-inner"><div class="os-top-bar-start">
<button type="button" class="os-icon-button" data-size="md" aria-label="Toggle sidebar" aria-controls="app-side" data-nav-toggle=""></button>
</div></div></header>
<p>The page.</p></main></div></div>`;

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const PAGE =
  '<html><head><meta name="viewport" content="width=device-width"></head><body style="margin:0">';

const loaders = {
  React: async (page, mode) => {
    await page.setContent(withStyles(PAGE + '<div id="root"></div></body></html>', css));
    await page.evaluate((m) => {
      globalThis.mode = m;
    }, mode);
    await page.addScriptTag({ content: react });
    await page.locator('.os-sidebar').waitFor({ state: 'attached' });
  },
  'plain HTML': async (page, mode) => {
    await page.setContent(withStyles(PAGE + html(mode) + '</body></html>', css));
    await page.addScriptTag({ content: script });
  },
};

async function open(width, load, mode) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    hasTouch: width < 1024,
    isMobile: width < 640,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await load(page, mode);
  return page;
}

const toggle = (page) => page.getByRole('button', { name: 'Toggle sidebar' });
const shown = (page) =>
  page.evaluate(() => {
    const button = globalThis.document.querySelector('[aria-label="Toggle sidebar"]');
    return Boolean(button?.checkVisibility());
  });

for (const [name, load] of Object.entries(loaders)) {
  describe(name, () => {
    test('at 390px in bar mode the toggle is neither seen nor named', async () => {
      const page = await open(390, load, 'bar');
      assert.equal(await shown(page), false);
      assert.equal(await toggle(page).count(), 0);
      await page.context().close();
    });

    test('at 800px in bar mode the toggle is there', async () => {
      const page = await open(800, load, 'bar');
      assert.equal(await shown(page), true);
      assert.equal(await toggle(page).count(), 1);
      await page.context().close();
    });

    test('at 390px with the drawer the toggle is there', async () => {
      const page = await open(390, load, 'drawer');
      assert.equal(await shown(page), true);
      assert.equal(await toggle(page).count(), 1);
      await page.context().close();
    });
  });
}
