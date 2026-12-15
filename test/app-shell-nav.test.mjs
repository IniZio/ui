import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A product opens the AppShell navigation from its own control: at 1024px and wider it unfolds the
// sidebar from the rail, narrower it opens the drawer. In React the shell's navOpen state is
// controllable; in plain HTML os.js opens the nav for any element with data-nav-open.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/AppShell/AppShell.html', import.meta.url),
  'utf8',
);

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar, useAppShell } from ${JSON.stringify(entry)};
window.calls = [];
function Opener() {
  const { navOpen, setNavOpen } = useAppShell();
  return h('button', { type: 'button', 'data-open': String(navOpen), onClick: () => setNavOpen(true) }, 'Open from the page');
}
function App() {
  const [navOpen, setNavOpen] = useState(false);
  const change = (open) => {
    window.calls.push(open);
    setNavOpen(open);
  };
  const sidebar = h(Sidebar, { id: 'nav', groups: [
    { links: [
      { label: 'Projects', icon: 'folder', onClick: () => change(true), 'aria-expanded': navOpen, 'aria-controls': 'nav' },
      { label: 'Runs', href: '#runs', icon: 'play', current: true },
      { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
    ] },
  ] });
  return h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar, navOpen, onNavOpenChange: change },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h(Opener),
    h('p', null, 'The page.'),
  );
}
createRoot(document.getElementById('root')).render(h(App));`;
const react = await bundle(SOURCE);

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

async function open(width, load) {
  const page = await browser.newPage({ viewport: { width, height: 700 } });
  page.setDefaultTimeout(5000);
  await load(page);
  return page;
}

const loadReact = async (page) => {
  await page.setContent(
    withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
  );
  await page.addScriptTag({ content: react });
  await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
};

const calls = (page) => page.evaluate(() => globalThis.calls);
const drawerOpen = (page) =>
  page.locator('.os-app-shell').evaluate((shell) => shell.hasAttribute('data-drawer'));
const navWidth = (page) =>
  page.locator('nav.os-sidebar').evaluate((nav) => Math.round(nav.getBoundingClientRect().width));

describe('React', () => {
  test('at 800px a Sidebar button item opens the drawer and reports it', async () => {
    const page = await open(800, loadReact);
    try {
      const projects = page.getByRole('button', { name: 'Projects' });
      assert.equal(await projects.evaluate((el) => el.tagName), 'BUTTON');
      assert.equal(await projects.getAttribute('type'), 'button');
      assert.equal(await projects.getAttribute('aria-expanded'), 'false');
      await projects.click();
      await page.locator('[data-drawer]').waitFor({ state: 'attached' });
      assert.deepEqual(await calls(page), [true]);
      assert.equal(await projects.getAttribute('aria-expanded'), 'true');
      assert.equal(
        await page.getByRole('button', { name: 'Toggle sidebar' }).getAttribute('aria-expanded'),
        'true',
      );
    } finally {
      await page.close();
    }
  });

  test('at 800px Escape closes the drawer and reports it', async () => {
    const page = await open(800, loadReact);
    try {
      await page.getByRole('button', { name: 'Projects' }).click();
      await page.locator('[data-drawer]').waitFor({ state: 'attached' });
      await page.keyboard.press('Escape');
      await page.locator('[data-drawer]').waitFor({ state: 'detached' });
      assert.deepEqual(await calls(page), [true, false]);
    } finally {
      await page.close();
    }
  });

  test('at 800px a tap on the scrim closes the drawer and reports it', async () => {
    const page = await open(800, loadReact);
    try {
      await page.getByRole('button', { name: 'Projects' }).click();
      await page.locator('[data-drawer]').waitFor({ state: 'attached' });
      await page.mouse.click(700, 400);
      await page.locator('[data-drawer]').waitFor({ state: 'detached' });
      assert.deepEqual(await calls(page), [true, false]);
    } finally {
      await page.close();
    }
  });

  test('at 1280px navOpen false folds the sidebar to the rail, and the button item unfolds it', async () => {
    const page = await open(1280, loadReact);
    try {
      assert.equal(await navWidth(page), 56);
      const projects = page.getByRole('button', { name: 'Projects' });
      await projects.click();
      await page.locator('nav.os-sidebar:not([data-rail])').waitFor();
      assert.equal(await navWidth(page), 220);
      assert.equal(await drawerOpen(page), false);
      assert.deepEqual(await calls(page), [true]);
      assert.equal(await projects.getAttribute('aria-expanded'), 'true');
    } finally {
      await page.close();
    }
  });

  test('at 1280px the toggle folds the unfolded sidebar through the same state', async () => {
    const page = await open(1280, loadReact);
    try {
      await page.getByRole('button', { name: 'Projects' }).click();
      await page.locator('nav.os-sidebar:not([data-rail])').waitFor();
      const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
      await toggle.click();
      await page.locator('nav.os-sidebar[data-rail]').waitFor();
      assert.deepEqual(await calls(page), [true, false]);
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    } finally {
      await page.close();
    }
  });

  test('narrowing past 1024px asks for the closed drawer rather than opening it', async () => {
    const page = await open(1280, loadReact);
    try {
      await page.getByRole('button', { name: 'Projects' }).click();
      await page.locator('nav.os-sidebar:not([data-rail])').waitFor();
      await page.setViewportSize({ width: 800, height: 700 });
      await page.waitForFunction(() => globalThis.calls.length === 2);
      assert.deepEqual(await calls(page), [true, false]);
      assert.equal(await drawerOpen(page), false);
    } finally {
      await page.close();
    }
  });

  test('useAppShell opens the nav from a control in the page', async () => {
    const page = await open(800, loadReact);
    try {
      const opener = page.getByRole('button', { name: 'Open from the page' });
      assert.equal(await opener.getAttribute('data-open'), 'false');
      await opener.click();
      await page.locator('[data-drawer]').waitFor({ state: 'attached' });
      assert.deepEqual(await calls(page), [true]);
    } finally {
      await page.close();
    }
  });
});

// The fixture with a "Projects" button at the top of the sidebar that opens the nav, and the sidebar
// fixed to the rail, as a product that folded it would ship it.
const PROJECTS =
  '<li><button type="button" class="os-sidebar-link" data-nav-open="" aria-expanded="false" aria-controls="os-app-shell-nav"><svg class="os-icon" aria-hidden="true" data-glyph="folder"><use href="/dist/icons.svg#folder"></use></svg><span class="os-sidebar-text">Projects</span></button></li>';
const html = fixture
  .replace(
    '<nav class="os-sidebar" aria-label="Sections">',
    '<nav class="os-sidebar" aria-label="Sections" id="os-app-shell-nav" data-rail="">',
  )
  .replace('<ul class="os-sidebar-list"><li>', '<ul class="os-sidebar-list">' + PROJECTS + '<li>');
assert.notEqual(html, fixture);

const loadHtml = async (page) => {
  await page.setContent(withStyles('<html><body style="margin:0">' + html + '</body></html>', css));
  await page.addScriptTag({ content: script });
};

describe('plain HTML', () => {
  test('at 800px an element with data-nav-open opens the drawer', async () => {
    const page = await open(800, loadHtml);
    try {
      const projects = page.getByRole('button', { name: 'Projects' });
      await projects.click();
      await page.locator('[data-drawer]').waitFor({ state: 'attached' });
      assert.equal(await projects.getAttribute('aria-expanded'), 'true');
      assert.equal(
        await page.getByRole('button', { name: 'Toggle sidebar' }).getAttribute('aria-expanded'),
        'true',
      );
      await page.keyboard.press('Escape');
      await page.locator('[data-drawer]').waitFor({ state: 'detached' });
      assert.equal(await projects.getAttribute('aria-expanded'), 'false');
    } finally {
      await page.close();
    }
  });

  test('at 1280px an element with data-nav-open unfolds the rail', async () => {
    const page = await open(1280, loadHtml);
    try {
      assert.equal(await navWidth(page), 56);
      const projects = page.getByRole('button', { name: 'Projects' });
      await projects.click();
      await page.locator('nav.os-sidebar:not([data-rail])').waitFor();
      assert.equal(await navWidth(page), 220);
      assert.equal(await drawerOpen(page), false);
      assert.equal(await projects.getAttribute('aria-expanded'), 'true');
    } finally {
      await page.close();
    }
  });
});
