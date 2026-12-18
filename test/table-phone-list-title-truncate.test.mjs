import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

// In a phone list row a title cell with truncate is one line that ends in an ellipsis, wherever its
// labels go. A title cell without truncate keeps two lines at most.

const LONG =
  'Fraud rules backtest across every merchant region, payment rail, currency pair and settlement window';
const LABELS =
  '<span class="os-table-labels"><span class="os-tag" data-hue="teal">finance</span></span>';
const titled = (attrs, labels = '', placement = '') =>
  `<td data-part="title"${attrs}><span class="os-table-title"${placement}><span class="os-table-title-text">${LONG}</span>${labels}</span></td>`;
const meta = '<td data-part="meta" data-kind="muted">Merged</td>';
const row = (id, title) => `<tr id="${id}">${title}${meta}</tr>`;
const BODY = `<table class="os-table" data-phone="list" aria-label="Runs"><tbody>
${row('wraps', titled(''))}
${row('cut', titled(' data-truncate=""'))}
${row('cutBelow', titled(' data-truncate=""', LABELS))}
${row('cutInline', titled(' data-truncate=""', LABELS, ' data-labels="inline"'))}
${row('plainWraps', `<td data-part="title">${LONG}</td>`)}
${row('plainCut', `<td data-part="title" data-truncate="">${LONG}</td>`)}
</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const read = (page, id) =>
  page.locator(`#${id}`).evaluate((tr) => {
    const text =
      tr.querySelector('.os-table-title-text') ?? tr.querySelector('td[data-part="title"]');
    const labels = tr.querySelector('.os-table-labels');
    const cs = globalThis.getComputedStyle(text);
    const r = text.getBoundingClientRect();
    const l = labels?.getBoundingClientRect();
    return {
      height: r.height,
      width: r.width,
      line: Number.parseFloat(cs.lineHeight),
      cut: text.scrollWidth > text.clientWidth,
      overflow: cs.textOverflow,
      titleMid: r.top + r.height / 2,
      titleBottom: r.bottom,
      labelsTop: l?.top,
      labelsMid: l ? l.top + l.height / 2 : undefined,
    };
  });

for (const touch of [false, true]) {
  const how = touch ? 'finger' : 'mouse';
  test(`${how}: a truncate title is one line with an ellipsis, a title without truncate two lines`, async () => {
    const page = await open(browser, BODY, { width: 390, touch });
    for (const id of ['cut', 'cutBelow', 'cutInline', 'plainCut']) {
      const t = await read(page, id);
      assert.equal(t.height, t.line, `${id}: ${t.height}px tall`);
      assert.ok(t.width > 100, `${id}: ${t.width}px wide`);
      assert.equal(t.cut, true, id);
      assert.equal(t.overflow, 'ellipsis', id);
    }
    for (const id of ['wraps', 'plainWraps']) {
      const t = await read(page, id);
      assert.equal(t.height, t.line * 2, `${id}: ${t.height}px tall`);
    }
  });
  test(`${how}: a truncate title keeps its labels where labelsPlacement puts them`, async () => {
    const page = await open(browser, BODY, { width: 390, touch });
    const below = await read(page, 'cutBelow');
    const inline = await read(page, 'cutInline');
    assert.ok(below.labelsTop >= below.titleBottom, `${below.labelsTop} vs ${below.titleBottom}`);
    assert.ok(
      Math.abs(inline.labelsMid - inline.titleMid) <= 1,
      `${inline.labelsMid} vs ${inline.titleMid}`,
    );
  });
}
