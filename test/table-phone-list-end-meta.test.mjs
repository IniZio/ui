import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

// Phone list rows with an end meta cell: the cells before it give way, so it keeps its content width
// at the end of the second line, nothing paints over another cell, and a cut meta cell ends in an
// ellipsis that stays in sight.

const title = (text) =>
  `<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">${text}</span></span></td>`;
const meta = (text, attrs = '') => `<td data-part="meta" ${attrs}>${text}</td>`;
const button =
  '<td data-part="trailing" data-probe="trailing"><button type="button" class="os-button" data-variant="default" data-size="md">Run</button></td>';
const row = (id, cells) => `<tr id="${id}">${cells}</tr>`;
const LONG = 'Runs the full regression suite against every supported browser';
const BODY = `<table class="os-table" data-phone="list" aria-label="Saved"><tbody>
${row('truncate', title('Nightly regression') + meta('Daily', 'data-probe="first"') + meta(LONG, 'data-truncate="" data-probe="cut"') + meta('7d', 'data-align="end" data-probe="end"') + button)}
${row('shared', title('Nightly regression') + meta('Daily', 'data-probe="first"') + meta(LONG, 'data-probe="cut"') + meta('7d', 'data-align="end" data-probe="end"') + button)}
${row('two', title('Nightly regression') + meta('Daily', 'data-probe="first"') + meta('2m 14s', 'data-align="end" data-probe="earlier"') + '<td data-part="trailing">SK</td>' + meta('Just now', 'data-align="end" data-probe="end"'))}
${row('noEnd', title('Nightly regression') + meta('Daily', 'data-probe="first"') + meta(LONG, 'data-truncate="" data-probe="cut"') + button)}
</tbody></table>`;

let browser;
let page;
before(async () => {
  browser = await launch();
  page = await open(browser, BODY, { width: 390, touch: true });
});
after(() => browser?.close());

const box = (selector) => page.locator(selector).first().boundingBox();

/** The end cell's box and where its text starts and ends, and whether its text fits the box. */
const endCell = (id) =>
  page.locator(`#${id} [data-probe="end"]`).evaluate((cell) => {
    const range = globalThis.document.createRange();
    range.selectNodeContents(cell);
    const text = range.getBoundingClientRect();
    const r = cell.getBoundingClientRect();
    return {
      x: r.x,
      right: r.right,
      textX: text.x,
      textRight: text.right,
      fits: cell.scrollWidth <= cell.clientWidth,
    };
  });

for (const id of ['truncate', 'shared']) {
  test(`${id}: the end meta cell keeps its text whole, at the end of the second line, 8px after the cell before it`, async () => {
    const [first, cut, end, trailing] = await Promise.all([
      box(`#${id} [data-probe="first"]`),
      box(`#${id} [data-probe="cut"]`),
      endCell(id),
      box(`#${id} [data-probe="trailing"]`),
    ]);
    assert.ok(end.fits, 'the end text fits its cell');
    assert.ok(Math.abs(end.right - trailing.x) <= 0.5, `${end.right} vs ${trailing.x}`);
    assert.ok(first.x + first.width <= cut.x + 0.5, `${first.x + first.width} vs ${cut.x}`);
    assert.ok(
      cut.x + cut.width <= end.x + 0.5,
      `cut ends at ${cut.x + cut.width}, end starts at ${end.x}`,
    );
    assert.ok(
      Math.abs(end.textX - (cut.x + cut.width) - 8) <= 0.5,
      `${end.textX - (cut.x + cut.width)}px between the cut cell and the end text`,
    );
  });
}

test('of two end meta cells the last sits at the end and the one before it joins the cells at the start', async () => {
  const [first, earlier, end, line] = await Promise.all([
    box('#two [data-probe="first"]'),
    box('#two [data-probe="earlier"]'),
    endCell('two'),
    box('#two'),
  ]);
  assert.ok(end.fits, 'the end text fits its cell');
  assert.ok(end.right > line.x + line.width - 16, `${end.right} in ${line.x + line.width}`);
  assert.ok(Math.abs(earlier.x - (first.x + first.width)) <= 0.5, 'it follows the cell before it');
  assert.ok(
    earlier.x + earlier.width < end.textX,
    `ends at ${earlier.x + earlier.width}, the end text starts at ${end.textX}`,
  );
  const dot = await page
    .locator('#two [data-probe="earlier"]')
    .evaluate((cell) => globalThis.getComputedStyle(cell, '::before').content);
  assert.equal(dot, '"·"');
});

test('a row without an end cell still gives the truncate cell the line up to the trailing cell', async () => {
  const [cut, trailing] = await Promise.all([
    box('#noEnd [data-probe="cut"]'),
    box('#noEnd [data-probe="trailing"]'),
  ]);
  assert.ok(
    Math.abs(cut.x + cut.width - trailing.x) <= 0.5,
    `${cut.x + cut.width} vs ${trailing.x}`,
  );
});

/** A picture of the last 16px of the cut cell, with the given inline styles set on the probed cells. */
const tail = async (id, styles) => {
  const set = (on) =>
    page.evaluate(
      ([rowId, list, apply]) => {
        for (const [probe, prop, value] of list) {
          const cell = globalThis.document.querySelector(`#${rowId} [data-probe="${probe}"]`);
          cell?.style.setProperty(prop, apply ? value : '');
        }
      },
      [id, styles, on],
    );
  await set(true);
  const cut = await box(`#${id} [data-probe="cut"]`);
  const shot = await page.screenshot({
    clip: { x: cut.x + cut.width - 16, y: cut.y, width: 16, height: cut.height },
  });
  await set(false);
  return shot;
};

for (const id of ['truncate', 'shared', 'noEnd']) {
  test(`${id}: a cut meta cell ends in an ellipsis that no other cell paints over`, async () => {
    const shown = await tail(id, []);
    const alone = await tail(id, [
      ['end', 'visibility', 'hidden'],
      ['trailing', 'visibility', 'hidden'],
    ]);
    const clipped = await tail(id, [['cut', 'text-overflow', 'clip']]);
    assert.ok(shown.equals(alone), 'another cell paints over the end of the cut cell');
    assert.ok(!shown.equals(clipped), 'the cut cell paints no ellipsis');
  });
}
