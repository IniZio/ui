import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ListDetail } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// A list column with the chosen item's detail beside it. Each column scrolls on its own and the page does
// not. Below 900px wide it is one column: the detail with a back control when an item is open, else the list.

const rows = (n) =>
  Array.from({ length: n }, (_, i) => h('div', { key: i, style: { height: '30px' } }, `Row ${i}`));
const tall = h('div', { style: { height: '3000px' } }, 'Long body');

const FULL = {
  list: h('div', { id: 'rows' }, rows(60)),
  head: h('span', { id: 'title' }, 'Item'),
  back: h('a', { id: 'back', href: '#' }, 'Back'),
  children: tall,
  foot: h('button', { type: 'button', id: 'save' }, 'Save'),
  placeholder: h('p', { id: 'placeholder' }, 'Nothing chosen'),
  listLabel: 'Items',
  detailLabel: 'Item',
};

const markup = (props) =>
  renderToStaticMarkup(
    h(
      'div',
      { id: 'host', style: { height: '600px' } },
      h(ListDetail, { ...FULL, open: true, ...props }),
    ),
  );

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const page = async (props, width = 1280) => {
  const p = await open(browser, markup(props), { width });
  await p.addStyleTag({ content: 'body{margin:0}' });
  return p;
};

const box = (p, selector) =>
  p.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    };
  });
const display = (p, selector) =>
  p.locator(selector).evaluate((el) => globalThis.getComputedStyle(el).display);

test('the root carries data-open and data-empty only when they hold', () => {
  assert.match(markup({}), /<div class="os-list-detail" data-open="">/);
  assert.doesNotMatch(markup({ open: false }), /data-open/);
  assert.doesNotMatch(markup({}), /data-empty/);
  assert.match(markup({ list: undefined, empty: true, open: false }), /data-empty=""/);
});

test('listWidth is a custom property on the root, never an inline width on a child', () => {
  const html = markup({ listWidth: 320 });
  assert.match(html, /<div style="--os-list-detail-list:320px" class="os-list-detail"/);
  assert.doesNotMatch(html, /width:/);
});

test('the body is a tab stop, so a scrolling body takes the keyboard', () => {
  assert.match(markup({}), /<div class="os-list-detail-body" tabindex="0">/);
});

test('nothing chosen renders the placeholder and none of head, body and foot', () => {
  const html = markup({ open: false });
  assert.match(html, /id="placeholder"/);
  assert.doesNotMatch(html, /os-list-detail-(head|body|foot|back)/);
  assert.doesNotMatch(markup({}), /id="placeholder"/);
});

test('empty renders no list column', () => {
  const html = markup({ empty: true, open: false });
  assert.doesNotMatch(html, /os-list-detail-list/);
  assert.doesNotMatch(html, /id="rows"/);
});

test('1280px: the list column is 380px and the detail takes the rest', async () => {
  const p = await page({});
  const [list, detail, host] = await Promise.all([
    box(p, '.os-list-detail-list'),
    box(p, '.os-list-detail-detail'),
    box(p, '#host'),
  ]);
  assert.equal(list.width, 380);
  assert.equal(detail.left, 380);
  assert.equal(detail.width, host.width - 380);
  assert.equal(list.height, host.height);
  assert.equal(detail.height, host.height);
});

test('the list column ends in a hairline and is a labelled region', async () => {
  const p = await page({});
  const edge = await p.locator('.os-list-detail-list').evaluate((el) => {
    const cs = globalThis.getComputedStyle(el);
    return [cs.borderInlineEndWidth, cs.borderInlineEndStyle, cs.overflowY, cs.scrollbarWidth];
  });
  assert.deepEqual(edge, ['1px', 'solid', 'auto', 'thin']);
  assert.equal(await p.getByRole('region', { name: 'Items' }).count(), 1);
  assert.equal(await p.getByRole('region', { name: 'Item', exact: true }).count(), 1);
});

test('listWidth sets the first column', async () => {
  const p = await page({ listWidth: 320 });
  assert.equal((await box(p, '.os-list-detail-list')).width, 320);
  assert.equal((await box(p, '.os-list-detail-detail')).left, 320);
});

test('each column scrolls on its own and the page does not', async () => {
  const p = await page({});
  const state = () =>
    p.evaluate(() => {
      const list = globalThis.document.querySelector('.os-list-detail-list');
      const body = globalThis.document.querySelector('.os-list-detail-body');
      const doc = globalThis.document.scrollingElement;
      return {
        list: [list.scrollTop, list.scrollHeight > list.clientHeight],
        body: [body.scrollTop, body.scrollHeight > body.clientHeight],
        page: doc.scrollHeight - doc.clientHeight,
      };
    });
  assert.deepEqual(await state(), { list: [0, true], body: [0, true], page: 0 });
  await p.locator('.os-list-detail-list').evaluate((el) => el.scrollTo(0, 400));
  assert.deepEqual(await state(), { list: [400, true], body: [0, true], page: 0 });
  await p.locator('.os-list-detail-body').evaluate((el) => el.scrollTo(0, 700));
  assert.deepEqual(await state(), { list: [400, true], body: [700, true], page: 0 });
});

test('the head and the foot stay put while the body scrolls', async () => {
  const p = await page({});
  const before = await Promise.all([
    box(p, '.os-list-detail-head'),
    box(p, '.os-list-detail-foot'),
  ]);
  await p.locator('.os-list-detail-body').evaluate((el) => el.scrollTo(0, 700));
  const after = await Promise.all([box(p, '.os-list-detail-head'), box(p, '.os-list-detail-foot')]);
  assert.deepEqual(after, before);
  const [host, body] = await Promise.all([box(p, '#host'), box(p, '.os-list-detail-body')]);
  assert.equal(after[1].bottom, host.bottom);
  assert.equal(body.bottom, after[1].top);
  assert.equal(body.top, after[0].bottom);
});

test('the head is a 40px bar with the back control first, hidden from 900px', async () => {
  const p = await page({});
  assert.equal((await box(p, '.os-list-detail-head')).height, 40);
  const pad = await p.locator('.os-list-detail-head').evaluate((el) => {
    const cs = globalThis.getComputedStyle(el);
    return [cs.paddingLeft, cs.paddingRight, cs.columnGap, cs.borderBottomWidth];
  });
  assert.deepEqual(pad, ['16px', '10px', '8px', '1px']);
  assert.equal(
    await p.locator('.os-list-detail-head').evaluate((el) => el.firstElementChild.className),
    'os-list-detail-back',
  );
  assert.equal(await display(p, '.os-list-detail-back'), 'none');
});

test('the foot is at least 57px high and padded', async () => {
  const p = await page({});
  const foot = await p.locator('.os-list-detail-foot').evaluate((el) => {
    const cs = globalThis.getComputedStyle(el);
    return [el.getBoundingClientRect().height, cs.paddingTop, cs.paddingLeft, cs.borderTopWidth];
  });
  assert.deepEqual(foot, [57, '12px', '16px', '1px']);
});

test('at 899px with an item open only the detail shows, with the back control', async () => {
  const p = await page({}, 899);
  assert.equal(await display(p, '.os-list-detail-list'), 'none');
  const [detail, back] = await Promise.all([
    box(p, '.os-list-detail-detail'),
    box(p, '.os-list-detail-back'),
  ]);
  assert.equal(detail.width, 899);
  assert.ok(back.width > 0 && back.height > 0);
  const head = await box(p, '.os-list-detail-head');
  assert.equal(back.left - head.left, 16 - 8);
});

test('at 899px with nothing open only the list shows, full width and with no hairline', async () => {
  const p = await page({ open: false }, 899);
  assert.equal(await display(p, '.os-list-detail-detail'), 'none');
  assert.equal((await box(p, '.os-list-detail-list')).width, 899);
  assert.equal(
    await p
      .locator('.os-list-detail-list')
      .evaluate((el) => globalThis.getComputedStyle(el).borderInlineEndWidth),
    '0px',
  );
});

test('at 900px both columns show and the back control is hidden', async () => {
  const p = await page({}, 900);
  assert.equal((await box(p, '.os-list-detail-list')).width, 380);
  assert.equal((await box(p, '.os-list-detail-detail')).width, 520);
  assert.equal(await display(p, '.os-list-detail-back'), 'none');
  const idle = await page({ open: false }, 900);
  assert.equal((await box(idle, '.os-list-detail-list')).width, 380);
  assert.equal((await box(idle, '#placeholder')).width > 0, true);
});

test('below 640px the head pads 12px and 6px', async () => {
  const p = await page({}, 639);
  const pad = await p.locator('.os-list-detail-head').evaluate((el) => {
    const cs = globalThis.getComputedStyle(el);
    return [cs.paddingLeft, cs.paddingRight];
  });
  assert.deepEqual(pad, ['12px', '6px']);
});

test('below 640px the foot pads 12px at its sides', async () => {
  const p = await page({}, 639);
  const pad = await p.locator('.os-list-detail-foot').evaluate((el) => {
    const cs = globalThis.getComputedStyle(el);
    return [cs.paddingLeft, cs.paddingRight, cs.paddingTop];
  });
  assert.deepEqual(pad, ['12px', '12px', '12px']);
});

test('nothing chosen at 1280px shows the placeholder in the detail column in place of the head', async () => {
  const p = await page({ open: false });
  assert.equal(await p.locator('.os-list-detail-head').count(), 0);
  const [detail, holder] = await Promise.all([
    box(p, '.os-list-detail-detail'),
    box(p, '.os-list-detail-placeholder'),
  ]);
  assert.deepEqual(
    [holder.left, holder.top, holder.width, holder.height],
    [detail.left, detail.top, detail.width, detail.height],
  );
});

test('empty shows the placeholder alone, at full width, at every width', async () => {
  for (const width of [1280, 899, 390]) {
    const p = await page({ empty: true, open: false, list: undefined }, width);
    assert.equal(await p.locator('.os-list-detail-list').count(), 0);
    const [host, detail, holder] = await Promise.all([
      box(p, '#host'),
      box(p, '.os-list-detail-detail'),
      box(p, '#placeholder'),
    ]);
    assert.equal(detail.width, host.width, `detail at ${width}`);
    assert.ok(holder.width > 0, `placeholder at ${width}`);
  }
});

test('no foot leaves no empty band under the body', async () => {
  const p = await page({ foot: undefined });
  assert.equal(await p.locator('.os-list-detail-foot').count(), 0);
  const [detail, body] = await Promise.all([
    box(p, '.os-list-detail-detail'),
    box(p, '.os-list-detail-body'),
  ]);
  assert.equal(body.bottom, detail.bottom);
});

test('the detail is a size container', async () => {
  const p = await page({});
  assert.equal(
    await p
      .locator('.os-list-detail-detail')
      .evaluate((el) => globalThis.getComputedStyle(el).containerType),
    'inline-size',
  );
});
