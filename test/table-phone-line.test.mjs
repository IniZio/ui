import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TableCell } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// A line cell of a phone list row takes a full line under the meta line, from the title's left edge
// to the row's end, and is an ordinary cell from 640px wide.

test('part="line" renders data-part on the cell', () => {
  assert.match(
    renderToStaticMarkup(
      h('table', null, h('tbody', null, h('tr', null, h(TableCell, { part: 'line' })))),
    ),
    /<td data-part="line">/,
  );
});

const LONG =
  'Failed at step 4 of 6, migrate exited with code 1 on db-eu-02.internal after three retries. '
    .repeat(2)
    .slice(0, 200);
const title = (text) =>
  `<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">${text}</span></span></td>`;
const meta = (text) => `<td data-part="meta" data-kind="muted">${text}</td>`;
const line = (inner, attrs = '') => `<td data-part="line" ${attrs}>${inner}</td>`;
const BUTTON = '<button type="button" class="os-button" data-size="sm">Retry</button>';
const row = (id, cells) => `<tr id="${id}">${cells}</tr>`;
const BODY = `<table class="os-table" data-density="compact" data-phone="list" aria-label="Builds"><thead><tr><th scope="col">Build</th><th scope="col">Branch</th><th scope="col">Age</th><th scope="col">Note</th></tr></thead><tbody>
${row('long', title('Build 4812') + meta('main') + meta('3m ago') + line(LONG, 'id="long-line"'))}
${row('stack', title('Build 4811') + meta('main') + line('First note', 'id="first"') + line('Second note', 'id="second"'))}
${row('bare', title('Build 4810') + line('Cancelled before step 2', 'id="bare-line"'))}
${row('kinds', title('Build 4809') + meta('main') + line('Muted note', 'data-kind="muted" id="muted-line"') + line('Body note', 'id="body-line"'))}
${row('control', title('Build 4808') + meta('main') + line(BUTTON, 'id="control-line"'))}
${row('unbroken', title('Build 4807') + meta('main') + line('a'.repeat(160), 'id="unbroken-line"'))}
</tbody></table><button type="button" class="os-button" data-size="sm" id="outside">Retry</button>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const box = (page, selector) => page.locator(selector).first().boundingBox();
const phone = () => open(browser, BODY, { width: 390, touch: true });

test('phone: the line cell sits at or below the meta line and starts at the title', async () => {
  const page = await phone();
  const [metaCell, lineCell, titleText] = await Promise.all([
    box(page, '#long td[data-part="meta"]:nth-of-type(3)'),
    box(page, '#long-line'),
    box(page, '#long .os-table-title-text'),
  ]);
  assert.ok(
    lineCell.y >= metaCell.y + metaCell.height - 0.5,
    `${lineCell.y} vs ${metaCell.y + metaCell.height}`,
  );
  assert.ok(Math.abs(lineCell.x - titleText.x) <= 1, `${lineCell.x} vs ${titleText.x}`);
});

test('phone: a 200 character note wraps, ends at the row padding and widens nothing', async () => {
  const page = await phone();
  const m = await page.locator('#long').evaluate((tr) => {
    const cell = tr.querySelector('#long-line');
    const rect = cell.getBoundingClientRect();
    const row = tr.getBoundingClientRect();
    const doc = globalThis.document.documentElement;
    return {
      lines: rect.height / Number.parseFloat(globalThis.getComputedStyle(cell).lineHeight),
      gap: row.right - Number.parseFloat(globalThis.getComputedStyle(tr).paddingRight) - rect.right,
      cellOverflow: cell.scrollWidth - cell.clientWidth,
      rowOverflow: tr.scrollWidth - tr.clientWidth,
      pageOverflow: doc.scrollWidth - doc.clientWidth,
    };
  });
  assert.ok(m.lines >= 2, `${m.lines} lines`);
  assert.ok(Math.abs(m.gap) <= 0.5, `gap ${m.gap}`);
  assert.deepEqual([m.cellOverflow, m.rowOverflow, m.pageOverflow], [0, 0, 0]);
});

test('phone: a word with no break opportunity breaks instead of widening the row', async () => {
  const page = await phone();
  const m = await page.locator('#unbroken').evaluate((tr) => ({
    cell:
      tr.querySelector('#unbroken-line').scrollWidth -
      tr.querySelector('#unbroken-line').clientWidth,
    row: tr.scrollWidth - tr.clientWidth,
  }));
  assert.deepEqual(m, { cell: 0, row: 0 });
});

test('phone: two line cells stack in source order', async () => {
  const page = await phone();
  const [first, second, metaCell] = await Promise.all([
    box(page, '#first'),
    box(page, '#second'),
    box(page, '#stack td[data-part="meta"]'),
  ]);
  assert.ok(first.y >= metaCell.y + metaCell.height - 0.5);
  assert.ok(second.y >= first.y + first.height - 0.5, `${second.y} vs ${first.y + first.height}`);
  assert.equal(second.x, first.x);
});

test('phone: with no meta cell the line sits directly under the title', async () => {
  const page = await phone();
  const [lineCell, titleText] = await Promise.all([
    box(page, '#bare-line'),
    box(page, '#bare .os-table-title-text'),
  ]);
  const gap = lineCell.y - (titleText.y + titleText.height);
  assert.ok(gap >= -0.5 && gap <= 4, `${gap}px under the title`);
});

test('phone: a muted line is small muted text like meta, any other is body text, and neither has a dot', async () => {
  const page = await phone();
  const read = (selector) =>
    page.locator(selector).evaluate((el) => {
      const cs = globalThis.getComputedStyle(el);
      return [cs.fontSize, cs.color, globalThis.getComputedStyle(el, '::before').content];
    });
  const [muted, body, metaCell, titleText] = await Promise.all([
    read('#muted-line'),
    read('#body-line'),
    read('#kinds td[data-part="meta"]'),
    read('#kinds .os-table-title-text'),
  ]);
  assert.deepEqual(muted.slice(0, 2), metaCell.slice(0, 2));
  assert.equal(body[0], titleText[0]);
  assert.notEqual(body[0], muted[0]);
  assert.notEqual(body[1], muted[1]);
  for (const [, , content] of [muted, body])
    assert.ok(['none', 'normal'].includes(content), content);
});

test('phone: a control in a line cell keeps its own size', async () => {
  const page = await phone();
  const [inside, outside] = await Promise.all([
    box(page, '#control-line button'),
    box(page, '#outside'),
  ]);
  assert.deepEqual([inside.width, inside.height], [outside.width, outside.height]);
});

test('1024px: the line cell is an ordinary cell in its column', async () => {
  const page = await open(browser, BODY, { width: 1024 });
  const m = await page.locator('#long').evaluate((tr) => {
    const cell = tr.querySelector('#long-line');
    const head = tr.closest('table').querySelectorAll('thead th')[3];
    return {
      display: globalThis.getComputedStyle(cell).display,
      sameTop:
        cell.getBoundingClientRect().top === tr.querySelector('td').getBoundingClientRect().top,
      inColumn: cell.getBoundingClientRect().left === head.getBoundingClientRect().left,
    };
  });
  assert.deepEqual(m, { display: 'table-cell', sameTop: true, inColumn: true });
});

const TRUNCATING = (cols) =>
  `<table class="os-table" data-phone="list" aria-label="Builds">${cols}<thead><tr><th scope="col">Build</th><th scope="col">Note</th></tr></thead><tbody>${row('cut', title('Build 4812') + line(LONG, 'id="cut-line" data-truncate=""'))}</tbody></table>`;

for (const [name, cols] of [
  ['with column widths', '<colgroup><col width="120"><col width="300"></colgroup>'],
  ['without column widths', ''],
]) {
  test(`phone, ${name}: a line cell with truncate still wraps over the full width`, async () => {
    const page = await open(browser, TRUNCATING(cols), { width: 390, touch: true });
    const m = await page.locator('#cut-line').evaluate((cell) => {
      const rect = cell.getBoundingClientRect();
      const lineHeight = Number.parseFloat(globalThis.getComputedStyle(cell).lineHeight);
      return {
        width: rect.width,
        left: rect.left,
        overflow: cell.scrollWidth - cell.clientWidth,
        lines: rect.height / lineHeight,
        title: cell.parentElement.querySelector('.os-table-title-text').getBoundingClientRect()
          .left,
      };
    });
    assert.ok(m.width > 300, `width ${m.width} runs from the title to the row's end`);
    assert.ok(Math.abs(m.left - m.title) <= 1);
    assert.ok(m.overflow <= 0, `overflow ${m.overflow}`);
    assert.ok(m.lines >= 2, `${m.lines} lines`);
  });

  test(`1024px, ${name}: a line cell with truncate is cut with an ellipsis as before`, async () => {
    const page = await open(browser, TRUNCATING(cols), { width: 1024 });
    const cs = await page.locator('#cut-line').evaluate((cell) => {
      const s = globalThis.getComputedStyle(cell);
      return [s.display, s.overflow, s.textOverflow, s.whiteSpace];
    });
    assert.deepEqual(cs, ['table-cell', 'hidden', 'ellipsis', 'nowrap']);
  });
}
