import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TableCell } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// A line cell of a phone list row starts at the title's left edge, or with lineStart row at the row's
// left edge, under a wide lead cell. From 640px wide it is an ordinary cell either way.

const cell = (props) =>
  renderToStaticMarkup(
    h('table', null, h('tbody', null, h('tr', null, h(TableCell, { part: 'line', ...props })))),
  );

test('lineStart row renders data-line-start on the cell', () => {
  assert.match(cell({ lineStart: 'row' }), /<td data-part="line" data-line-start="row">/);
});

test('the default and lineStart title render no attribute', () => {
  assert.doesNotMatch(cell({}), /data-line-start/);
  assert.doesNotMatch(cell({ lineStart: 'title' }), /data-line-start/);
});

const LONG =
  'Failed at step 4 of 6, migrate exited with code 1 on db-eu-02.internal after three retries. '
    .repeat(2)
    .slice(0, 200);
const LEAD =
  '<td data-part="lead"><span style="display:block;width:44px;height:20px;background:#888"></span></td>';
const title = (text) =>
  `<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">${text}</span></span></td>`;
const meta = (text) => `<td data-part="meta" data-kind="muted">${text}</td>`;
const line = (attrs) => `<td data-part="line" ${attrs}>${LONG}</td>`;
const row = (id, cells) => `<tr id="${id}">${cells}</tr>`;
const BODY = `<table class="os-table" data-density="compact" data-phone="list" aria-label="Builds"><thead><tr><th scope="col">Build</th><th scope="col">Note</th></tr></thead><tbody>
${row('title-start', LEAD + title('Build 4812') + meta('main') + line('id="title-line"'))}
${row('row-start', LEAD + title('Build 4812') + meta('main') + line('id="row-line" data-line-start="row"'))}
${row('no-meta', LEAD + title('Build 4811') + line('id="bare-line" data-line-start="row"'))}
</tbody></table>`;
const NO_LEAD = `<table class="os-table" data-phone="list" aria-label="Builds"><tbody>${row('no-lead', title('Build 4810') + meta('main') + line('id="plain-line" data-line-start="row"'))}</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const phone = () => open(browser, BODY, { width: 390, touch: true });
const measure = (page, id) =>
  page.locator(`#${id}`).evaluate((tr) => {
    const rect = (el) => el.getBoundingClientRect();
    const cs = globalThis.getComputedStyle(tr);
    const lineCell = tr.querySelector('[data-part="line"]');
    const metaCell = tr.querySelector('[data-part="meta"]');
    return {
      rowLeft: rect(tr).left + Number.parseFloat(cs.paddingLeft),
      rowRight: rect(tr).right - Number.parseFloat(cs.paddingRight),
      rowHeight: rect(tr).height,
      lineLeft: rect(lineCell).left,
      lineRight: rect(lineCell).right,
      lineTop: rect(lineCell).top,
      lineHeight: rect(lineCell).height,
      titleLeft: rect(tr.querySelector('.os-table-title-text')).left,
      leadBottom: tr.querySelector('[data-part="lead"]')?.getBoundingClientRect().bottom,
      metaBottom: metaCell ? rect(metaCell).bottom : null,
    };
  });

test('phone: the default line starts at the title, beside the lead', async () => {
  const m = await measure(await phone(), 'title-start');
  assert.ok(Math.abs(m.lineLeft - m.titleLeft) <= 1, `${m.lineLeft} vs ${m.titleLeft}`);
  assert.ok(m.titleLeft > m.rowLeft + 40);
});

test('phone: a row start line starts at the row edge and ends where the default one does', async () => {
  const page = await phone();
  const [def, start] = await Promise.all([
    measure(page, 'title-start'),
    measure(page, 'row-start'),
  ]);
  assert.ok(
    Math.abs(start.lineLeft - start.rowLeft) <= 0.5,
    `${start.lineLeft} vs ${start.rowLeft}`,
  );
  assert.ok(Math.abs(start.lineRight - def.lineRight) <= 0.5);
  assert.ok(start.lineRight <= start.rowRight + 0.5);
});

test('phone: a row start line sits under the meta line and the lead, and gives its height back', async () => {
  const page = await phone();
  const [def, start] = await Promise.all([
    measure(page, 'title-start'),
    measure(page, 'row-start'),
  ]);
  assert.ok(start.lineTop >= start.metaBottom - 0.5, `${start.lineTop} vs ${start.metaBottom}`);
  assert.ok(start.lineTop >= start.leadBottom - 0.5, `${start.lineTop} vs ${start.leadBottom}`);
  assert.ok(start.lineHeight < def.lineHeight, `${start.lineHeight} vs ${def.lineHeight}`);
  assert.ok(start.rowHeight < def.rowHeight);
});

test('phone: with no meta cell a row start line sits right under the lead', async () => {
  const m = await measure(await phone(), 'no-meta');
  assert.ok(Math.abs(m.lineLeft - m.rowLeft) <= 0.5);
  assert.ok(m.lineTop >= m.leadBottom - 0.5, `${m.lineTop} vs ${m.leadBottom}`);
});

test('phone: in a table with no lead cell a row start line starts at the title as well', async () => {
  const m = await measure(await open(browser, NO_LEAD, { width: 390, touch: true }), 'no-lead');
  assert.ok(Math.abs(m.lineLeft - m.rowLeft) <= 0.5);
  assert.ok(Math.abs(m.lineLeft - m.titleLeft) <= 1);
});

test('1024px: a row start line is an ordinary cell in its column', async () => {
  const page = await open(browser, BODY, { width: 1024 });
  const m = await page.locator('#row-start').evaluate((tr) => {
    const lineCell = tr.querySelector('[data-part="line"]');
    return [
      globalThis.getComputedStyle(lineCell).display,
      lineCell.getBoundingClientRect().top === tr.querySelector('td').getBoundingClientRect().top,
    ];
  });
  assert.deepEqual(m, ['table-cell', true]);
});
