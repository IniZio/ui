import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

/* global document, window -- read inside page.evaluate */

// Tree follows the WAI-ARIA APG tree pattern: a tree of treeitems with level, set size, position and
// expanded state, children in a group, one tab stop that roves, arrows over the visible rows, Right and
// Left to open, close and climb, Home and End, Enter or a double click to activate, a click to select,
// the chevron to fold, and type-ahead on the first letter. A row matches a Sidebar nest row in height,
// indent step and chevron. Plain HTML gets the same keys from os.js on the Tree.html fixture.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  fileURLToPath(new URL('../src/components/Tree/Tree.html', import.meta.url)),
  'utf8',
);

const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Sidebar, Tree } from ${JSON.stringify(entry)};
window.calls = [];
const record = (name) => (value) => window.calls.push([name, value]);
const nodes = [
  { value: 'src', label: 'src', glyph: 'folder', children: [
    { value: 'app', label: 'app.tsx', glyph: 'code' },
    { value: 'lib', label: 'lib', glyph: 'folder', children: [
      { value: 'util', label: 'util.ts', glyph: 'code' },
    ] },
    { value: 'long', label: 'Customer onboarding and identity verification flow.tsx', glyph: 'code' },
  ] },
  { value: 'docs', label: 'docs', glyph: 'folder', children: [
    { value: 'guide', label: 'guide.md', glyph: 'file-text' },
  ] },
  { value: 'readme', label: 'README.md', glyph: 'file-text' },
  { value: 'roadmap', label: 'ROADMAP.md', glyph: 'file-text' },
];
createRoot(document.getElementById('root')).render(
  h('div', { style: { display: 'flex', gap: '24px' } },
    h('div', { style: { width: '220px' } },
      h(Tree, {
        'aria-label': 'Files',
        nodes,
        defaultExpanded: ['src'],
        onExpandedChange: record('expanded'),
        onSelectedChange: record('selected'),
        onActivate: record('activate'),
      }),
    ),
    h(Sidebar, { label: 'Nav', rail: false,
      head: window.sidebarTree ? h(Tree, { 'aria-label': 'Pinned', nodes, defaultExpanded: ['src', 'lib'] }) : undefined,
      groups: [{ links: [
      { label: 'Atlas', href: '#', icon: 'folder', defaultExpanded: true, links: [
        { label: 'Docs', href: '#', icon: 'folder', current: true },
      ] },
    ] }] }),
  ),
);`;

const bundle = async () => {
  const virtual = '\0tree-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'tree-entry',
        resolveId: (source) => (source.endsWith('tree-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'tree-entry', formats: ['iife'], name: 'Entry', fileName: 'entry' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const settled = async (page, locator) => {
  const handle = await locator.elementHandle();
  await page.waitForFunction((el) => el.getAnimations().length === 0, handle, { timeout: 2000 });
};

const focused = (page) =>
  page.evaluate(() => {
    const item = document.activeElement.closest('[role="treeitem"]');
    return item === document.activeElement ? item.dataset.value : null;
  });

describe('React', () => {
  let page;
  const tree = () => page.getByRole('tree', { name: 'Files' });
  const item = (name) => tree().getByRole('treeitem', { name, exact: true });
  const calls = () => page.evaluate(() => window.calls.splice(0));
  before(async () => {
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.setDefaultTimeout(5000);
    await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
    await page.addScriptTag({ content: await bundle() });
    await tree().waitFor();
  });

  test('treeitems carry level, set size, position and expanded state, children in a group', async () => {
    const src = item('src');
    assert.equal(await src.getAttribute('aria-level'), '1');
    assert.equal(await src.getAttribute('aria-setsize'), '4');
    assert.equal(await src.getAttribute('aria-posinset'), '1');
    assert.equal(await src.getAttribute('aria-expanded'), 'true');
    assert.equal(await item('docs').getAttribute('aria-expanded'), 'false');
    assert.equal(await item('README.md').getAttribute('aria-expanded'), null);
    const lib = item('lib');
    assert.equal(await lib.getAttribute('aria-level'), '2');
    assert.equal(await lib.getAttribute('aria-setsize'), '3');
    assert.equal(await lib.getAttribute('aria-posinset'), '2');
    assert.equal(await src.getByRole('group').first().getByRole('treeitem').count(), 3);
    assert.equal(await item('guide.md').isVisible(), false);
  });

  test('one tab stop: Tab enters on the first row and the next Tab leaves the tree', async () => {
    const stops = await tree().evaluate(
      (el) => [...el.querySelectorAll('[role="treeitem"]')].filter((i) => i.tabIndex === 0).length,
    );
    assert.equal(stops, 1);
    await page.evaluate(() => document.body.focus());
    await page.keyboard.press('Tab');
    assert.equal(await focused(page), 'src');
    await page.keyboard.press('Tab');
    assert.equal(await focused(page), null);
  });

  test('Down and Up move over visible rows only', async () => {
    await item('src').focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(page), 'app');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(page), 'long', 'skips the folded lib');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(page), 'docs');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(page), 'readme', 'skips the folded docs');
    await page.keyboard.press('ArrowUp');
    assert.equal(await focused(page), 'docs');
  });

  test('Right opens a closed branch, then moves to its first child', async () => {
    await calls();
    await item('docs').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await item('docs').getAttribute('aria-expanded'), 'true');
    assert.deepEqual(await calls(), [['expanded', ['src', 'docs']]]);
    assert.equal(await focused(page), 'docs');
    await page.keyboard.press('ArrowRight');
    assert.equal(await focused(page), 'guide');
  });

  test('Left moves to the parent, then closes the open branch', async () => {
    await item('guide.md').focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await focused(page), 'docs');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await item('docs').getAttribute('aria-expanded'), 'false');
    assert.deepEqual((await calls()).at(-1), ['expanded', ['src']]);
  });

  test('Home and End go to the first and last visible rows', async () => {
    await item('app.tsx').focus();
    await page.keyboard.press('End');
    assert.equal(await focused(page), 'roadmap');
    await page.keyboard.press('Home');
    assert.equal(await focused(page), 'src');
  });

  test('the tab stop follows focus', async () => {
    await item('README.md').focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await item('ROADMAP.md').getAttribute('tabindex'), '0');
    assert.equal(await item('src').getAttribute('tabindex'), '-1');
  });

  test('type-ahead moves to the next visible row that starts with the letter', async () => {
    await item('src').focus();
    await page.keyboard.press('r');
    assert.equal(await focused(page), 'readme');
    await page.keyboard.press('R');
    assert.equal(await focused(page), 'roadmap');
    await page.keyboard.press('r');
    assert.equal(await focused(page), 'readme', 'wraps round');
  });

  test('a click selects the row and focuses it', async () => {
    await calls();
    await item('app.tsx').locator('.os-tree-text').click();
    assert.equal(await item('app.tsx').getAttribute('aria-selected'), 'true');
    assert.equal(await item('README.md').getAttribute('aria-selected'), 'false');
    assert.deepEqual(await calls(), [['selected', 'app']]);
    assert.equal(await focused(page), 'app');
  });

  test('Enter and a double click activate the row', async () => {
    await calls();
    await item('README.md').focus();
    await page.keyboard.press('Enter');
    await item('ROADMAP.md').locator('.os-tree-text').dblclick();
    assert.deepEqual(
      (await calls()).filter(([name]) => name === 'activate'),
      [
        ['activate', 'readme'],
        ['activate', 'roadmap'],
      ],
    );
  });

  test('the chevron folds a branch without selecting it', async () => {
    await calls();
    const chevron = item('src').locator(':scope > .os-tree-row > .os-tree-chevron');
    await chevron.click();
    assert.equal(await item('src').getAttribute('aria-expanded'), 'false');
    const group = item('src').locator(':scope > [role="group"]');
    assert.equal(await group.evaluate((el) => el.hidden), true);
    await settled(page, group);
    assert.equal(await item('app.tsx').isVisible(), false);
    assert.deepEqual(await calls(), [['expanded', []]]);
    await chevron.click();
    await settled(page, group);
    assert.equal(await item('src').getAttribute('aria-expanded'), 'true');
  });

  test('a row matches a Sidebar nest row: height, indent step, chevron at the start', async () => {
    await item('lib').locator(':scope > .os-tree-row > .os-tree-chevron').click();
    const box = (locator) => locator.evaluate((el) => el.getBoundingClientRect().toJSON());
    const glyph = (name) => box(item(name).locator(':scope > .os-tree-row > svg.os-icon'));
    const row = await box(item('src').locator(':scope > .os-tree-row'));
    const nav = page.getByRole('navigation', { name: 'Nav' });
    const link = await box(nav.getByRole('link', { name: 'Docs' }));
    assert.equal(row.height, link.height);
    // Outside a Sidebar a level steps by the glyph and the gap, 14 + 8.
    const step = (await glyph('lib')).left - (await glyph('src')).left;
    assert.equal(step, 22);
    assert.equal((await glyph('util.ts')).left - (await glyph('lib')).left, step);
    const chevron = await box(item('src').locator(':scope > .os-tree-row > .os-tree-chevron svg'));
    assert.ok(chevron.left < (await glyph('src')).left, 'chevron before the glyph');
    assert.ok(Math.abs(chevron.left - row.left - 6) < 0.5, 'chevron at the row start');
  });

  test('inside a Sidebar a Tree steps like a nest row, 12px a level, columns in line', async () => {
    const side = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    try {
      side.setDefaultTimeout(5000);
      await side.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
      await side.evaluate(() => {
        window.sidebarTree = true;
      });
      await side.addScriptTag({ content: await bundle() });
      const box = (locator) => locator.evaluate((el) => el.getBoundingClientRect().toJSON());
      const nav = side.getByRole('navigation', { name: 'Nav' });
      await nav.getByRole('link', { name: 'Docs' }).waitFor();
      // Inside a Sidebar a Tree steps like a nest row: 12px a level, chevron and glyph columns in line.
      const sidebarStep =
        (await box(nav.getByRole('link', { name: 'Docs' }).locator('svg'))).left -
        (await box(nav.getByRole('link', { name: 'Atlas' }).locator('svg'))).left;
      const inside = (name) =>
        nav
          .getByRole('tree', { name: 'Pinned' })
          .locator(`[role="treeitem"][data-value="${name}"]`);
      const insideGlyph = (name) =>
        box(inside(name).locator(':scope > .os-tree-row > svg.os-icon'));
      const insideChevron = (name) =>
        box(inside(name).locator(':scope > .os-tree-row > .os-tree-chevron svg'));
      const levels = ['src', 'lib', 'util'];
      for (const [a, b] of [levels.slice(0, 2), levels.slice(1)]) {
        assert.equal((await insideGlyph(b)).left - (await insideGlyph(a)).left, sidebarStep);
      }
      assert.equal(
        (await insideChevron('lib')).left - (await insideChevron('src')).left,
        sidebarStep,
      );
    } finally {
      await side.close();
    }
  });

  test('the chevron turns: down when open, pointing to the end when closed', async () => {
    const turn = (name) =>
      item(name)
        .locator(':scope > .os-tree-row > .os-tree-chevron svg')
        .evaluate(async (el) => {
          await Promise.all(el.getAnimations().map((a) => a.finished));
          return window.getComputedStyle(el).transform;
        });
    assert.equal(await turn('src'), 'none');
    assert.match(await turn('docs'), /^matrix\(0, -1, 1, 0/);
  });

  test('a long label ends in a one-line ellipsis and the row keeps its height', async () => {
    const text = item('Customer onboarding and identity verification flow.tsx').locator(
      '.os-tree-text',
    );
    const read = await text.evaluate((el) => {
      const s = window.getComputedStyle(el);
      return {
        cut: el.scrollWidth > el.clientWidth,
        ellipsis: s.textOverflow,
        wrap: s.whiteSpace,
        row: el.parentElement.getBoundingClientRect().height,
      };
    });
    assert.deepEqual(read, { cut: true, ellipsis: 'ellipsis', wrap: 'nowrap', row: 28 });
  });

  test('the selected row takes the Sidebar current link treatment, under the pointer too', async () => {
    await page.mouse.move(1200, 880);
    await item('app.tsx').focus();
    await page.keyboard.press(' ');
    assert.equal(await item('app.tsx').getAttribute('aria-selected'), 'true');
    const paint = (locator) =>
      locator.evaluate(async (el) => {
        await Promise.all(el.getAnimations().map((a) => a.finished));
        const s = window.getComputedStyle(el);
        return { background: s.backgroundColor, shadow: s.boxShadow };
      });
    const nav = page.getByRole('navigation', { name: 'Nav' });
    const current = await paint(nav.getByRole('link', { name: 'Docs' }));
    const row = item('app.tsx').locator(':scope > .os-tree-row');
    assert.deepEqual(await paint(row), current);
    await row.hover();
    assert.deepEqual(await paint(row), current);
    await page.mouse.move(1200, 880);
  });

  test('a click on a branch label selects it and toggles it', async () => {
    await calls();
    const was = await item('docs').getAttribute('aria-expanded');
    await item('docs').locator(':scope > .os-tree-row > .os-tree-text').click();
    assert.equal(await item('docs').getAttribute('aria-selected'), 'true');
    assert.notEqual(await item('docs').getAttribute('aria-expanded'), was);
    const got = await calls();
    assert.deepEqual(got[0], ['selected', 'docs']);
    assert.equal(got[1][0], 'expanded');
    assert.equal(got[1][1].includes('docs'), was === 'false');
    assert.equal(await focused(page), 'docs');
  });

  test('Enter on a branch toggles it and does not activate', async () => {
    await calls();
    await item('docs').focus();
    const was = await item('docs').getAttribute('aria-expanded');
    await page.keyboard.press('Enter');
    assert.notEqual(await item('docs').getAttribute('aria-expanded'), was);
    await page.keyboard.press('Enter');
    assert.equal(await item('docs').getAttribute('aria-expanded'), was);
    const got = await calls();
    assert.deepEqual(
      got.map(([name]) => name),
      ['expanded', 'expanded'],
    );
  });

  test('Space on a branch selects it and toggles it', async () => {
    await item('README.md').locator('.os-tree-text').click();
    await calls();
    await item('docs').focus();
    const was = await item('docs').getAttribute('aria-expanded');
    await page.keyboard.press(' ');
    assert.equal(await item('docs').getAttribute('aria-selected'), 'true');
    assert.notEqual(await item('docs').getAttribute('aria-expanded'), was);
    const got = await calls();
    assert.deepEqual(got[0], ['selected', 'docs']);
    assert.equal(got[1][0], 'expanded');
  });

  test('the tree sits inset by the Sidebar side padding, so a selected row is a chip', async () => {
    const box = (locator) => locator.evaluate((el) => el.getBoundingClientRect().toJSON());
    const nav = page.getByRole('navigation', { name: 'Nav' });
    const sidebar = await box(nav);
    const link = await box(nav.getByRole('link', { name: 'Atlas' }));
    const inset = link.left - sidebar.left;
    assert.ok(inset > 0, 'the Sidebar insets its links');
    const root = await box(tree());
    const row = await box(item('src').locator(':scope > .os-tree-row'));
    assert.equal(row.left - root.left, inset);
    assert.equal(root.right - row.right, inset);
  });
});

describe('plain HTML', () => {
  let page;
  const tree = () => page.getByRole('tree').first();
  const item = (name) => tree().getByRole('treeitem', { name, exact: true });
  before(async () => {
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.setDefaultTimeout(5000);
    await page.setContent(withStyles('<html><body>' + fixture + '</body></html>', css));
    await page.addScriptTag({ content: script });
    await page.evaluate(() => {
      window.activated = [];
      document.addEventListener('os-activate', (event) =>
        window.activated.push(event.target.dataset.value),
      );
    });
  });

  test('os.js moves over visible rows and opens and closes branches', async () => {
    const first = await tree().evaluate(
      (el) => el.querySelector('[role="treeitem"]').dataset.value,
    );
    await tree().locator('[role="treeitem"][tabindex="0"]').focus();
    await page.keyboard.press('Home');
    assert.equal(await focused(page), first);
    const closed = tree().locator('[role="treeitem"][aria-expanded="false"]').first();
    const name = await closed.locator(':scope > .os-tree-row .os-tree-text').textContent();
    await closed.focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await item(name).getAttribute('aria-expanded'), 'true');
    assert.equal(await item(name).locator(':scope > [role="group"]').isVisible(), true);
    await page.keyboard.press('ArrowRight');
    const child = await focused(page);
    assert.notEqual(child, null);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await item(name).evaluate((el) => el === document.activeElement), true);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await item(name).getAttribute('aria-expanded'), 'false');
    assert.equal(await item(name).locator(':scope > [role="group"]').isVisible(), false);
    await page.keyboard.press('ArrowDown');
    assert.equal(
      await tree().evaluate((el) => el.querySelectorAll('[tabindex="0"]').length),
      1,
      'one tab stop, moved with focus',
    );
  });

  test('os.js selects on click, folds on the chevron, and activates on Enter', async () => {
    const leaf = tree().locator('[role="treeitem"]:not([aria-expanded])').first();
    await leaf.locator('.os-tree-text').click();
    assert.equal(await leaf.getAttribute('aria-selected'), 'true');
    assert.equal(
      await tree().locator('[role="treeitem"][aria-selected="true"]').count(),
      1,
      'single selection',
    );
    await page.keyboard.press('Enter');
    assert.deepEqual(await page.evaluate(() => window.activated), [
      await leaf.getAttribute('data-value'),
    ]);
    const value = await tree()
      .locator('[role="treeitem"][aria-expanded="true"]')
      .first()
      .getAttribute('data-value');
    const open = tree().locator(`[data-value="${value}"]`);
    await open.locator(':scope > .os-tree-row > .os-tree-chevron').click();
    assert.equal(await open.getAttribute('aria-expanded'), 'false');
    assert.notEqual(await open.getAttribute('aria-selected'), 'true');
  });

  test('os.js selects and toggles a branch on a label click, Space and Enter', async () => {
    await page.evaluate(() => window.activated.splice(0));
    const branch = tree().locator('[role="treeitem"][aria-expanded]').first();
    const flip = (v) => (v === 'true' ? 'false' : 'true');
    const was = await branch.getAttribute('aria-expanded');
    await branch.locator(':scope > .os-tree-row > .os-tree-text').click();
    assert.equal(await branch.getAttribute('aria-selected'), 'true');
    assert.equal(await branch.getAttribute('aria-expanded'), flip(was));
    assert.equal(await branch.evaluate((el) => el === document.activeElement), true);
    await page.keyboard.press('Enter');
    assert.equal(await branch.getAttribute('aria-expanded'), was);
    assert.deepEqual(await page.evaluate(() => window.activated), [], 'Enter on a branch toggles');
    const leaf = tree().locator('[role="treeitem"]:not([aria-expanded])').last();
    await leaf.locator('.os-tree-text').click();
    await branch.focus();
    await page.keyboard.press(' ');
    assert.equal(await branch.getAttribute('aria-selected'), 'true');
    assert.equal(await leaf.getAttribute('aria-selected'), 'false');
    assert.equal(await branch.getAttribute('aria-expanded'), flip(was));
  });
});
