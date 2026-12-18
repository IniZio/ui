import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A product that holds navOpen and remembers the person's fold across reloads. It stores the fold on
// a 'press' at 1024px and wider and answers a 'width' call at 1024px and wider with the stored fold,
// as the onNavOpenChange doc says. The window crossing 1024px must neither overwrite the stored fold
// nor beat it, and a narrowed window must never show the drawer open.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/AppShell/AppShell.html', import.meta.url),
  'utf8',
);

const SIDEBAR = `h(Sidebar, { groups: [
  { links: [
    { label: 'Runs', href: '#runs', icon: 'play', current: true },
    { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
  ] },
] })`;

const CONTROLLED = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar, useAppShell } from ${JSON.stringify(entry)};
const WIDE = '(width >= 1024px)';
window.calls = [];
const stored = () => sessionStorage.getItem('fold');
function Opener() {
  const { setNavOpen } = useAppShell();
  return h('button', { type: 'button', onClick: () => setNavOpen(true) }, 'Open from the page');
}
function App() {
  const [navOpen, setNavOpen] = useState(() =>
    matchMedia(WIDE).matches ? stored() !== 'folded' : false,
  );
  const change = (open, details) => {
    const reason = details?.reason;
    window.calls.push([open, reason]);
    const wide = matchMedia(WIDE).matches;
    if (reason === 'press' && wide) sessionStorage.setItem('fold', open ? 'unfolded' : 'folded');
    if (reason === 'width' && wide && stored()) return setNavOpen(stored() === 'unfolded');
    setNavOpen(open);
  };
  return h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar: ${SIDEBAR}, navOpen, onNavOpenChange: change },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h(Opener),
    h('p', null, 'The page.'),
  );
}
createRoot(document.getElementById('root')).render(h(App));`;

const UNCONTROLLED = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar } from ${JSON.stringify(entry)};
window.calls = [];
createRoot(document.getElementById('root')).render(
  h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar: ${SIDEBAR},
    onNavOpenChange: (open, details) => window.calls.push([open, details?.reason]) },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`;

const [controlled, uncontrolled] = await Promise.all([bundle(CONTROLLED), bundle(UNCONTROLLED)]);

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const ORIGIN = 'http://shell.test/';

async function open(width, content) {
  const page = await browser.newPage({ viewport: { width, height: 700 } });
  page.setDefaultTimeout(5000);
  const html = withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css);
  await page.route(ORIGIN, (route) => route.fulfill({ contentType: 'text/html', body: html }));
  await page.goto(ORIGIN);
  await page.addScriptTag({ content });
  await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
  return page;
}

const calls = (page) => page.evaluate(() => globalThis.calls);
const stored = (page) => page.evaluate(() => globalThis.sessionStorage.getItem('fold'));
const folded = (page) =>
  page.locator('nav.os-sidebar').evaluate((nav) => nav.hasAttribute('data-rail'));
const drawerOpen = (page) =>
  page.locator('.os-app-shell').evaluate((shell) => shell.hasAttribute('data-drawer'));
const toggle = (page) => page.getByRole('button', { name: 'Toggle sidebar' });

/** Records every commit that marks the drawer open, so a single frame of it is caught. */
const watchDrawer = (page) =>
  page.locator('.os-app-shell').evaluate((shell) => {
    globalThis.drawerSeen = shell.hasAttribute('data-drawer');
    new globalThis.MutationObserver(() => {
      if (shell.hasAttribute('data-drawer')) globalThis.drawerSeen = true;
    }).observe(shell, { attributes: true, attributeFilter: ['data-drawer'] });
  });
const drawerSeen = (page) => page.evaluate(() => globalThis.drawerSeen);

/** Resizes the window and waits two frames, so the shell has rendered and answered. */
async function resize(page, width) {
  await page.setViewportSize({ width, height: 700 });
  await page.evaluate(
    () =>
      new Promise((done) =>
        globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(done)),
      ),
  );
}

describe('React, navOpen held by a product that remembers the fold', () => {
  test('unfolded at 1280, narrowed to 900 and widened: unfolded, nothing stored, every call "width"', async () => {
    const page = await open(1280, controlled);
    try {
      assert.equal(await folded(page), false);
      await watchDrawer(page);
      await resize(page, 900);
      assert.equal(await drawerOpen(page), false);
      await resize(page, 1280);
      assert.equal(await folded(page), false);
      assert.equal(await stored(page), null);
      const all = await calls(page);
      assert.ok(all.length > 0, 'the shell asked on the way');
      assert.deepEqual(
        all.map(([, reason]) => reason),
        all.map(() => 'width'),
      );
      assert.equal(await drawerSeen(page), false, 'the drawer never rendered open');
    } finally {
      await page.close();
    }
  });

  test('folded by the toggle at 1280, narrowed to 900 and widened: still folded, still stored', async () => {
    const page = await open(1280, controlled);
    try {
      await toggle(page).click();
      await page.locator('nav.os-sidebar[data-rail]').waitFor();
      assert.equal(await stored(page), 'folded');
      await watchDrawer(page);
      await resize(page, 900);
      assert.equal(await drawerOpen(page), false);
      await resize(page, 1280);
      assert.equal(await folded(page), true);
      assert.equal(await stored(page), 'folded');
      assert.equal(await toggle(page).getAttribute('aria-pressed'), 'false');
      assert.equal(await drawerSeen(page), false, 'the drawer never rendered open');
    } finally {
      await page.close();
    }
  });

  test('the drawer opened at 900 does not become the fold at 1280, and is closed when narrowed again', async () => {
    const page = await open(1280, controlled);
    try {
      await toggle(page).click();
      await page.locator('nav.os-sidebar[data-rail]').waitFor();
      await resize(page, 900);
      await page.evaluate(() => (globalThis.calls = []));
      await toggle(page).click();
      await page.locator('[data-drawer]').waitFor({ state: 'attached' });
      assert.deepEqual(await calls(page), [[true, 'press']]);
      await resize(page, 1280);
      assert.equal(await folded(page), true);
      assert.equal(await stored(page), 'folded');
      await watchDrawer(page);
      await resize(page, 900);
      assert.equal(await drawerOpen(page), false);
      assert.equal(await drawerSeen(page), false, 'the drawer never rendered open');
    } finally {
      await page.close();
    }
  });

  test('at 900 the toggle, useAppShell, Escape, the scrim and a drawer link each report "press"', async () => {
    const page = await open(900, controlled);
    try {
      const shown = () => page.locator('[data-drawer]').waitFor({ state: 'attached' });
      const gone = () => page.locator('[data-drawer]').waitFor({ state: 'detached' });
      await toggle(page).click();
      await shown();
      await page.keyboard.press('Escape');
      await gone();
      await page.getByRole('button', { name: 'Open from the page' }).click();
      await shown();
      await page.mouse.click(700, 400);
      await gone();
      await toggle(page).click();
      await shown();
      await page.getByRole('link', { name: 'Dashboard' }).click();
      await gone();
      assert.deepEqual(await calls(page), [
        [true, 'press'],
        [false, 'press'],
        [true, 'press'],
        [false, 'press'],
        [true, 'press'],
        [false, 'press'],
      ]);
      assert.equal(await stored(page), null, 'a press under 1024px is not the fold');
    } finally {
      await page.close();
    }
  });
});

describe('React, the shell holding the state', () => {
  test('folded at 1280, narrowed to 900 and widened: the width default again, as before', async () => {
    const page = await open(1280, uncontrolled);
    try {
      await toggle(page).click();
      await page.locator('nav.os-sidebar[data-rail]').waitFor();
      await watchDrawer(page);
      await resize(page, 900);
      assert.equal(await drawerOpen(page), false);
      await resize(page, 1280);
      assert.equal(await folded(page), false);
      assert.deepEqual(await calls(page), [
        [false, 'press'],
        [true, 'width'],
      ]);
      assert.equal(await drawerSeen(page), false, 'the drawer never rendered open');
    } finally {
      await page.close();
    }
  });

  test('unfolded at 1280, narrowed to 900 and widened: closed then unfolded, as before', async () => {
    const page = await open(1280, uncontrolled);
    try {
      await watchDrawer(page);
      await resize(page, 900);
      assert.equal(await drawerOpen(page), false);
      await resize(page, 1280);
      assert.equal(await folded(page), false);
      assert.deepEqual(await calls(page), [
        [false, 'width'],
        [true, 'width'],
      ]);
      assert.equal(await drawerSeen(page), false, 'the drawer never rendered open');
    } finally {
      await page.close();
    }
  });
});

// os.js holds no fold of its own: the product marks the rail with data-rail, and the width only
// decides whether the toggle opens a drawer. So crossing 1024px leaves the product's fold alone.
const railed = fixture.replace(
  '<nav class="os-sidebar" aria-label="Sections">',
  '<nav class="os-sidebar" aria-label="Sections" data-rail="">',
);
assert.notEqual(railed, fixture);

describe('plain HTML', () => {
  test('a rail the product marked stays folded across 900 and back, and the drawer stays closed', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 700 } });
    page.setDefaultTimeout(5000);
    try {
      await page.setContent(
        withStyles('<html><body style="margin:0">' + railed + '</body></html>', css),
      );
      await page.addScriptTag({ content: script });
      await watchDrawer(page);
      await resize(page, 900);
      assert.equal(await drawerOpen(page), false);
      await resize(page, 1280);
      assert.equal(await folded(page), true);
      assert.equal(await drawerSeen(page), false);
    } finally {
      await page.close();
    }
  });
});
