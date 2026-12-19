import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

// In a phone list row a meta cell has a dot before it only when a meta cell that shows sits before it
// on the line. An end meta cell is drawn at the far end, so it is not a cell before the others.

const meta = (text, attrs = '') => `<td data-part="meta" data-kind="muted" ${attrs}>${text}</td>`;
const title = (text) =>
  `<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">${text}</span></span></td>`;
const row = (id, cells) => `<tr id="${id}">${title('Build 4812')}${cells}</tr>`;
const BODY = `<table class="os-table" data-phone="list" aria-label="Builds"><tbody>
${row('plain', meta('main', 'id="a"') + meta('3m ago', 'id="b"') + meta('web', 'id="c"'))}
${row('end-first', meta('2m 10s', 'data-align="end" id="a"') + meta('main', 'id="b"') + meta('3m ago', 'id="c"'))}
${row('end-last', meta('main', 'id="a"') + meta('3m ago', 'id="b"') + meta('2m 10s', 'data-align="end" id="c"'))}
${row('end-only-before', meta('2m 10s', 'data-align="end" id="a"') + meta('main', 'id="b"'))}
${row('empty-first', meta('', 'id="a"') + meta('main', 'id="b"') + meta('3m ago', 'id="c"'))}
</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const dots = async (id) => {
  const page = await open(browser, BODY, { width: 390, touch: true });
  return page
    .locator(`#${id} td[data-part="meta"]`)
    .evaluateAll((cells) =>
      cells.map((cell) => globalThis.getComputedStyle(cell, '::before').content === '"·"'),
    );
};

test('phone: the cells after the first meta cell have a dot and the first has none', async () => {
  assert.deepEqual(await dots('plain'), [false, true, true]);
});

test('phone: an end meta cell never has a dot', async () => {
  assert.deepEqual(await dots('end-last'), [false, true, false]);
});

test('phone: an end meta cell before the others does not give the first of them a dot', async () => {
  assert.deepEqual(await dots('end-first'), [false, false, true]);
  assert.deepEqual(await dots('end-only-before'), [false, false]);
});

test('phone: an empty meta cell before the others still does not count', async () => {
  assert.deepEqual(await dots('empty-first'), [false, false, true]);
});

const textStarts = async (id) => {
  const page = await open(browser, BODY, { width: 390, touch: true });
  return page.locator(`#${id}`).evaluate((row) => {
    const start = (node) => {
      const range = node.ownerDocument.createRange();
      range.selectNodeContents(node);
      return Math.round(range.getBoundingClientRect().left);
    };
    const metas = [...row.querySelectorAll('td[data-part="meta"]')];
    return {
      title: start(row.querySelector('.os-table-title-text')),
      metas: metas.map((cell) => (cell.textContent ? start(cell.firstChild) : null)),
      pads: metas.map((cell) => globalThis.getComputedStyle(cell).paddingInlineStart),
    };
  });
};

test('phone: the first meta cell that shows after an end one starts under the title', async () => {
  const { title, metas } = await textStarts('end-only-before');
  assert.equal(metas[1], title);
});

test('phone: the first meta cell that shows after an empty one starts under the title', async () => {
  const { title, metas } = await textStarts('empty-first');
  assert.equal(metas[1], title);
});

test('phone: two meta cells that show keep the gap and the dot between them', async () => {
  const { title, metas, pads } = await textStarts('plain');
  assert.equal(metas[0], title);
  assert.equal(pads[0], '0px');
  assert.notEqual(pads[1], '0px');
  assert.deepEqual(await dots('plain'), [false, true, true]);
});

test('1024px: a meta cell has no dot', async () => {
  const page = await open(browser, BODY, { width: 1024 });
  const marks = await page
    .locator('#plain td[data-part="meta"]')
    .evaluateAll((cells) =>
      cells.map((cell) => globalThis.getComputedStyle(cell, '::before').content),
    );
  assert.ok(
    marks.every((content) => ['none', 'normal'].includes(content)),
    marks.join(),
  );
});
