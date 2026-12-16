import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Sidebar, SidebarPerson } from '@iniz/ui';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// railSize="lg" is for a product whose rail is its main navigation: a 60px rail with 36px tiles,
// 18px glyphs, the same current tile, a numbered badge placed for the larger tile and a 36px search
// button. The default md is the 56px rail. A 60px rail also lays out in an AppShell and sets the
// glyph of the phone bar.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const groups = [
  {
    links: [
      { label: 'Home', href: '#home', icon: 'message-square-plus', current: true },
      { label: 'Inbox', href: '#inbox', icon: 'inbox', count: 6, unread: true },
      { label: 'Saved', href: '#saved', icon: 'history' },
    ],
  },
];
const markup = (props) =>
  renderToStaticMarkup(
    h(Sidebar, {
      groups,
      railCount: 'number',
      railSearch: { label: 'Search tasks' },
      ...props,
    }),
  );

test('railSize lg marks the navigation, and md leaves it unmarked', () => {
  assert.match(markup({ rail: true, railSize: 'lg' }), /data-rail-size="lg"/);
  assert.doesNotMatch(markup({ rail: true }), /data-rail-size/);
  assert.doesNotMatch(markup({ rail: true, railSize: 'md' }), /data-rail-size/);
});

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

async function open(html, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 700 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body style="margin:0">' + html + '</body></html>', css));
  return page;
}

const measure = (page) =>
  page.evaluate(() => {
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    };
    const nav = globalThis.document.querySelector('.os-sidebar');
    const link = nav.querySelector('.os-sidebar-link[aria-current="page"]');
    const inbox = nav.querySelector('.os-sidebar-link:has(.os-sidebar-count)');
    const probe = globalThis.document.createElement('i');
    globalThis.document.body.append(probe);
    probe.style.background = 'var(--os-nav-current)';
    const tile = globalThis.getComputedStyle(probe).backgroundColor;
    probe.remove();
    return {
      nav: box(nav),
      link: box(link),
      glyph: box(link.querySelector('svg')),
      tileColour: tile,
      background: globalThis.getComputedStyle(link).backgroundColor,
      shadow: globalThis.getComputedStyle(link).boxShadow,
      badge: box(inbox.querySelector('.os-sidebar-count')),
      inbox: box(inbox),
      search: box(nav.querySelector('.os-sidebar-rail-search')),
      searchGlyph: box(nav.querySelector('.os-sidebar-rail-search > svg')),
    };
  });

test('the lg rail is 60px with centred 36px tiles and 18px glyphs', async () => {
  const page = await open(markup({ rail: true, railSize: 'lg' }));
  const m = await measure(page);
  assert.equal(m.nav.width, 60);
  assert.deepEqual([m.link.width, m.link.height], [36, 36]);
  assert.equal(m.link.left, 12);
  assert.deepEqual([m.glyph.width, m.glyph.height], [18, 18]);
  assert.equal(m.background, m.tileColour);
  assert.notEqual(m.shadow, 'none');
  await page.close();
});

test('the lg badge sits on the top corner of the 36px tile', async () => {
  const page = await open(markup({ rail: true, railSize: 'lg' }));
  const m = await measure(page);
  assert.equal(m.badge.top - m.inbox.top, 3);
  assert.equal(m.badge.left - m.inbox.left, 22);
  assert.equal(m.badge.height, 15);
  await page.close();
});

test('every lg badge stays 4px inside the rail edge, a 99+ included', async () => {
  const many = [
    {
      links: [
        { label: 'One', href: '#1', icon: 'inbox', count: 6, unread: true },
        { label: 'Two', href: '#2', icon: 'bell', count: 42, unread: true },
        { label: 'Over', href: '#3', icon: 'play', count: 120, unread: true },
      ],
    },
  ];
  for (const [width, props] of [
    [1280, { rail: true }],
    [820, {}],
  ]) {
    const page = await open(markup({ ...props, railSize: 'lg', groups: many }), width);
    const m = await page.evaluate(() => {
      const nav = globalThis.document.querySelector('.os-sidebar').getBoundingClientRect();
      return [...globalThis.document.querySelectorAll('.os-sidebar-count')].map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left - nav.left, right: nav.right - r.right, width: r.width };
      });
    });
    for (const b of m) assert.ok(b.right >= 4, width + ' ' + JSON.stringify(m));
    assert.equal(m[0].left, 34);
    assert.equal(m[1].left, 34);
    await page.close();
  }
});

test('the lg rail search button is 36px with an 18px glyph', async () => {
  const page = await open(markup({ rail: true, railSize: 'lg' }));
  const m = await measure(page);
  assert.deepEqual([m.search.width, m.search.height], [36, 36]);
  assert.deepEqual([m.searchGlyph.width, m.searchGlyph.height], [18, 18]);
  await page.close();
});

test('the md rail is unchanged: 56px, full width tiles and 14px glyphs', async () => {
  const page = await open(markup({ rail: true }));
  const m = await measure(page);
  assert.equal(m.nav.width, 56);
  assert.equal(m.link.width, 40);
  assert.equal(m.glyph.width, 14);
  await page.close();
});

test('lg changes nothing in the full sidebar', async () => {
  const page = await open(markup({ rail: false, railSize: 'lg' }));
  const m = await measure(page);
  assert.equal(m.nav.width, 220);
  assert.equal(m.glyph.width, 14);
  await page.close();
});

test('a tablet sidebar that folds by width takes the lg rail too', async () => {
  const page = await open(markup({ railSize: 'lg' }), 820);
  const m = await measure(page);
  assert.equal(m.nav.width, 60);
  assert.deepEqual([m.link.width, m.link.height], [36, 36]);
  await page.close();
});

const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar } from ${JSON.stringify(entry)};
const links = [
  { label: 'Home', href: '#home', icon: 'message-square-plus', current: true },
  { label: 'Inbox', href: '#inbox', icon: 'inbox', count: 3, unread: true },
];
const sidebar = h(Sidebar, { label: 'Tabs', railSize: 'lg', railCount: 'number', groups: [{ links }] });
createRoot(document.getElementById('root')).render(
  h(AppShell, { sidebar, phoneNav: globalThis.mode, navOpen: globalThis.navOpen, onNavOpenChange: () => {} },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`;
const react = await bundle(SOURCE);

async function shell(width, { mode = 'drawer', navOpen } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    hasTouch: width < 1024,
    isMobile: width < 640,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.setContent(
    withStyles(
      '<html><head><meta name="viewport" content="width=device-width"></head><body style="margin:0"><div id="root"></div></body></html>',
      css,
    ),
  );
  await page.evaluate((v) => Object.assign(globalThis, v), { mode, navOpen });
  await page.addScriptTag({ content: react });
  await page.locator('.os-sidebar').waitFor({ state: 'attached' });
  return page;
}

const paneLeft = (page) =>
  page.evaluate(
    () =>
      globalThis.document.querySelector('main, .os-app-shell-main').getBoundingClientRect().left,
  );

test('in an AppShell the pane starts after a folded 60px rail', async () => {
  const page = await shell(1280, { navOpen: false });
  assert.equal(await paneLeft(page), 60);
  await page.context().close();
});

test('on a tablet the pane keeps the 60px rail column while the drawer is out', async () => {
  const page = await shell(820, { navOpen: true });
  assert.equal(await paneLeft(page), 60);
  await page.context().close();
});

test('the phone bar draws 18px glyphs with the badge placed for the 44px target', async () => {
  const page = await shell(390, { mode: 'bar' });
  const m = await page.evaluate(() => {
    const link = globalThis.document.querySelector('.os-sidebar-link:has(.os-sidebar-count)');
    const lb = link.getBoundingClientRect();
    const bb = link.querySelector('.os-sidebar-count').getBoundingClientRect();
    return {
      glyph: link.querySelector('svg').getBoundingClientRect().width,
      badgeTop: bb.top - lb.top,
    };
  });
  assert.equal(m.glyph, 18);
  assert.equal(m.badgeTop, 7);
  await page.context().close();
});

// A glyph-only main navigation needs ink at rest: a link that is not current draws its glyph in the
// text colour in the lg rail, the tablet lg rail and the lg phone bar. The md rail keeps the icon ink.
const glyphInk = (page) =>
  page.evaluate(() => {
    const doc = globalThis.document;
    const probe = doc.createElement('i');
    doc.body.append(probe);
    const token = (name) => {
      probe.style.color = 'var(--os-' + name + ')';
      return globalThis.getComputedStyle(probe).color;
    };
    const glyph = doc.querySelector('.os-sidebar-link:not([aria-current]) > svg');
    const out = {
      glyph: globalThis.getComputedStyle(glyph).color,
      text: token('text'),
      icon: token('icon'),
    };
    probe.remove();
    return out;
  });

test('a link that is not current draws its glyph in ink in the lg rail', async () => {
  const page = await open(markup({ rail: true, railSize: 'lg' }));
  const m = await glyphInk(page);
  assert.notEqual(m.text, m.icon);
  assert.equal(m.glyph, m.text);
  await page.close();
});

test('the tablet lg rail draws a resting glyph in ink too', async () => {
  const page = await open(markup({ railSize: 'lg' }), 820);
  const m = await glyphInk(page);
  assert.equal(m.glyph, m.text);
  await page.close();
});

test('the md rail keeps the icon ink at rest', async () => {
  const page = await open(markup({ rail: true }));
  const m = await glyphInk(page);
  assert.equal(m.glyph, m.icon);
  await page.close();
});

test('the lg phone bar draws a resting glyph in ink', async () => {
  const page = await shell(390, { mode: 'bar' });
  const m = await glyphInk(page);
  assert.equal(m.glyph, m.text);
  await page.context().close();
});

test('a bottom pinned group shows its link over the person in the rail, and the actions give way', async () => {
  const html = renderToStaticMarkup(
    h(Sidebar, {
      rail: true,
      railSize: 'lg',
      groups: [
        ...groups,
        { pinned: 'bottom', links: [{ label: 'Settings', href: '#settings', icon: 'settings' }] },
      ],
      foot: h(SidebarPerson, { name: 'Mia Chen', actions: h('button', { id: 'act' }, 'Help') }),
    }),
  );
  const page = await open(html);
  const m = await page.evaluate(() => {
    const doc = globalThis.document;
    const settings = doc.querySelector('a[href="#settings"]').getBoundingClientRect();
    const person = doc.querySelector('.os-sidebar-person').getBoundingClientRect();
    return {
      settingsBottom: settings.bottom,
      personTop: person.top,
      settingsWidth: settings.width,
      actions: globalThis.getComputedStyle(doc.querySelector('.os-sidebar-person-actions')).display,
    };
  });
  assert.ok(m.settingsBottom <= m.personTop, JSON.stringify(m));
  assert.equal(m.settingsWidth, 36);
  assert.equal(m.actions, 'none');
  await page.close();
});
