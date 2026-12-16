import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// phoneNav="bar": below 640px wide the first group of the Sidebar is a bottom tab bar, not a drawer.
// Up to 5 links, glyph only with the label as the name, the current one marked as in the rail, an
// unread count as a numbered badge, 44px targets over the safe-area inset. Wider, nothing changes.
// The plain-HTML form (os.css and os.js) is measured against the same numbers.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar } from ${JSON.stringify(entry)};
const links = [
  { label: 'Home', href: '#home', icon: 'message-square-plus', current: true },
  { label: 'Tasks', href: '#tasks', icon: 'list', count: 12 },
  { label: 'Inbox', href: '#inbox', icon: 'inbox', count: 3, unread: true },
  { label: 'Saved', href: '#saved', icon: 'history' },
  { label: 'Machines', href: '#machines', icon: 'layers' },
  { label: 'Sixth', href: '#sixth', icon: 'settings' },
];
const mode = globalThis.mode;
const sidebar = h(Sidebar, {
  label: 'Tabs',
  head: h('p', { id: 'head' }, 'Head'),
  foot: h('p', { id: 'foot' }, 'Foot'),
  groups: [
    { links },
    { label: 'Account', links: [{ label: 'Profile', href: '#profile', icon: 'settings' }] },
  ],
});
createRoot(document.getElementById('root')).render(
  h(AppShell, { sidebar, phoneNav: mode === 'drawer' ? 'drawer' : 'bar' },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`;
const react = await bundle(SOURCE);

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

async function open(width, load) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    hasTouch: true,
    isMobile: width < 640,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await load(page);
  return page;
}

const loadReact = (mode) => async (page) => {
  await page.setContent(
    withStyles(
      '<html><head><meta name="viewport" content="width=device-width"></head><body style="margin:0"><div id="root"></div></body></html>',
      css,
    ),
  );
  await page.evaluate((m) => {
    globalThis.mode = m;
  }, mode);
  await page.addScriptTag({ content: react });
  await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
};

const BAR_HTML = `<div class="os-app-shell specimen-app" data-sidebar="" data-phone-nav="bar">
<div class="os-app-shell-body">
<div class="os-app-shell-side" id="os-app-shell-side-bar">
<nav class="os-sidebar" aria-label="Tabs">
<div class="os-sidebar-groups">
<div class="os-sidebar-group" data-bar="">
<ul class="os-sidebar-list"><li><a href="#home" class="os-sidebar-link" aria-current="page" aria-describedby="os-app-shell-bar-tip-0"><svg class="os-icon" aria-hidden="true" data-glyph="message-square-plus"><use href="/dist/icons.svg#message-square-plus"></use></svg><span class="os-sidebar-text">Home</span></a><div id="os-app-shell-bar-tip-0" class="os-tooltip-popup" popover="manual" role="tooltip">Home</div></li><li><a href="#tasks" class="os-sidebar-link" aria-describedby="os-app-shell-bar-tip-1"><svg class="os-icon" aria-hidden="true" data-glyph="list"><use href="/dist/icons.svg#list"></use></svg><span class="os-sidebar-text">Tasks</span><span class="os-sidebar-count">12</span></a><div id="os-app-shell-bar-tip-1" class="os-tooltip-popup" popover="manual" role="tooltip">Tasks</div></li><li><a href="#inbox" class="os-sidebar-link" aria-describedby="os-app-shell-bar-tip-2"><svg class="os-icon" aria-hidden="true" data-glyph="inbox"><use href="/dist/icons.svg#inbox"></use></svg><span class="os-sidebar-text">Inbox</span><span class="os-sidebar-count" data-unread="">3</span></a><div id="os-app-shell-bar-tip-2" class="os-tooltip-popup" popover="manual" role="tooltip">Inbox</div></li><li><a href="#saved" class="os-sidebar-link" aria-describedby="os-app-shell-bar-tip-3"><svg class="os-icon" aria-hidden="true" data-glyph="history"><use href="/dist/icons.svg#history"></use></svg><span class="os-sidebar-text">Saved</span></a><div id="os-app-shell-bar-tip-3" class="os-tooltip-popup" popover="manual" role="tooltip">Saved</div></li><li><a href="#machines" class="os-sidebar-link" aria-describedby="os-app-shell-bar-tip-4"><svg class="os-icon" aria-hidden="true" data-glyph="layers"><use href="/dist/icons.svg#layers"></use></svg><span class="os-sidebar-text">Machines</span></a><div id="os-app-shell-bar-tip-4" class="os-tooltip-popup" popover="manual" role="tooltip">Machines</div></li></ul></div>
<div class="os-sidebar-group"><p class="os-sidebar-label" aria-hidden="true">Account</p>
<ul class="os-sidebar-list" aria-label="Account"><li><a href="#profile" class="os-sidebar-link" aria-describedby="os-app-shell-bar-tip-5"><svg class="os-icon" aria-hidden="true" data-glyph="settings"><use href="/dist/icons.svg#settings"></use></svg><span class="os-sidebar-text">Profile</span></a><div id="os-app-shell-bar-tip-5" class="os-tooltip-popup" popover="manual" role="tooltip">Profile</div></li></ul></div></div></nav></div>
<main class="os-app-shell-main">
<div class="specimen-text-block"><p>Tasks that need you.</p><p>Line 2 of a short page.</p></div></main></div></div>
`;

const loadHtml = async (page) => {
  await page.setContent(
    withStyles(
      '<html><head><meta name="viewport" content="width=device-width"></head><body style="margin:0">' +
        BAR_HTML +
        '</body></html>',
      css,
    ),
  );
  await page.addScriptTag({ content: script });
};

const measure = (page) =>
  page.evaluate(() => {
    const doc = globalThis.document;
    const shell = [...doc.querySelectorAll('.os-app-shell')].at(-1);
    const side = shell.querySelector('.os-app-shell-side');
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
    };
    const visible = (el) => el.checkVisibility() && el.getBoundingClientRect().width > 1;
    const probe = doc.createElement('i');
    doc.body.append(probe);
    const token = (name, property) => {
      probe.style[property] = 'var(--os-' + name + ')';
      return globalThis.getComputedStyle(probe)[property];
    };
    const links = [...side.querySelectorAll('.os-sidebar-link')];
    const shown = links.filter(visible);
    const current = side.querySelector('[aria-current="page"]');
    const badge = side.querySelector('.os-sidebar-count[data-unread]');
    const sc = globalThis.getComputedStyle(side);
    const out = {
      side: box(side),
      position: sc.position,
      visibility: sc.visibility,
      shown: shown.map((el) => el.querySelector('.os-sidebar-text').textContent),
      sizes: shown.map((el) => [
        el.getBoundingClientRect().width,
        el.getBoundingClientRect().height,
      ]),
      textVisible: shown.some(
        (el) => el.querySelector('.os-sidebar-text').getBoundingClientRect().width > 1,
      ),
      current: {
        background: globalThis.getComputedStyle(current).backgroundColor,
        shadow: globalThis.getComputedStyle(current).boxShadow,
        tile: token('nav-current', 'backgroundColor'),
        lift: token('shadow-nav-current', 'boxShadow'),
      },
      badge: {
        height: badge.getBoundingClientRect().height,
        background: globalThis.getComputedStyle(badge).backgroundColor,
        fill: token('accent-fill', 'backgroundColor'),
        size: globalThis.getComputedStyle(badge).fontSize,
        linkTop: badge.closest('.os-sidebar-link').getBoundingClientRect().top,
        top: badge.getBoundingClientRect().top,
      },
      label: shown.map((el) => el.getAttribute('aria-label') ?? el.textContent),
      account: doc.querySelector('.os-sidebar-label')
        ? visible(doc.querySelector('.os-sidebar-label'))
        : false,
      head: doc.getElementById('head') ? visible(doc.getElementById('head')) : false,
      foot: doc.getElementById('foot') ? visible(doc.getElementById('foot')) : false,
      mainPad: parseFloat(
        globalThis.getComputedStyle(shell.querySelector('.os-app-shell-main')).paddingBottom,
      ),
      inner: globalThis.innerHeight,
    };
    probe.remove();
    return out;
  });

function suite(name, load, extra) {
  describe(name, () => {
    test('at 390px the first group is a 56px bar on the bottom edge', async () => {
      const page = await open(390, load);
      const m = await measure(page);
      assert.equal(m.position, 'fixed');
      assert.equal(m.visibility, 'visible');
      assert.equal(m.side.x, 0);
      assert.equal(m.side.w, 390);
      assert.equal(m.side.h, 56);
      assert.equal(m.side.bottom, m.inner);
    });

    test('it shows up to 5 links as 44px glyph targets and nothing else', async () => {
      const page = await open(390, load);
      const m = await measure(page);
      assert.deepEqual(m.shown.slice(0, 5), ['Home', 'Tasks', 'Inbox', 'Saved', 'Machines']);
      assert.ok(m.shown.length <= 5, m.shown.join());
      for (const [w, h] of m.sizes) assert.deepEqual([w, h], [44, 44]);
      assert.equal(m.textVisible, false);
      assert.equal(m.account, false);
      assert.equal(m.head, false);
      assert.equal(m.foot, false);
    });

    test('the label is the name, with the unread count after it', async () => {
      const page = await open(390, load);
      const bar = page.getByRole('navigation', { name: 'Tabs' });
      assert.equal(await bar.getByRole('link', { name: 'Home' }).count(), 1);
      assert.equal(await bar.getByRole('link', { name: /^Inbox\s*3$/ }).count(), 1);
    });

    test('the current link is the raised tile, and the unread count a numbered badge', async () => {
      const page = await open(390, load);
      const m = await measure(page);
      assert.equal(m.current.background, m.current.tile);
      assert.equal(m.current.shadow, m.current.lift);
      assert.equal(m.badge.height, 15);
      assert.equal(m.badge.size, '10px');
      assert.equal(m.badge.background, m.badge.fill);
      assert.ok(m.badge.top < m.badge.linkTop + 20);
    });

    test('the pane keeps room under its last row', async () => {
      const page = await open(390, load);
      const m = await measure(page);
      assert.ok(m.mainPad >= 56, String(m.mainPad));
    });

    test('a control that opens the navigation opens no drawer on a phone', async () => {
      const page = await open(390, load);
      await page.evaluate(() => {
        const shell = [...globalThis.document.querySelectorAll('.os-app-shell')].at(-1);
        const opener = globalThis.document.createElement('button');
        opener.dataset.navOpen = '';
        opener.textContent = 'Open';
        shell.querySelector('.os-app-shell-main').prepend(opener);
        globalThis.opener = opener;
      });
      await page.evaluate(() => globalThis.opener.click());
      await page.waitForTimeout(150);
      const shell = page.locator('.os-app-shell').last();
      assert.equal(await shell.evaluate((el) => el.hasAttribute('data-drawer')), false);
      assert.equal(
        await page
          .locator('.os-app-shell-main')
          .last()
          .evaluate((el) => el.inert),
        false,
      );
    });

    test('at 800px it is the rail as before, not a bar', async () => {
      const page = await open(800, load);
      const m = await measure(page);
      assert.notEqual(m.side.h, 56);
      assert.equal(m.side.w, 56);
    });

    extra?.();
  });
}

suite('React', loadReact('bar'), () => {
  test('without the option the drawer waits off the canvas', async () => {
    const page = await open(390, loadReact('drawer'));
    const m = await measure(page);
    assert.equal(m.visibility, 'hidden');
    assert.equal(m.side.w, 300);
  });
});
suite('plain HTML', loadHtml);
