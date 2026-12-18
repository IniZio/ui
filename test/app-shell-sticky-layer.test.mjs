import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppShell, Sidebar, TopBar } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// Sticky heads in the shell's pane, group heads and column heads alike, pass under the shell's own
// bars at every width, the pane's top bar and the phone's bottom tab bar, and stay above the rows.

const links = [
  { label: 'Home', href: '#home', icon: 'list', current: true },
  { label: 'Tasks', href: '#tasks', icon: 'inbox' },
];
const groupHead = (name, sticky) =>
  `<tr class="os-group-header-row"${sticky ? ' data-sticky=""' : ''}><th class="os-group-header-cell" scope="rowgroup" colspan="2"><div class="os-group-header" data-collapsible="false" data-surface="plain"><span class="os-group-header-label"><span class="os-group-header-name">${name}</span></span></div></th></tr>`;
const rows = (name) =>
  Array.from({ length: 20 }, (_, i) => `<tr><td>${name} ${i}</td><td>Passed</td></tr>`).join('');
const table = (id, attrs, sticky) =>
  `<table id="${id}" class="os-table"${attrs} aria-label="Runs"><thead><tr><th scope="col">Run</th><th scope="col">State</th></tr></thead><tbody>${groupHead('First', sticky)}${rows('a')}</tbody><tbody>${groupHead('Second', sticky)}${rows('b')}</tbody></table>`;
const gap = h('div', { style: { height: '1200px' } });
const shell = renderToStaticMarkup(
  h(
    AppShell,
    { phoneNav: 'bar', sidebar: h(Sidebar, { label: 'Tabs', groups: [{ links }] }) },
    h(TopBar, { variant: 'pane', start: 'Runs' }),
    gap,
    h('div', { dangerouslySetInnerHTML: { __html: table('groups', '', true) } }),
    gap,
    h('div', {
      dangerouslySetInnerHTML: { __html: table('columns', ' data-sticky-head=""', false) },
    }),
    gap,
  ),
);
const body = `<style>body{margin:0}</style>${shell}`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

/**
 * Scrolls the pane until the given edge of the element the selector finds is at y in the window,
 * then names what a point at y + dy hits.
 */
const hitAt = (p, selector, edge, y, dy) =>
  p.evaluate(
    ([sel, side, to, off]) => {
      const doc = globalThis.document;
      const main = doc.querySelector('.os-app-shell-main');
      main.scrollTop += doc.querySelector(sel).getBoundingClientRect()[side] - to;
      const hit = doc.elementFromPoint(main.getBoundingClientRect().left + 30, to + off);
      const names = [
        ['.os-app-shell-side', 'bottom bar'],
        ['.os-top-bar', 'top bar'],
        ['thead', 'column head'],
        ['.os-group-header-row', 'group head'],
        ['tr', 'row'],
      ];
      return names.find(([s]) => hit.closest(s))?.[1] ?? hit.tagName;
    },
    [selector, edge, y, dy],
  );
const paneTop = (p) =>
  p.evaluate(
    () => globalThis.document.querySelector('.os-app-shell-main').getBoundingClientRect().top,
  );

const phone = { width: 390, touch: true };
const heads = [
  ['#groups > tbody + tbody > .os-group-header-row', '#groups', 'group head'],
  ['#columns > thead', '#columns', 'column head'],
];

for (const [head, , name] of heads) {
  test(`phone: a sticky ${name} scrolling past the bottom tab bar goes under it`, async () => {
    const p = await open(browser, body, phone);
    const inner = await p.evaluate(() => globalThis.innerHeight);
    assert.equal(await hitAt(p, head, 'top', inner - 40, 12), 'bottom bar');
  });
}

for (const [label, options] of [
  ['phone', phone],
  ['tablet', { width: 800 }],
  ['desktop', { width: 1280 }],
]) {
  for (const [head, tableId, name] of heads) {
    test(`${label}: a sticky ${name} leaving with its table goes under the pane's top bar`, async () => {
      const p = await open(browser, body, options);
      const top = await paneTop(p);
      // The table ends 10px under the top bar, so the stuck head rides up into the bar.
      assert.equal(await hitAt(p, tableId, 'bottom', top + 58, -18), 'top bar');
    });

    test(`${label}: a stuck ${name} stays above the rows`, async () => {
      const p = await open(browser, body, options);
      const top = await paneTop(p);
      assert.equal(
        await hitAt(p, `${tableId} > tbody > tr:nth-child(10)`, 'top', top + 48, 8),
        name,
      );
      assert.equal(await hitAt(p, head, 'top', 400, 8), name);
    });
  }
}
