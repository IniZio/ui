import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GroupHeader } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

// A sticky row head stays under the 48px title bar while its group's rows scroll, on the pane's
// paper and above the rows, under a fine pointer too. In a table with sticky column heads it sits
// right under them. A phone list row head sticks as it did.

const row = (props) =>
  renderToStaticMarkup(
    h(
      'table',
      null,
      h('tbody', null, h(GroupHeader, { as: 'row', name: 'Runs', collapsible: false, ...props })),
    ),
  );

test('sticky marks the row, and a head without it says nothing', () => {
  assert.match(row({ sticky: true }), /<tr class="os-group-header-row" data-sticky="">/);
  assert.match(row({}), /<tr class="os-group-header-row">/);
});

const head = (name, sticky) =>
  `<tr class="os-group-header-row"${sticky ? ' data-sticky=""' : ''}><th class="os-group-header-cell" scope="rowgroup" colspan="2"><div class="os-group-header" data-collapsible="false" data-surface="plain"><span class="os-group-header-label"><span class="os-group-header-name">${name}</span></span></div></th></tr>`;
const rows = (name) =>
  Array.from(
    { length: 20 },
    (_, i) => `<tr data-interactive=""><td>${name} ${i}</td><td>Passed</td></tr>`,
  ).join('');
const page = (attrs, sticky = true) =>
  `<div style="height:200px"></div><table class="os-table"${attrs} aria-label="Runs"><thead><tr><th scope="col">Run</th><th scope="col">State</th></tr></thead><tbody>${head('First', sticky)}${rows('a')}</tbody><tbody>${head('Second', sticky)}${rows('b')}</tbody></table><div style="height:1500px"></div>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

/** Each head's top and whether a point inside it hits it, after scrolling the page to y. */
const heads = async (p, y) => {
  await p.evaluate((to) => globalThis.scrollTo(0, to), y);
  return p.evaluate(() =>
    [...globalThis.document.querySelectorAll('.os-group-header')].map((band) => {
      const r = band.getBoundingClientRect();
      const hit = globalThis.document.elementFromPoint(r.x + 30, r.y + r.height / 2);
      return { top: r.top, hit: band.contains(hit) };
    }),
  );
};

test('mouse: a sticky head stays under the title bar, above the rows, until the next one takes its place', async () => {
  const p = await open(browser, page(''));
  const [first] = await heads(p, 500);
  assert.deepEqual(first, { top: 48, hit: true });
  const [, second] = await heads(p, 1000);
  assert.deepEqual(second, { top: 48, hit: true });
});

test('mouse: a sticky plain head is on the pane paper', async () => {
  const p = await open(browser, page(''));
  const { backgroundColor } = await style(p, '.os-group-header-cell', ['backgroundColor']);
  assert.equal(backgroundColor, await token(p, 'raised'));
});

for (const touch of [false, true]) {
  test(`${touch ? 'finger' : 'mouse'}: under sticky column heads a sticky head sits right below them`, async () => {
    const p = await open(browser, page(' data-sticky-head=""'), { touch });
    const [first] = await heads(p, 500);
    const column = await p
      .locator('thead th')
      .first()
      .evaluate((th) => {
        const r = th.getBoundingClientRect();
        return { top: r.top, height: r.height };
      });
    assert.equal(column.top, 48);
    assert.deepEqual(first, { top: 48 + column.height, hit: true });
  });
}

test('a head without sticky scrolls with its rows', async () => {
  const p = await open(browser, page('', false));
  const [first] = await heads(p, 500);
  assert.ok(first.top < 0, `${first.top}`);
});

test('phone list: a sticky head sticks under the title bar as a head without it does', async () => {
  const at = async (sticky) => {
    const p = await open(browser, page(' data-phone="list"', sticky), { width: 390, touch: true });
    return heads(p, 900);
  };
  assert.deepEqual(await at(true), await at(false));
});
