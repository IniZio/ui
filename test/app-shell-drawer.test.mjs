import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// Below 1024px wide the header toggle opens the sidebar as a drawer over a scrim. The drawer lies over
// the page: the page keeps the width it had with the drawer closed, on a tablet and on a phone alike.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/AppShell/AppShell.html', import.meta.url),
  'utf8',
);
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar } from ${JSON.stringify(entry)};
const sidebar = h(Sidebar, { groups: [
  { links: [
    { label: 'Runs', href: '#runs', icon: 'play', current: true },
    { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
  ] },
] });
createRoot(document.getElementById('root')).render(
  h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`;
const react = await bundle(SOURCE);

const pages = {
  'plain HTML': async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0">' + fixture + '</body></html>', css),
    );
    await page.addScriptTag({ content: script });
  },
  React: async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
    );
    await page.addScriptTag({ content: react });
    await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
  },
};

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const box = (page) =>
  page.locator('main').evaluate((main) => {
    const r = main.getBoundingClientRect();
    return { left: Math.round(r.left), width: Math.round(r.width) };
  });

for (const [kind, load] of Object.entries(pages)) {
  describe(kind, () => {
    for (const width of [800, 400]) {
      test(`at ${width}px the open drawer lies over the page, which keeps its width`, async () => {
        const page = await browser.newPage({ viewport: { width, height: 700 } });
        page.setDefaultTimeout(5000);
        try {
          await load(page);
          const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
          const closed = await box(page);
          assert.ok(closed.width > width / 2, 'the closed page spans most of the window');
          await toggle.click();
          await page.locator('[data-drawer]').waitFor({ state: 'attached' });
          assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
          assert.deepEqual(await box(page), closed);
        } finally {
          await page.close();
        }
      });
    }
  });
}
