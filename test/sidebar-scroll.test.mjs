import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { launchEngine } from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

/* global document, getComputedStyle, innerHeight, requestAnimationFrame -- read inside page.evaluate */

// The head, the foot and the groups pinned to the top and the bottom never scroll: only the other
// groups do, in one scroll container. Scrolling a deep row into view leaves Search, the pinned links and the person
// where they were, and the heading of the group being scrolled stays in sight over its rows. In the
// full sidebar, the rail and the drawer alike, in React and in plain HTML, in any ENGINE.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, SidebarPerson, TopBar } from ${JSON.stringify(entry)};
const deep = (level) =>
  level === 6
    ? [{ label: 'Deep row', href: '#deep', icon: 'folder' }]
    : [{ label: 'Level ' + level, href: '#l' + level, icon: 'folder', defaultExpanded: true, links: deep(level + 1) }];
const sidebar = h(Sidebar, {
  head: h('input', { type: 'search', 'aria-label': 'Search' }),
  foot: h(SidebarPerson, { name: 'Sam Kade' }),
  groups: [
    { pinned: 'top', links: [
      { label: 'Inbox', href: '#inbox', icon: 'inbox' },
      { label: 'Recent', href: '#recent', icon: 'history' },
    ] },
    { label: 'Projects', links: [
      ...Array.from({ length: 16 }, (_, i) => ({ label: 'Project ' + i, href: '#p' + i, icon: 'folder' })),
      ...deep(1),
    ] },
    { links: Array.from({ length: 24 }, (_, i) => ({ label: 'Run ' + i, href: '#r' + i, icon: 'play' })) },
    { pinned: 'bottom', links: [{ label: 'Trash', href: '#trash', icon: 'trash' }] },
  ],
});
createRoot(document.getElementById('root')).render(
  h(AppShell, { sidebar, defaultNavOpen: globalThis.NAV_OPEN },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`;
const react = await bundle(SOURCE);

const link = (label, href, glyph = 'folder') =>
  '<li><a class="os-sidebar-link" href="' +
  href +
  '"><svg class="os-icon" aria-hidden="true" data-glyph="' +
  glyph +
  '"></svg><span class="os-sidebar-text">' +
  label +
  '</span></a></li>';
const deepHtml = (level) =>
  level === 6
    ? link('Deep row', '#deep')
    : '<li class="os-sidebar-branch">' +
      link('Level ' + level, '#l' + level).slice(4, -5) +
      '<button type="button" class="os-sidebar-disclosure" aria-label="Links under Level ' +
      level +
      '" aria-expanded="true" aria-controls="nest-' +
      level +
      '"></button>' +
      '<ul class="os-sidebar-nest" id="nest-' +
      level +
      '">' +
      deepHtml(level + 1) +
      '</ul></li>';
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const HTML =
  '<div class="os-app-shell" data-sidebar="">' +
  '<div class="os-app-shell-body"><div class="os-app-shell-side" id="side">' +
  '<nav class="os-sidebar" aria-label="Sections">' +
  '<div class="os-sidebar-head"><input type="search" aria-label="Search"></div>' +
  '<div class="os-sidebar-pinned"><div class="os-sidebar-group" data-pinned="top"><ul class="os-sidebar-list">' +
  link('Inbox', '#inbox', 'inbox') +
  link('Recent', '#recent', 'history') +
  '</ul></div></div>' +
  '<div class="os-sidebar-groups">' +
  '<div class="os-sidebar-group"><p class="os-sidebar-label" aria-hidden="true">Projects</p><ul class="os-sidebar-list" aria-label="Projects">' +
  range(16, (i) => link('Project ' + i, '#p' + i)) +
  deepHtml(1) +
  '</ul></div>' +
  '<div class="os-sidebar-group"><ul class="os-sidebar-list">' +
  range(24, (i) => link('Run ' + i, '#r' + i, 'play')) +
  '</ul></div>' +
  '</div>' +
  '<div class="os-sidebar-pinned"><div class="os-sidebar-group" data-pinned="bottom"><ul class="os-sidebar-list">' +
  link('Trash', '#trash', 'trash') +
  '</ul></div></div>' +
  '<div class="os-sidebar-foot"><div class="os-sidebar-person"><span class="os-sidebar-person-name">Sam Kade</span></div></div>' +
  '</nav></div>' +
  '<main class="os-app-shell-main"><button type="button" aria-label="Toggle sidebar" aria-controls="side">Menu</button><p>The page.</p></main>' +
  '</div></div>';

const loaders = {
  React: async (page, navOpen) => {
    await page.setContent(
      withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
    );
    await page.evaluate((open) => {
      globalThis.NAV_OPEN = open;
    }, navOpen);
    await page.addScriptTag({ content: react });
    await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
  },
  'plain HTML': async (page, navOpen) => {
    await page.setContent(
      withStyles('<html><body style="margin:0">' + HTML + '</body></html>', css),
    );
    await page.addScriptTag({ content: script });
    if (navOpen === false) {
      await page.locator('nav.os-sidebar').evaluate((nav) => nav.setAttribute('data-rail', ''));
    }
  },
};

let browser;
before(async () => {
  browser = await launchEngine();
});
after(() => browser?.close());

/** Where the parts that never scroll sit, and how many boxes in the sidebar are scrolled. */
const fixed = (page) =>
  page.evaluate(() => {
    const top = (el) => (el ? Math.round(el.getBoundingClientRect().top) : null);
    const nav = document.querySelector('nav.os-sidebar');
    const named = (text) =>
      [...nav.querySelectorAll('a, span')].find((el) => el.textContent === text)?.closest('a, div');
    return {
      search: top(nav.querySelector('input[type="search"]')),
      inbox: top(named('Inbox')),
      recent: top(named('Recent')),
      person: top(named('Sam Kade')),
      trash: top(named('Trash')),
    };
  });

/** Whether the bottom group shows inside the nav's box in the viewport, outside the scrolling groups. */
const bottomGroup = (page) =>
  page.evaluate(() => {
    const nav = document.querySelector('nav.os-sidebar');
    const row = [...nav.querySelectorAll('a')].find((a) => a.textContent === 'Trash');
    const r = row.getBoundingClientRect();
    const n = nav.getBoundingClientRect();
    return {
      shown: r.top >= Math.max(n.top, 0) - 1 && r.bottom <= Math.min(n.bottom, innerHeight) + 1,
      scrolls: Boolean(row.closest('.os-sidebar-groups')),
    };
  });

/** The seams of the scrolling groups: the hairlines at their top and bottom edges, and the fade under
 * each heading that sticks at their top. Read from the pseudo-elements' computed style after a frame. */
const seams = (page, scroll) =>
  page.evaluate(async (to) => {
    const box = document.querySelector('nav.os-sidebar .os-sidebar-groups');
    if (to === 'middle') {
      [...box.querySelectorAll('a')]
        .find((a) => a.textContent === 'Project 12')
        .scrollIntoView({ block: 'center' });
    } else if (to === 'end') {
      box.scrollTop = box.scrollHeight;
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const drawn = (value) =>
      [...value.matchAll(/[a-z]+\(([^()]*)\)/g)].some(([, args]) => {
        const parts = args.includes('/') ? args.split('/') : args.split(',');
        return parts.length < 2 || parseFloat(parts.at(-1)) > 0;
      });
    const headings = [...box.querySelectorAll('p, button')].filter((el) =>
      ['Projects'].includes(el.textContent),
    );
    return {
      overflows: box.scrollHeight > box.clientHeight + 1,
      atTop: box.scrollTop === 0,
      topLine: drawn(getComputedStyle(box, '::before').backgroundColor),
      bottomLine: drawn(getComputedStyle(box, '::after').boxShadow),
      fades: headings.filter((h) => {
        const after = getComputedStyle(h, '::after');
        return after.content !== 'none' && after.backgroundImage !== 'none';
      }).length,
    };
  }, scroll);

const scrolledBoxes = (page) =>
  page.evaluate(() => {
    const side = document.querySelector('.os-app-shell-side');
    return [side, ...side.querySelectorAll('*')].filter((el) => el.scrollTop > 0).length;
  });

/** Scrolls the row into view and reports whether it shows inside the box that scrolled. */
const reveal = (page, label) =>
  page.evaluate((text) => {
    const row = [...document.querySelectorAll('nav.os-sidebar a')].find(
      (a) => a.textContent === text,
    );
    row.scrollIntoView();
    let box = row.parentElement;
    while (box && box.scrollTop === 0) box = box.parentElement;
    const r = row.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { inside: r.top >= b.top - 1 && r.bottom <= b.bottom + 1, rowTop: r.top, boxTop: b.top };
  }, label);

const cases = [
  { form: 'the full sidebar', width: 1280, navOpen: true, row: 'Deep row' },
  { form: 'the rail', width: 1280, navOpen: false, row: 'Run 23' },
  { form: 'the drawer', width: 800, navOpen: undefined, row: 'Deep row', drawer: true },
];

for (const [kind, load] of Object.entries(loaders)) {
  describe(kind, () => {
    for (const { form, width, navOpen, row, drawer } of cases) {
      test(`in ${form} a deep row scrolls into view and the head, pinned group and foot stay`, async () => {
        const page = await browser.newPage({ viewport: { width, height: 560 } });
        page.setDefaultTimeout(5000);
        try {
          await load(page, navOpen);
          if (drawer) {
            await page.getByRole('button', { name: 'Toggle sidebar' }).click();
            await page.locator('[data-drawer]').waitFor({ state: 'attached' });
            await page.evaluate(() => document.activeElement?.blur());
            await page.waitForTimeout(400);
          }
          const before = await fixed(page);
          assert.equal(await scrolledBoxes(page), 0);
          assert.deepEqual(
            await bottomGroup(page),
            { shown: true, scrolls: false },
            'the bottom group shows at the foot, outside the scrolling groups',
          );
          const shown = await reveal(page, row);
          assert.ok(shown.inside, 'the row shows inside its scroll box');
          assert.deepEqual(
            await fixed(page),
            before,
            'head, pinned links and foot keep their place',
          );
          assert.equal(await scrolledBoxes(page), 1, 'one box scrolled');
          assert.deepEqual(
            await bottomGroup(page),
            { shown: true, scrolls: false },
            'the bottom group still shows after the scroll',
          );
        } finally {
          await page.close();
        }
      });
    }

    for (const { form, width, navOpen, drawer } of cases) {
      test(`in ${form} the scrolling groups show a seam where rows pass out of sight`, async () => {
        const page = await browser.newPage({ viewport: { width, height: 560 } });
        page.setDefaultTimeout(5000);
        try {
          await load(page, navOpen);
          if (drawer) {
            await page.getByRole('button', { name: 'Toggle sidebar' }).click();
            await page.locator('[data-drawer]').waitFor({ state: 'attached' });
            await page.evaluate(() => document.activeElement?.blur());
            await page.waitForTimeout(400);
          }
          const start = await seams(page);
          assert.ok(start.overflows && start.atTop, 'the groups overflow and sit at the top');
          assert.ok(!start.topLine, 'no hairline under the still part before the groups scroll');
          assert.ok(start.bottomLine, 'a hairline marks the bottom edge while rows lie below');
          assert.equal(start.fades, 0, 'no heading fades before it sticks');
          if (navOpen !== false) {
            const middle = await seams(page, 'middle');
            assert.equal(middle.fades, 1, 'the stuck heading fades the rows passing under it');
            assert.ok(middle.topLine, 'a hairline under the still part once the groups scroll');
            assert.ok(middle.bottomLine, 'the bottom hairline stays while rows lie below');
          }
          const end = await seams(page, 'end');
          assert.ok(end.topLine, 'the top hairline stays once the groups have scrolled');
          assert.ok(!end.bottomLine, 'no bottom hairline once the last row shows');
        } finally {
          await page.close();
        }
      });
    }

    test('groups that fit show no seam', async () => {
      const page = await browser.newPage({ viewport: { width: 1280, height: 2400 } });
      page.setDefaultTimeout(5000);
      try {
        await load(page, true);
        const fit = await seams(page);
        assert.ok(!fit.overflows, 'the groups fit');
        assert.ok(!fit.topLine, 'no top hairline');
        assert.ok(!fit.bottomLine, 'no bottom hairline');
        assert.equal(fit.fades, 0, 'no heading fade');
      } finally {
        await page.close();
      }
    });

    test('the heading of the group being scrolled stays over its rows', async () => {
      const page = await browser.newPage({ viewport: { width: 1280, height: 560 } });
      page.setDefaultTimeout(5000);
      try {
        await load(page, true);
        await page.evaluate(() => {
          const row = [...document.querySelectorAll('nav.os-sidebar a')].find(
            (a) => a.textContent === 'Project 12',
          );
          row.scrollIntoView({ block: 'center' });
        });
        const at = await page.evaluate(() => {
          const nav = document.querySelector('nav.os-sidebar');
          const heading = [...nav.querySelectorAll('p, button')].find(
            (el) => el.textContent === 'Projects',
          );
          let box = heading.parentElement;
          while (box && box.scrollTop === 0) box = box.parentElement;
          const first = [...nav.querySelectorAll('a')].find((a) => a.textContent === 'Project 0');
          const bg = getComputedStyle(heading).backgroundColor;
          return {
            heading: heading.getBoundingClientRect().top,
            box: box.getBoundingClientRect().top,
            firstGone:
              first.getBoundingClientRect().bottom <= heading.getBoundingClientRect().bottom,
            opaque: !/rgba\(.*, 0\)$/.test(bg) && bg !== 'transparent',
          };
        });
        assert.ok(at.firstGone, 'the first rows have scrolled under the heading');
        assert.ok(
          Math.abs(at.heading - at.box) <= 1,
          'the heading sits at the top of the scroll box',
        );
        assert.ok(at.opaque, 'rows do not show through the heading');
      } finally {
        await page.close();
      }
    });
  });
}
