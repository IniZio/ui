import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

/* global document, window, location -- read inside page.evaluate */

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/Sidebar/Sidebar.html', import.meta.url),
  'utf8',
);

// With focus on a row, Down, Up, Home and End move over the rows that show, across groups and nests;
// Right and Left open, close and climb branches; typing a name moves to the next row that starts with
// it. Every link stays a Tab stop. The rail, the drawer and plain HTML have the same keys.

const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, MenuItem, Sidebar, TopBar } from ${JSON.stringify(entry)};
window.ran = [];
window.toggled = [];
const menu = (name) => [h(MenuItem, { key: 'open' }, 'Open ' + name)];
const leaf = (label, extra) => ({ label, href: '#' + label.toLowerCase().replace(/ /g, '-'), ...extra });
const groups = [
  { links: [
    leaf('Inbox', { menu: menu('Inbox') }),
    leaf('Runs'),
    { label: 'Saved', onClick: () => window.ran.push('saved') },
  ] },
  { label: 'Projects', collapsible: true, links: [
    leaf('Atlas', { defaultExpanded: true, links: [
      leaf('Docs'),
      leaf('Builds', { defaultExpanded: true, links: [leaf('Nightly')] }),
      leaf('Reports'),
    ] }),
    leaf('Borealis', { links: [leaf('Quartz')], onExpandedChange: (open) => window.toggled.push(open) }),
    leaf('Cobalt', { defaultExpanded: true, links: [], pending: { state: 'loading' } }),
    leaf('Delta', { defaultExpanded: true, links: [], pending: { state: 'failed', message: 'Failed', onRetry: () => window.ran.push('retry') } }),
    leaf('Ember', { defaultExpanded: true, links: [], empty: 'No folders' }),
    leaf('Apple pie'),
    leaf('Apple tart'),
    leaf('Apricot'),
    leaf('Banana split'),
  ] },
  { pinned: 'bottom', links: [leaf('Settings')] },
];
const railGroups = [
  { links: [
    leaf('Atlas', { defaultExpanded: true, links: [leaf('Docs')] }),
    leaf('Borealis', { links: [leaf('Quartz')], onExpandedChange: (open) => window.toggled.push(open) }),
    leaf('Cobalt'),
  ] },
  { pinned: 'bottom', links: [leaf('Settings')] },
];
const input = h('input', { 'aria-label': 'Filter' });
const shellSidebar = h(Sidebar, { groups });
createRoot(document.getElementById('root')).render(
  window.location.hash === '#shell'
    ? h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar: shellSidebar },
        h(TopBar, { variant: 'pane', start: h(AppShellToggle) }), h('p', null, 'The page.'))
    : h('div', { style: { display: 'flex', gap: '24px' } },
        h('div', { style: { height: '340px', display: 'flex' } }, h(Sidebar, { label: 'Full', rail: false, head: input, groups })),
        h(Sidebar, { label: 'Rail', rail: true, groups: railGroups }),
        h('div', { dir: 'rtl' }, h(Sidebar, { label: 'Rtl', rail: false, groups: [{ links: [leaf('Borealis', { links: [leaf('Quartz')] })] }] })),
      ),
);`;

const ORDER = [
  'Inbox',
  'Runs',
  'Saved',
  'Atlas',
  'Docs',
  'Builds',
  'Nightly',
  'Reports',
  'Borealis',
  'Cobalt',
  'Delta',
  'Retry',
  'Ember',
  'Apple pie',
  'Apple tart',
  'Apricot',
  'Banana split',
  'Settings',
];

let browser;
let page;
let react;
before(async () => {
  react = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const pause = () => page.waitForTimeout(750);
const focused = () =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el?.querySelector('.os-sidebar-text')?.textContent ?? el?.textContent ?? null;
  });
const link = (nav, name) =>
  nav.locator(`a.os-sidebar-link:has(.os-sidebar-text:text-is("${name}"))`);
const open = (name) => (nav) =>
  nav.getByRole('button', { name: 'Links under ' + name, exact: true });

describe('React', () => {
  const full = () => page.getByRole('navigation', { name: 'Full' });
  const row = (name) => link(full(), name);
  const press = async (...keys) => {
    for (const key of keys) await page.keyboard.press(key);
    return focused();
  };

  beforeEach(async () => {
    await page?.close();
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.setDefaultTimeout(5000);
    await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
    await page.addScriptTag({ content: react });
    await full().waitFor();
  });

  test('Down and Up step over every row that shows, across groups, skipping notes, and stop at the ends', async () => {
    await row('Inbox').focus();
    const down = [await focused()];
    for (let i = 1; i < ORDER.length; i++) down.push(await press('ArrowDown'));
    assert.deepEqual(down, ORDER);
    assert.equal(await press('ArrowDown'), 'Settings', 'no wrap at the end');
    const up = [await focused()];
    for (let i = 1; i < ORDER.length; i++) up.push(await press('ArrowUp'));
    assert.deepEqual(up, [...ORDER].reverse());
    assert.equal(await press('ArrowUp'), 'Inbox', 'no wrap at the start');
  });

  test('Down from a branch whose links are loading, empty or failed skips the note and reaches its button', async () => {
    await row('Cobalt').focus();
    assert.equal(await press('ArrowDown'), 'Delta');
    assert.equal(await press('ArrowDown'), 'Retry');
    assert.equal(await press('ArrowDown'), 'Ember');
    assert.equal(await press('ArrowDown'), 'Apple pie');
  });

  test('Home and End go to the first and last row', async () => {
    await row('Apricot').focus();
    assert.equal(await press('Home'), 'Inbox');
    assert.equal(await press('End'), 'Settings');
  });

  test('Retry takes the keys of a row under its branch', async () => {
    await full().getByRole('button', { name: 'Retry' }).focus();
    assert.equal(await press('ArrowUp'), 'Delta');
    await full().getByRole('button', { name: 'Retry' }).focus();
    assert.equal(await press('ArrowLeft'), 'Delta');
    await full().getByRole('button', { name: 'Retry' }).focus();
    assert.equal(await press('ArrowRight'), 'Retry');
    await press('Enter');
    assert.deepEqual(await page.evaluate(() => window.ran), ['retry']);
  });

  test('Right opens a closed branch and keeps focus, then enters it; Right on a leaf does nothing', async () => {
    await row('Borealis').focus();
    assert.equal(await open('Borealis')(full()).getAttribute('aria-expanded'), 'false');
    assert.equal(await press('ArrowRight'), 'Borealis');
    assert.equal(await open('Borealis')(full()).getAttribute('aria-expanded'), 'true');
    assert.deepEqual(
      await page.evaluate(() => window.toggled),
      [true],
      'through the same state as a press',
    );
    assert.equal(await press('ArrowRight'), 'Quartz');
    assert.equal(await press('ArrowRight'), 'Quartz');
    assert.deepEqual(await page.evaluate(() => window.toggled), [true]);
  });

  test('Left closes an open branch, and climbs from a child or a closed branch to its parent', async () => {
    await row('Nightly').focus();
    assert.equal(await press('ArrowLeft'), 'Builds');
    assert.equal(await press('ArrowLeft'), 'Builds', 'an open branch closes first');
    assert.equal(await open('Builds')(full()).getAttribute('aria-expanded'), 'false');
    assert.equal(await press('ArrowLeft'), 'Atlas', 'a closed branch climbs');
    assert.equal(await press('ArrowLeft'), 'Atlas');
    assert.equal(await open('Atlas')(full()).getAttribute('aria-expanded'), 'false');
    assert.equal(await press('ArrowLeft'), 'Atlas', 'a top-level row has no parent');
    assert.equal(await press('ArrowDown'), 'Borealis', 'the closed branch hides its links');
  });

  test('where text runs right to left, Left opens and Right closes', async () => {
    const rtl = page.getByRole('navigation', { name: 'Rtl' });
    await link(rtl, 'Borealis').focus();
    assert.equal(await press('ArrowRight'), 'Borealis');
    assert.equal(await open('Borealis')(rtl).getAttribute('aria-expanded'), 'false');
    assert.equal(await press('ArrowLeft'), 'Borealis');
    assert.equal(await open('Borealis')(rtl).getAttribute('aria-expanded'), 'true');
    assert.equal(await press('ArrowLeft'), 'Quartz');
    assert.equal(await press('ArrowRight'), 'Borealis');
    assert.equal(await press('ArrowRight'), 'Borealis');
    assert.equal(await open('Borealis')(rtl).getAttribute('aria-expanded'), 'false');
  });

  test('typing moves to the next row that starts with it, case-insensitively, round the end', async () => {
    await row('Inbox').focus();
    assert.equal(await press('a'), 'Atlas');
    await pause();
    assert.equal(await press('a'), 'Apple pie', 'searches from the row after the current one');
    await pause();
    assert.equal(await press('Shift+B'), 'Banana split');
    await pause();
    assert.equal(await press('i'), 'Inbox', 'wraps');
    await pause();
    assert.equal(await press('z'), 'Inbox', 'no match leaves focus');
  });

  test('keys within 700 ms grow the word, and a pause starts a new one', async () => {
    await row('Inbox').focus();
    assert.equal(await press('a', 'p', 'r'), 'Apricot');
    await pause();
    assert.equal(await press('a', 'p', 'p', 'l', 'e'), 'Apple pie');
    assert.equal(
      await press('Space', 't'),
      'Apple tart',
      'Space is part of the word once it has started',
    );
    await pause();
    assert.equal(await press('b', 'a'), 'Banana split');
  });

  test('typing does not take rows that show only in a closed branch', async () => {
    await row('Borealis').focus();
    assert.equal(await press('q'), 'Borealis', 'Quartz is hidden');
    await press('ArrowRight');
    await pause();
    assert.equal(await press('q'), 'Quartz', 'and shows once the branch is open');
  });

  test('Space with no word started keeps its meaning, and Enter follows a link', async () => {
    await full().getByRole('button', { name: 'Saved' }).focus();
    await press('Space');
    assert.deepEqual(await page.evaluate(() => window.ran), ['saved']);
    await row('Runs').focus();
    await press('Enter');
    assert.equal(await page.evaluate(() => location.hash), '#runs');
  });

  test('a modifier other than Shift turns type-ahead off', async () => {
    await row('Inbox').focus();
    for (const key of ['Control+a', 'Alt+a', 'Meta+a'])
      assert.equal(await press(key), 'Inbox', key);
  });

  test('keys do nothing in an input, on a chevron, or on a more button', async () => {
    await full().getByRole('textbox', { name: 'Filter' }).focus();
    await page.keyboard.type('apple');
    await press('ArrowDown', 'Home');
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'INPUT');
    assert.equal(await page.getByRole('textbox', { name: 'Filter' }).inputValue(), 'apple');
    await row('Inbox').focus();
    await press('Tab');
    assert.equal(
      await page.evaluate(() => document.activeElement.getAttribute('aria-label')),
      'Actions for Inbox',
    );
    await press('End', 'a', 'ArrowRight');
    assert.equal(
      await page.evaluate(() => document.activeElement.getAttribute('aria-label')),
      'Actions for Inbox',
    );
    await row('Atlas').focus();
    await press('Tab');
    await press('End', 'ArrowRight');
    assert.equal(
      await page.evaluate(() => document.activeElement.getAttribute('aria-label')),
      'Links under Atlas',
    );
  });

  test('keys do nothing inside an open menu', async () => {
    await row('Inbox').focus();
    await press('Shift+F10');
    await page.getByRole('menu').waitFor();
    await press('ArrowDown');
    await press('End', 'a', 'ArrowLeft');
    assert.equal(
      await page.evaluate(() => document.activeElement.getAttribute('role')),
      'menuitem',
    );
    assert.equal(await page.getByRole('menu').isVisible(), true);
  });

  test('every link stays a tab stop, and no row has its tabindex taken away', async () => {
    const stops = await full()
      .locator('a.os-sidebar-link')
      .evaluateAll((links) => links.map((a) => a.tabIndex));
    assert.ok(stops.length > 8);
    assert.ok(
      stops.every((index) => index === 0),
      String(stops),
    );
    await row('Inbox').focus();
    await press('ArrowDown', 'ArrowDown');
    const after = await full()
      .locator('a.os-sidebar-link')
      .evaluateAll((links) => links.map((a) => a.tabIndex));
    assert.deepEqual(after, stops);
  });

  test('a row out of view is scrolled into view when keys give it focus', async () => {
    const groupsBox = () => full().locator('.os-sidebar-groups');
    const inView = (name) =>
      page.evaluate((label) => {
        const el = [...document.querySelectorAll('nav[aria-label="Full"] a')].find((a) =>
          a.textContent.startsWith(label),
        );
        const r = el.getBoundingClientRect();
        const g = document
          .querySelector('nav[aria-label="Full"] .os-sidebar-groups')
          .getBoundingClientRect();
        return r.top >= g.top - 1 && r.bottom <= g.bottom + 1;
      }, name);
    await row('Inbox').focus();
    await groupsBox().evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    assert.equal(await inView('Inbox'), false, 'the list is scrolled away from the focused row');
    await press('ArrowDown');
    assert.equal(await focused(), 'Runs');
    assert.equal(await inView('Runs'), true);
    await groupsBox().evaluate((el) => {
      el.scrollTop = 0;
    });
    assert.equal(await press('a'), 'Atlas');
    await press('End');
    await row('Runs').scrollIntoViewIfNeeded();
    await press('Home');
    assert.equal(await inView('Inbox'), true);
  });

  test('the rail has the same keys over its top level', async () => {
    const rail = page.getByRole('navigation', { name: 'Rail' });
    await link(rail, 'Atlas').focus();
    assert.equal(await press('ArrowDown'), 'Borealis', 'the rail shows no nested rows');
    assert.equal(await press('ArrowRight'), 'Borealis', 'a rail row has no chevron to open');
    assert.equal(await page.evaluate(() => window.toggled.length), 0);
    assert.equal(await press('End'), 'Settings');
    assert.equal(await press('Home'), 'Atlas');
    assert.equal(await press('c'), 'Cobalt');
  });
});

describe('React drawer', () => {
  test('the drawer has the same keys', async () => {
    page = await browser.newPage({ viewport: { width: 400, height: 800 } });
    page.setDefaultTimeout(5000);
    await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
    await page.evaluate(() => {
      location.hash = '#shell';
    });
    await page.addScriptTag({ content: react });
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    const nav = page.getByRole('navigation', { name: 'Sections' });
    await link(nav, 'Inbox').waitFor();
    await link(nav, 'Inbox').focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'Runs');
    await page.keyboard.press('End');
    assert.equal(await focused(), 'Settings');
    await page.keyboard.press('a');
    assert.equal(await focused(), 'Atlas');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await open('Atlas')(nav).getAttribute('aria-expanded'), 'false');
    await page.close();
  });
});

describe('plain HTML', () => {
  const tree = () => page.getByRole('navigation', { name: 'Project tree' });
  const row = (name) => link(tree(), name);
  const press = async (...keys) => {
    for (const key of keys) await page.keyboard.press(key);
    return focused();
  };

  beforeEach(async () => {
    await page?.close();
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.setDefaultTimeout(5000);
    await page.setContent(withStyles('<html><body>' + fixture + '</body></html>', css));
    await page.addScriptTag({ content: script });
  });

  test('os.js steps over the rows, skipping notes and reaching Retry, and stops at the ends', async () => {
    await row('staging').focus();
    const order = [
      'staging',
      'production',
      'web-checkout',
      'identity',
      'Retry',
      'archive',
      'Billing runs',
      'Exports',
    ];
    const seen = [await focused()];
    for (let i = 1; i < order.length; i++) seen.push(await press('ArrowDown'));
    assert.deepEqual(seen, order);
    assert.equal(await press('ArrowDown'), 'Exports');
    assert.equal(await press('Home'), 'payments-api');
    assert.equal(await press('ArrowUp'), 'payments-api');
    assert.equal(await press('End'), 'Exports');
  });

  test('os.js closes and opens branches and climbs with Left and Right', async () => {
    await row('production').focus();
    assert.equal(await press('ArrowLeft'), 'payments-api');
    assert.equal(await press('ArrowLeft'), 'payments-api');
    assert.equal(
      await tree()
        .getByRole('button', { name: 'Links under payments-api' })
        .getAttribute('aria-expanded'),
      'false',
    );
    assert.equal(await press('ArrowDown'), 'web-checkout', 'the closed branch hides its links');
    await row('payments-api').focus();
    assert.equal(await press('ArrowRight'), 'payments-api');
    assert.equal(await press('ArrowRight'), 'staging');
    assert.equal(await press('ArrowRight'), 'staging');
  });

  test('os.js moves to the next row that starts with what was typed', async () => {
    await row('staging').focus();
    assert.equal(await press('b'), 'Billing runs');
    await pause();
    assert.equal(await press('E', 'x'), 'Exports');
    await pause();
    assert.equal(await press('p', 'a'), 'payments-api');
  });

  test("os.js leaves an input, a more button and a link's Enter alone", async () => {
    await row('Billing runs').focus();
    await press('Tab');
    assert.equal(
      await page.evaluate(() => document.activeElement.getAttribute('aria-label')),
      'Actions for Billing runs',
    );
    await press('Home', 'e');
    assert.equal(
      await page.evaluate(() => document.activeElement.getAttribute('aria-label')),
      'Actions for Billing runs',
    );
  });
});
