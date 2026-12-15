import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

/* global document, getComputedStyle, URL, window -- read inside page.evaluate */

// A long name is cut to one line with an ellipsis, so the row stays one 28px row. The glyph, the
// count and the chevron keep their size and place, and the full name is still a hover away. In the
// rail the label is a tooltip, and it opens to the right of the rail so it covers no row.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/Sidebar/Sidebar.html', import.meta.url),
  'utf8',
);

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Sidebar } from ${JSON.stringify(entry)};
const LONG = 'long-name-'.repeat(6);
const name = (tag, long) => (long ? (tag + '-' + LONG).slice(0, 60) : tag);
function Specimen() {
  const [long, setLong] = useState(false);
  window.setLong = setLong;
  const links = (tag) => [
    { label: name(tag + ' link', long), href: '#' + tag, icon: 'folder', count: 12 },
    { label: name(tag + ' branch', long), href: '#' + tag + 'b', icon: 'folder', count: 3,
      defaultExpanded: true,
      links: [{ label: name(tag + ' child', long), href: '#' + tag + 'c', icon: 'folder' }] },
  ];
  return h(Sidebar, {
    label: 'Long',
    rail: false,
    groups: [
      { links: links('one') },
      { label: name('Label', long), links: [{ label: 'Plain', href: '#plain', icon: 'folder' }] },
      { label: name('Fold', long), collapsible: true, defaultExpanded: true,
        links: [{ label: 'Inside', href: '#inside', icon: 'folder' }] },
    ],
  });
}
createRoot(document.getElementById('root')).render(
  h('div', null,
    h(Specimen),
    h(Sidebar, {
      label: 'Rail',
      rail: true,
      groups: [{ links: [
        { label: 'First', href: '#first', icon: 'inbox' },
        { label: 'Second', href: '#second', icon: 'folder' },
        { label: 'Third', href: '#third', icon: 'play' },
      ] }],
    }),
  ),
);`;

const bundle = async () => {
  const virtual = '\0truncation-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'truncation-entry',
        resolveId: (source) => (source.endsWith('truncation-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'truncation-entry', formats: ['iife'], name: 'Entry', fileName: 'entry' },
    },
  });
  return [out].flat()[0].output[0].code;
};

const LONG = 'long-name-'.repeat(6);

/** The two renderings, with the same rows: a link and a branch with a count, a nested link, a heading and a folding heading. */
const renderings = {
  React: {
    async open(page) {
      await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
      await page.addScriptTag({ content: await bundle() });
      await page.getByRole('navigation', { name: 'Long' }).waitFor();
    },
    scope: (page) => page.getByRole('navigation', { name: 'Long' }),
    headings: (page) => page.getByRole('navigation', { name: 'Long' }),
    rail: (page) => page.getByRole('navigation', { name: 'Rail' }),
    async setLong(page, on) {
      await page.evaluate((value) => window.setLong(value), on);
    },
  },
  'plain HTML': {
    async open(page) {
      await page.setContent(withStyles('<html><body>' + fixture + '</body></html>', css));
      await page.addScriptTag({ content: script });
    },
    scope: (page) => page.getByRole('navigation', { name: 'Workspace', exact: true }),
    headings: (page) => page.getByRole('navigation', { name: 'Sections' }),
    rail: (page) => page.getByRole('navigation', { name: 'Workspace rail' }),
    async setLong(page, on) {
      await page.evaluate(
        ({ value, long }) => {
          const nav = document.querySelector('nav[aria-label="Workspace"]');
          const first = (selector) =>
            selector.includes('label')
              ? document.querySelector(selector)
              : nav.querySelector(selector);
          const set = (row, text) => {
            const node = row.querySelector('.os-sidebar-text') ?? row;
            node.dataset.was ??= node.textContent;
            node.textContent = value ? (text + '-' + long).slice(0, 60) : node.dataset.was;
          };
          set(
            first('.os-sidebar-list > li:not(.os-sidebar-branch) > a:has(.os-sidebar-count)'),
            'link',
          );
          set(first('.os-sidebar-branch > a:has(.os-sidebar-count)'), 'branch');
          set(first('.os-sidebar-nest .os-sidebar-link'), 'child');
          set(first('.os-sidebar-label'), 'label');
          set(first('.os-sidebar-toggle'), 'fold');
        },
        { value: on, long: LONG },
      );
    },
  },
};

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

for (const [kind, how] of Object.entries(renderings)) {
  let page;
  const rows = () => {
    const scope = how.scope(page);
    return {
      link: scope
        .locator('.os-sidebar-list > li:not(.os-sidebar-branch) > a:has(.os-sidebar-count)')
        .first(),
      branch: scope.locator('.os-sidebar-branch > a:has(.os-sidebar-count)').first(),
      nested: scope.locator('.os-sidebar-nest .os-sidebar-link').first(),
      label: how.headings(page).locator('.os-sidebar-label').first(),
      toggle: scope.locator('.os-sidebar-toggle').first(),
    };
  };
  /** Where the parts of a row sit, relative to the row. */
  const parts = (row) =>
    row.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const at = (part) => {
        const found = el.querySelector(part) ?? el.parentElement.querySelector(':scope > ' + part);
        if (!found) return null;
        const r = found.getBoundingClientRect();
        return {
          left: r.left - box.left,
          right: box.right - r.right,
          width: r.width,
          height: r.height,
        };
      };
      return {
        row: { width: box.width, height: box.height },
        glyph: at('svg'),
        count: at('.os-sidebar-count'),
        chevron: at('.os-sidebar-disclosure'),
      };
    });

  test(kind + ': setup', async () => {
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.setDefaultTimeout(5000);
    await how.open(page);
    await how.setLong(page, false);
  });

  test(kind + ': a 60-char name stays one 28px row and ends in an ellipsis', async () => {
    await how.setLong(page, true);
    for (const [name, row] of Object.entries(rows())) {
      const cut = await row.evaluate((el) => {
        const text = el.querySelector('.os-sidebar-text') ?? el;
        const style = getComputedStyle(text);
        return {
          height: el.getBoundingClientRect().height,
          lines: (() => {
            const range = document.createRange();
            range.selectNodeContents(text);
            return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
          })(),
          overflow: style.overflowX,
          ellipsis: style.textOverflow,
          wraps: style.whiteSpace,
          cut: text.scrollWidth > text.clientWidth,
          inside: text.getBoundingClientRect().right <= el.getBoundingClientRect().right,
        };
      });
      assert.equal(cut.height, 28, name + ' is one row');
      assert.equal(cut.lines, 1, name + ' text is one line');
      assert.notEqual(cut.overflow, 'visible', name + ' clips its text at the end');
      assert.equal(cut.ellipsis, 'ellipsis', name);
      assert.equal(cut.wraps, 'nowrap', name);
      assert.ok(cut.cut, name + ' is cut short');
      assert.ok(cut.inside, name + ' text stays inside its row');
    }
  });

  test(kind + ': the rows after a long name sit where they did', async () => {
    const tops = () =>
      how
        .scope(page)
        .locator('.os-sidebar-link')
        .evaluateAll((all) => all.map((a) => Math.round(a.getBoundingClientRect().top)));
    await how.setLong(page, false);
    const short = await tops();
    await how.setLong(page, true);
    assert.deepEqual(await tops(), short);
  });

  test(kind + ': the glyph, count and chevron keep their size and place', async () => {
    const { link, branch, nested } = rows();
    const before = {};
    await how.setLong(page, false);
    for (const [name, row] of Object.entries({ link, branch, nested }))
      before[name] = await parts(row);
    await how.setLong(page, true);
    for (const [name, row] of Object.entries({ link, branch, nested })) {
      const after = await parts(row);
      assert.equal(after.row.width, before[name].row.width, name + ' row width');
      assert.deepEqual(after.glyph, before[name].glyph, name + ' glyph');
      assert.deepEqual(after.count, before[name].count, name + ' count');
      assert.deepEqual(after.chevron, before[name].chevron, name + ' chevron');
    }
    assert.equal((await parts(branch)).chevron.width, 20);
    assert.equal((await parts(link)).glyph.width, 14);
  });

  test(
    kind + ': a cut name is available in full on hover, and a name that fits adds no title',
    async () => {
      await how.setLong(page, true);
      for (const [name, row] of Object.entries(rows())) {
        await row.hover();
        const text = await row.evaluate(
          (el) => (el.querySelector('.os-sidebar-text') ?? el).textContent,
        );
        assert.equal(await row.getAttribute('title'), text, name);
      }
      await how.setLong(page, false);
      for (const [name, row] of Object.entries(rows())) {
        await row.hover();
        assert.equal(await row.getAttribute('title'), null, name + ' fits, so it has no title');
      }
    },
  );

  test(kind + ': the rail tooltip opens to the right of the rail, over no row', async () => {
    const rail = how.rail(page);
    const second = rail.locator('.os-sidebar-link').nth(1);
    await second.hover();
    const tip = page.locator('[role="tooltip"]:visible').first();
    await tip.waitFor();
    // Let the open animation end, so the box is the settled one.
    await page.waitForTimeout(300);
    const box = async (loc) => loc.evaluate((el) => el.getBoundingClientRect().toJSON());
    const tipBox = await box(tip);
    const navBox = await box(rail);
    const link = await box(second);
    const above = await box(rail.locator('.os-sidebar-link').first());
    assert.ok(
      tipBox.left >= link.right,
      'left of the tooltip ' + tipBox.left + ' is past the link edge ' + link.right,
    );
    assert.ok(tipBox.left >= navBox.right - 8, 'it opens at the rail edge, not over the rail');
    assert.ok(
      Math.abs(tipBox.top + tipBox.height / 2 - (link.top + link.height / 2)) <= 2,
      'centred on its row',
    );
    assert.ok(tipBox.top >= above.bottom, 'clear of the row above');
    await page.close();
  });
}
