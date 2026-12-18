import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

// A phone list row whose trailing cell holds only text keeps that text on the first line, so the
// meta line runs to the row's end under it. A trailing control still centres on the row and the meta
// line stops before it.

const lead =
  '<td data-kind="mark" data-part="lead"><svg class="os-icon" aria-hidden="true" data-glyph="circle-dot"></svg></td>';
const title =
  '<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">Retry settlement batches</span></span></td>';
const LONG = 'retry-settlement-batches-on-timeout-across-every-region';
const meta = (text, attrs = '') => `<td data-part="meta" data-kind="muted" ${attrs}>${text}</td>`;
const trailing = (inner) => `<td data-part="trailing" data-kind="muted">${inner}</td>`;
const BUTTON = '<button type="button" class="os-button" data-size="sm">Run</button>';
const row = (id, cells) => `<tr id="${id}">${lead}${title}${cells}</tr>`;
const BODY = `<table class="os-table" data-density="compact" data-phone="list" aria-label="Runs"><tbody>
${row('text', meta(LONG, 'data-truncate=""') + trailing('9m'))}
${row('textEnd', meta(LONG, 'data-truncate=""') + meta('2h', 'data-align="end"') + trailing('9m'))}
${row('textEmptyLast', meta(LONG, 'data-truncate=""') + meta('') + trailing('9m'))}
${row('control', meta(LONG, 'data-truncate=""') + trailing(BUTTON))}
</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

/** The right edge of the row's content box, and the boxes of its last meta cell and trailing cell. */
const measure = (page, id) =>
  page.locator(`#${id}`).evaluate((tr) => {
    const box = (el) => el.getBoundingClientRect();
    const metas = [...tr.querySelectorAll('td[data-part="meta"]:not(:empty)')];
    const end = box(metas[metas.length - 1]);
    const trail = box(tr.querySelector('td[data-part="trailing"]'));
    const text = box(tr.querySelector('.os-table-title-text'));
    return {
      rowEnd: box(tr).right - Number.parseFloat(globalThis.getComputedStyle(tr).paddingRight),
      metaRight: end.right,
      metaTop: end.top,
      trailX: trail.x,
      trailTop: trail.top,
      trailBottom: trail.bottom,
      trailMid: (trail.top + trail.bottom) / 2,
      rowMid: (box(tr).top + box(tr).bottom) / 2,
      titleTop: text.top,
    };
  });

for (const touch of [false, true]) {
  const how = touch ? 'finger' : 'mouse';
  for (const id of ['text', 'textEnd', 'textEmptyLast']) {
    test(`${how}, ${id}: text in the trailing cell stays on the first line and the meta line runs to the row's end`, async () => {
      const page = await open(browser, BODY, { width: 390, touch });
      const m = await measure(page, id);
      assert.ok(
        Math.abs(m.metaRight - m.rowEnd) <= 0.5,
        `meta ends at ${m.metaRight}, row at ${m.rowEnd}`,
      );
      assert.ok(Math.abs(m.trailTop - m.titleTop) <= 1, `${m.trailTop} vs ${m.titleTop}`);
      assert.ok(m.trailBottom <= m.metaTop + 0.5, `${m.trailBottom} vs ${m.metaTop}`);
    });
  }
  test(`${how}: a control in the trailing cell centres on the row and the meta line stops before it`, async () => {
    const page = await open(browser, BODY, { width: 390, touch });
    const m = await measure(page, 'control');
    assert.ok(Math.abs(m.metaRight - m.trailX) <= 0.5, `${m.metaRight} vs ${m.trailX}`);
    assert.ok(Math.abs(m.trailMid - m.rowMid) <= 1, `${m.trailMid} vs ${m.rowMid}`);
  });
}
