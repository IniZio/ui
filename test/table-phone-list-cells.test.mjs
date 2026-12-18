import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

// Phone list rows: a trailing control is centred on the row and the row grows to fit it, a meta cell
// aligned to the end sits at the end of the second line, and an empty meta cell has no separator dot.

const title = (text) =>
  `<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">${text}</span></span></td>`;
const meta = (text, attrs = '') => `<td data-part="meta" ${attrs}>${text}</td>`;
const button =
  '<td data-part="trailing" data-probe="trailing"><button type="button" class="os-button" data-variant="default" data-size="md" data-probe="button">Run</button></td>';
const row = (id, cells) => `<tr id="${id}">${cells}</tr>`;
const BODY = `<table class="os-table" data-phone="list" aria-label="Saved"><tbody>
${row('withMeta', title('Nightly regression') + meta('Every weekday') + meta('3d', 'data-align="end" data-probe="age"') + button)}
${row('titleOnly', title('Nightly regression') + button)}
${row('wraps', title('Fraud rules backtest across every merchant region, payment rail, currency pair and settlement window') + meta('Every weekday') + button)}
${row('plain', title('Nightly regression') + meta('Every weekday') + meta('3d', 'data-align="end" data-probe="age"'))}
${row('gap', title('Gap in the middle') + meta('A', 'data-probe="a"') + meta('', 'data-probe="empty"') + meta('C', 'data-probe="c"'))}
${row('lead', title('Empty first') + meta('', 'data-probe="empty-first"') + meta('B', 'data-probe="b"') + meta('C', 'data-probe="c2"'))}
${row('tail', title('Empty last') + meta('A', 'data-probe="a3"') + meta('B', 'data-probe="b3"') + meta('', 'data-probe="empty-last"'))}
</tbody></table>`;

let browser;
let page;
before(async () => {
  browser = await launch();
  page = await open(browser, BODY, { width: 390, touch: true });
});
after(() => browser?.close());

const box = (selector) => page.locator(selector).first().boundingBox();

for (const id of ['withMeta', 'titleOnly', 'wraps']) {
  test(`${id}: a 36px trailing button is centred on its row, inside the row's padding`, async () => {
    const [tr, button] = await Promise.all([box(`#${id}`), box(`#${id} [data-probe="button"]`)]);
    assert.equal(button.height, 36);
    const above = button.y - tr.y;
    const below = tr.y + tr.height - (button.y + button.height);
    assert.ok(Math.abs(above - below) <= 0.5, `${above} above, ${below} below`);
    assert.ok(above >= 10, `${above} above`);
  });
}

test('a trailing cell with a control does not stay one text line tall', async () => {
  const cell = await box('#withMeta [data-probe="trailing"]');
  assert.ok(cell.height >= 36, String(cell.height));
});

test('a meta cell with align="end" sits at the end of the second line, on the second line', async () => {
  const [age, trailing, meta] = await Promise.all([
    box('#withMeta [data-probe="age"]'),
    box('#withMeta [data-probe="trailing"]'),
    box('#withMeta td[data-part="meta"]'),
  ]);
  assert.ok(
    Math.abs(age.x + age.width - trailing.x) <= 0.5,
    `${age.x + age.width} vs ${trailing.x}`,
  );
  assert.equal(age.y, meta.y);
  const [tr, plain] = await Promise.all([box('#plain'), box('#plain [data-probe="age"]')]);
  assert.ok(Math.abs(plain.x + plain.width - (tr.x + tr.width - 8)) <= 0.5);
});

/** The separator dots a row's meta cells show, by probe, and the cells that are shown at all. */
const dots = (id) =>
  page.locator(`#${id} td[data-part="meta"]`).evaluateAll((cells) =>
    cells.map((c) => {
      const s = globalThis.getComputedStyle(c);
      const dot = globalThis.getComputedStyle(c, '::before').content;
      return [
        c.dataset.probe ?? 'first',
        s.display === 'none' ? 'hidden' : dot === 'none' || dot === 'normal' ? 'bare' : 'dot',
      ];
    }),
  );

test('an empty meta cell gets no dot, and none is left before or after it', async () => {
  assert.deepEqual(await dots('gap'), [
    ['a', 'bare'],
    ['empty', 'hidden'],
    ['c', 'dot'],
  ]);
  assert.deepEqual(await dots('lead'), [
    ['empty-first', 'hidden'],
    ['b', 'bare'],
    ['c2', 'dot'],
  ]);
  assert.deepEqual(await dots('tail'), [
    ['a3', 'bare'],
    ['b3', 'dot'],
    ['empty-last', 'hidden'],
  ]);
});

test('the cells that are left read in order with one dot between them', async () => {
  const texts = await page
    .locator('#gap td[data-part="meta"]')
    .evaluateAll((cells) =>
      cells
        .filter((c) => globalThis.getComputedStyle(c).display !== 'none')
        .map((c) => c.textContent),
    );
  assert.deepEqual(texts, ['A', 'C']);
  const [a, c] = await Promise.all([box('#gap [data-probe="a"]'), box('#gap [data-probe="c"]')]);
  assert.ok(c.x >= a.x + a.width);
});

test('an empty meta cell is only a plain empty cell in a table', async () => {
  const wide = await open(browser, BODY, { width: 1280 });
  const display = await wide
    .locator('#gap [data-probe="empty"]')
    .evaluate((c) => globalThis.getComputedStyle(c).display);
  assert.equal(display, 'table-cell');
});
