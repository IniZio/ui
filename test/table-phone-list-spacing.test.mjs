import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

/* global document, getComputedStyle -- read inside page.evaluate */

// A phone list row keeps its lines together and apart from the next row. The space above the first
// line and under the last is 8px at density 0 and 6px at the most compact density: --os-pad-list-row
// scales with --k-density the way the --os-h-* tokens do. The lines of one row sit 2px apart, always
// closer than the row's padding, so a date reads as part of the row above it. A one-line row keeps the
// 44px tap floor with its line centred; a taller row is its content plus padding.

const row = (id, cells) => `<tr id="${id}">${cells}</tr>`;
const title = (text, labels = '') =>
  `<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">${text}</span>${labels}</span></td>`;
const meta = (text) => `<td data-part="meta" data-kind="muted">${text}</td>`;
const lead =
  '<td data-kind="mark" data-part="lead"><span class="os-status" data-tone="ok" data-probe="lead">ok</span></td>';
const trailing = '<td data-part="trailing">12</td>';
const actions =
  '<td data-kind="actions"><button type="button" class="os-icon-button" aria-label="More" data-size="sm" data-probe="menu">…</button></td>';
const tag =
  '<span class="os-tag" data-hue="blue" title="perf"><i class="os-tag-dot" aria-hidden="true"></i><span class="os-tag-text">perf</span></span>';
const labels = `<span class="os-table-labels">${tag}</span>`;
const metas = meta('Merged') + meta('2h ago') + meta('3m 12s');
const LONG =
  'Fraud rules backtest across every merchant region, payment rail, currency pair and settlement window';
const rows = (prefix) =>
  row(prefix + 'one', lead + title('Retry') + trailing + actions) +
  row(prefix + 'two', lead + title('Retry settlement batches') + metas + trailing + actions) +
  row(
    prefix + 'three',
    lead + title('Retry settlement batches', labels) + metas + trailing + actions,
  ) +
  row(prefix + 'wraps', lead + title(LONG) + metas + trailing + actions);
const BODY = `<table class="os-table" data-phone="list" data-rows="lined" aria-label="Lined"><tbody>${rows('lined-')}</tbody></table>
<table class="os-table" data-phone="list" aria-label="Rounded"><tbody>${rows('plain-')}</tbody></table>`;

// The knob: 0 is the default and 1 is compact (28px rows, 24px heads). Past 1 the row holds its floor.
const DEFAULT = 0;
const COMPACT = 1;
const PAD = { [DEFAULT]: 8, [COMPACT]: 6 };
const GAP = 2;
const TAP = 44;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const pages = new Map();
const pageAt = async (touch, density) => {
  const key = `${touch}/${density}`;
  if (!pages.has(key)) {
    const page = await open(browser, BODY, { width: 390, touch });
    await page.addStyleTag({ content: `@layer os.tokens { :root { --k-density: ${density}; } }` });
    pages.set(key, page);
  }
  return pages.get(key);
};

/** Boxes of one row's parts, relative to the row's top edge. */
const measure = (page, id) =>
  page.evaluate((rowId) => {
    const tr = document.getElementById(rowId);
    tr.scrollIntoView({ block: 'center', behavior: 'instant' });
    const token = (prop, value) => {
      const probe = document.createElement('div');
      probe.style.cssText = `position:absolute;${prop}:${value}`;
      document.body.append(probe);
      const px = Number.parseFloat(
        getComputedStyle(probe)[prop.replace(/-./g, (m) => m[1].toUpperCase())],
      );
      probe.remove();
      return px;
    };
    const at = tr.getBoundingClientRect();
    const rel = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        top: r.top - at.top,
        bottom: r.bottom - at.top,
        left: r.left - at.left,
        right: r.right - at.left,
        height: r.height,
        mid: (r.top + r.bottom) / 2 - at.top,
      };
    };
    const menuEl = tr.querySelector('[data-probe="menu"]');
    const mb = menuEl.getBoundingClientRect();
    const reach = (dx, dy) => {
      let n = 0;
      while (n < 30) {
        const hit = document.elementFromPoint(
          mb.left + mb.width / 2 + dx * (n + 0.5),
          mb.top + mb.height / 2 + dy * (n + 0.5),
        );
        if (!hit || !menuEl.contains(hit)) break;
        n += 1;
      }
      return n;
    };
    const [up, down, left, right] = [reach(0, -1), reach(0, 1), reach(-1, 0), reach(1, 0)];
    const cx = mb.left + mb.width / 2 - at.left;
    const cy = mb.top + mb.height / 2 - at.top;
    const text = tr.querySelector('.os-table-title-text');
    return {
      row: rel(tr),
      rowPad: Number.parseFloat(getComputedStyle(tr).paddingTop),
      rowWidth: at.width,
      titleText: rel(text),
      lineHeight: Number.parseFloat(getComputedStyle(text).lineHeight),
      meta: rel(tr.querySelector('td[data-part="meta"]')),
      labels: rel(tr.querySelector('.os-table-labels')),
      lead: rel(tr.querySelector('[data-probe="lead"]')),
      trailing: rel(tr.querySelector('td[data-part="trailing"]')),
      actions: rel(tr.querySelector('td[data-kind="actions"]')),
      menu: rel(menuEl),
      tap: {
        top: cy - up,
        bottom: cy + down,
        left: cx - left,
        right: cx + right,
        height: up + down,
      },
      pad: token('padding-top', 'var(--os-pad-list-row)'),
      floor: token('height', 'max(var(--os-hit), var(--os-h-list-row))'),
    };
  }, id);

const near = (a, b, within, what) => assert.ok(Math.abs(a - b) <= within, `${what}: ${a} vs ${b}`);

/** The row is its content plus the padding, or the floor where that is taller, and the lines centre in it. */
const expectRow = (r, last, pad) => {
  const content = last.bottom - r.titleText.top;
  const height = Math.max(r.floor, 2 * pad + content);
  near(r.row.height, height, 0.5, 'row height');
  near(r.titleText.top, (height - content) / 2, 0.5, 'top padding');
  near(r.row.bottom - last.bottom, (height - content) / 2, 0.5, 'bottom padding');
  assert.ok(r.titleText.top >= pad - 0.5, `top padding ${r.titleText.top} under ${pad}`);
  assert.ok(r.row.bottom - last.bottom >= pad - 0.5, `bottom padding under ${pad}`);
  assert.ok(r.row.height >= TAP, `row ${r.row.height}`);
  assert.ok(pad > GAP);
  return height;
};

for (const table of ['lined', 'plain']) {
  for (const density of [DEFAULT, COMPACT]) {
    for (const touch of [true, false]) {
      describe(`${table} rows, density ${density}, ${touch ? 'finger' : 'mouse'}`, () => {
        const m = async (name) => measure(await pageAt(touch, density), `${table}-${name}`);
        const pad = PAD[density];

        test('the padding is 8px at 0 and 6px at the most compact density, on the row too', async () => {
          const r = await m('one');
          assert.equal(r.pad, pad);
          assert.equal(r.rowPad, pad);
        });

        test('one line: the line is centred in the tap floor, lead, trailing and menu on it', async () => {
          const r = await m('one');
          expectRow(r, r.titleText, pad);
          assert.equal(r.row.height, r.floor);
          near(r.titleText.top, r.row.bottom - r.titleText.bottom, 0.5, 'centred');
          near(r.lead.mid, r.titleText.mid, 1, 'lead on line one');
          near(r.trailing.mid, r.titleText.mid, 1, 'trailing on line one');
          near(r.menu.mid, r.titleText.mid, 1, 'menu on line one');
        });

        for (const name of ['two', 'wraps']) {
          test(`${name}: two lines ${GAP}px apart, padded and centred`, async () => {
            const r = await m(name);
            const first = r.titleText.top + r.lineHeight / 2;
            expectRow(r, r.meta, pad);
            near(r.meta.top - r.titleText.bottom, GAP, 0.5, 'gap between the lines');
            near(r.lead.mid, first, 1, 'lead on line one');
            near(r.trailing.mid, first, 1, 'trailing on line one');
            near(r.menu.mid, first, 1, 'menu on line one');
          });
        }

        if (density === COMPACT)
          test('two lines are content plus padding at the most compact density', async () => {
            const r = await m('two');
            near(
              r.row.height,
              2 * pad + r.titleText.height + GAP + r.meta.height,
              0.5,
              'two-line row',
            );
            near(r.titleText.top, pad, 0.5, 'top padding');
          });

        test('three lines: the labels line follows the same gap and padding', async () => {
          const r = await m('three');
          expectRow(r, r.labels, pad);
          near(r.meta.top - r.titleText.bottom, GAP, 0.5, 'title to meta');
          near(r.labels.top - r.meta.bottom, GAP, 0.5, 'meta to labels');
          near(r.lead.mid, r.titleText.top + r.lineHeight / 2, 1, 'lead on line one');
        });

        if (touch)
          test('the row menu takes a 44px tap box that lies inside the row', async () => {
            for (const name of ['one', 'two', 'three']) {
              const { tap, menu, rowWidth, row } = await m(name);
              const reach = `${name}: tap box ${JSON.stringify(tap)} of a ${row.height}px row`;
              assert.ok(tap.height >= TAP, reach);
              assert.ok(
                tap.top >= Math.min(0, menu.top) - 1 && tap.bottom <= row.height + 1,
                reach,
              );
              assert.ok(tap.left >= 0 && tap.right <= rowWidth, reach);
            }
          });

        test('the row menu does not grow the row', async () => {
          for (const [name, last] of [
            ['one', 'titleText'],
            ['two', 'meta'],
            ['three', 'labels'],
          ]) {
            const r = await m(name);
            expectRow(r, r[last], pad);
            assert.ok(r.menu.left >= 0 && r.menu.right <= r.rowWidth, name);
          }
        });
      });
    }
  }
}

test('a date sits nearer its own title than the next row title', async () => {
  const page = await pageAt(true, COMPACT);
  const [a, b] = await Promise.all([measure(page, 'lined-two'), measure(page, 'lined-wraps')]);
  const own = a.meta.top - a.titleText.bottom;
  const toNext = a.row.height - a.meta.bottom + b.titleText.top;
  assert.ok(toNext >= own * 6, `${toNext} vs ${own}`);
});

test('a row stays at least 44px and its padding at least 6px at any density past compact', async () => {
  for (const density of [2, 5]) {
    for (const touch of [true, false]) {
      const page = await pageAt(touch, density);
      for (const name of ['one', 'two', 'three']) {
        const r = await measure(page, `lined-${name}`);
        assert.ok(r.row.height >= TAP, `density ${density} ${name}: ${r.row.height}`);
        assert.ok(
          r.titleText.top >= PAD[COMPACT],
          `density ${density} ${name}: top ${r.titleText.top}`,
        );
      }
      assert.equal((await measure(page, 'lined-one')).pad, PAD[COMPACT]);
    }
  }
});
