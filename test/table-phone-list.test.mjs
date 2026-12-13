import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const row = (cells) => `<tr>${cells}</tr>`;
const title = (text) =>
  `<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">${text}</span></span></td>`;
const meta = (text, attrs = '') => `<td data-part="meta" ${attrs}>${text}</td>`;
const trailing = '<td data-part="trailing" data-probe="trailing">12</td>';
const lead =
  '<td data-kind="mark" data-part="lead"><span class="os-status" data-tone="ok">ok</span></td>';
const actions =
  '<td data-kind="actions"><button type="button" class="os-icon-button" aria-label="More" data-size="sm">…</button></td>';
const LONG = 'a-very-long-branch-name-that-goes-on-and-on-past-the-edge-of-any-phone-screen';

/** Each table is one case; data-case names it for the probes. */
const TABLES = {
  links:
    row(title('<a class="os-hit" href="/a" data-probe="title-link">Deploy</a>') + meta('2h ago')) +
    row(
      title('Logs row') +
        meta('<a class="os-hit" href="/b" data-probe="meta-link">Logs</a>') +
        meta('2h ago'),
    ) +
    row(
      title('Retry row') +
        meta('2h ago') +
        '<td data-part="trailing"><button type="button" class="os-hit" data-probe="trailing-button">Retry</button></td>',
    ),
  bare:
    row(title('Plain row') + meta('#12') + trailing) +
    row(title('Second row') + meta('#13') + trailing),
  leadOnOneRow:
    row(lead + title('With lead') + meta('#12') + trailing + actions) +
    row(title('No lead') + meta('#13') + trailing),
  longMeta: row(title('Long meta') + meta(LONG) + meta('2h ago') + trailing),
  truncate: row(
    title('Truncated meta') +
      meta(LONG, 'data-truncate data-probe="cut"') +
      meta('2h ago', 'data-probe="whole"') +
      trailing,
  ),
};
const BODY = Object.entries(TABLES)
  .map(
    ([name, rows]) =>
      `<table class="os-table" data-phone="list" data-case="${name}"><tbody>${rows}</tbody></table>`,
  )
  .join('');

let browser;
const open = async (viewport, touch) => {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  await page.setContent(
    withStyles(
      `<html data-scheme="light"><head><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:40px 0">${BODY}</body></html>`,
      css,
    ),
  );
  return page;
};
let phone;
let desktop;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  phone = await open({ width: 390, height: 844 }, true);
  desktop = await open({ width: 1280, height: 900 }, false);
});
after(() => browser?.close());

/** Where a tap lands 21px above and below the centre of the element, and 21px either side of it. */
const tapArea = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const lands = (dx, dy) => {
      const hit = el.ownerDocument.elementFromPoint(x + dx, y + dy);
      return hit !== null && (hit === el || el.contains(hit));
    };
    return { up: lands(0, -21), down: lands(0, 21), left: lands(-21, 0), right: lands(21, 0) };
  });

const ALL = { up: true, down: true, left: true, right: true };

test('a product link or button in any list-row cell keeps its 44px tap area on a phone', async () => {
  for (const probe of ['title-link', 'meta-link', 'trailing-button'])
    assert.deepEqual(await tapArea(phone, `[data-probe="${probe}"]`), ALL, probe);
});

/** Insets of a table's title text, first meta and trailing cell from its row's edges. */
const insets = (page, name) =>
  page.locator(`[data-case="${name}"]`).evaluate((table) =>
    [...table.querySelectorAll('tbody > tr')].map((tr) => {
      const box = tr.getBoundingClientRect();
      const text = (el) => {
        const range = tr.ownerDocument.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect();
      };
      const titleText = tr.querySelector('.os-table-title-text');
      const firstMeta = tr.querySelector('td[data-part="meta"]');
      const end = tr.querySelector('td[data-part="trailing"]');
      return {
        title: Math.round(text(titleText).left - box.left),
        meta: Math.round(text(firstMeta).left - box.left),
        trailing: Math.round(box.right - text(end).right),
      };
    }),
  );

test('a list table with no lead and no actions starts at the pane padding and ends flush', async () => {
  assert.deepEqual(await insets(phone, 'bare'), [
    { title: 16, meta: 16, trailing: 16 },
    { title: 16, meta: 16, trailing: 16 },
  ]);
});

test('one row with a lead and actions keeps both columns for every row of its table', async () => {
  const [withLead, without] = await insets(phone, 'leadOnOneRow');
  assert.equal(withLead.title, 44, JSON.stringify(withLead));
  assert.deepEqual(without, withLead);
});

test('a phone meta line never widens the page, with or without a truncate cell', async () => {
  const widths = await phone.locator('html').evaluate((html) => ({
    page: html.scrollWidth,
    view: html.ownerDocument.defaultView.innerWidth,
  }));
  assert.ok(widths.page <= 390, JSON.stringify(widths));
  for (const name of ['longMeta', 'truncate']) {
    const [m] = await insets(phone, name);
    assert.equal(
      m.trailing,
      16,
      `${name}: the trailing cell stays at the row end, ${JSON.stringify(m)}`,
    );
  }
});

test('on a phone the truncate meta cell gives way and the others stay whole', async () => {
  const cut = await phone
    .locator('[data-probe="cut"]')
    .evaluate((el) => el.scrollWidth > el.clientWidth);
  const whole = await phone
    .locator('[data-probe="whole"]')
    .evaluate((el) => el.scrollWidth <= el.clientWidth);
  assert.ok(cut && whole, JSON.stringify({ cut, whole }));
});

test('truncate on a meta cell does not cut it where the table is a table', async () => {
  const m = await desktop
    .locator('[data-probe="cut"]')
    .evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  assert.ok(m.scroll <= m.client, JSON.stringify(m));
});
