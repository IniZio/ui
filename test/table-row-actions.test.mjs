import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// The row menu of a cell of kind actions shows on row hover and focus, and with rowActions always at
// rest as well. A coarse pointer shows it at rest either way.

const markup = (props) => renderToStaticMarkup(h(Table, { 'aria-label': 'Runs', ...props }));

test('rowActions always renders data-row-actions on the table', () => {
  assert.match(markup({ rowActions: 'always' }), /data-row-actions="always"/);
});

test('the default and rowActions hover render no attribute', () => {
  assert.doesNotMatch(markup({}), /data-row-actions/);
  assert.doesNotMatch(markup({ rowActions: 'hover' }), /data-row-actions/);
});

const menu = (name) =>
  `<button type="button" class="os-icon-button" data-size="sm" aria-label="Actions for ${name}">…</button>`;
const table = (attrs) =>
  `<table class="os-table" aria-label="Runs" ${attrs}><tbody>
<tr id="first"><td>Run 1504</td><td data-kind="actions">${menu('1504')}</td></tr>
<tr id="second"><td>Run 1505</td><td data-kind="actions">${menu('1505')}</td></tr>
</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const opacity = (page, id) =>
  page.locator(`#${id} button`).evaluate((el) => globalThis.getComputedStyle(el).opacity);
const settle = (page) => page.waitForTimeout(250);

test('1280px: the row menu is hidden at rest by default', async () => {
  const page = await open(browser, table(''));
  assert.deepEqual(await Promise.all([opacity(page, 'first'), opacity(page, 'second')]), [
    '0',
    '0',
  ]);
});

test('1280px: with rowActions always every row menu shows at rest', async () => {
  const page = await open(browser, table('data-row-actions="always"'));
  assert.deepEqual(await Promise.all([opacity(page, 'first'), opacity(page, 'second')]), [
    '1',
    '1',
  ]);
});

test('1280px: hover and focus still show the row menu by default', async () => {
  const page = await open(browser, table(''));
  await page.locator('#first td').first().hover();
  await settle(page);
  assert.deepEqual(await Promise.all([opacity(page, 'first'), opacity(page, 'second')]), [
    '1',
    '0',
  ]);
  await page.mouse.move(0, 0);
  await page.locator('#second button').focus();
  await settle(page);
  assert.deepEqual(await Promise.all([opacity(page, 'first'), opacity(page, 'second')]), [
    '0',
    '1',
  ]);
});

test('390px touch: the row menu shows at rest either way', async () => {
  for (const attrs of ['', 'data-row-actions="always"']) {
    const page = await open(browser, table(attrs), { width: 390, touch: true });
    assert.equal(await opacity(page, 'first'), '1');
  }
});
