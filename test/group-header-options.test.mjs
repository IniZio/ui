import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GroupHeader } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

// GroupHeader options: collapsible false leaves no toggle, note is muted text after the count that
// gives way before the name, surface plain has no fill and a hairline under it, and a row head with
// no toggle keeps the fine pointer's head height under a finger.

const html = (props) => renderToStaticMarkup(h(GroupHeader, { name: 'Checkout', ...props }));
const OPEN = { expanded: true, controls: 'rows' };

test('a collapsible head renders its toggle, and says nothing of collapsible', () => {
  const out = html(OPEN);
  assert.match(out, /<button[^>]*aria-expanded="true"[^>]*aria-controls="rows"/);
  assert.doesNotMatch(out, /data-collapsible/);
});

test('collapsible false renders no toggle and marks the head', () => {
  const out = html({ collapsible: false });
  assert.doesNotMatch(out, /<button|aria-expanded|aria-controls/);
  assert.match(out, /^<div class="os-group-header" data-collapsible="false">/);
});

test('a note follows the name and count in the label, and is left out when empty', () => {
  const out = html({ ...OPEN, count: 2, note: '2 need review' });
  assert.match(
    out,
    /<span class="os-group-header-count">2<\/span><span class="os-group-header-note">2 need review<\/span><\/span>/,
  );
  assert.doesNotMatch(html(OPEN), /os-group-header-note/);
});

test('surface plain renders data-surface, and band renders nothing', () => {
  assert.match(html({ ...OPEN, surface: 'plain' }), /data-surface="plain"/);
  assert.doesNotMatch(html({ ...OPEN, surface: 'band' }), /data-surface/);
  assert.doesNotMatch(html(OPEN), /data-surface/);
});

test('a row head that is not collapsible renders the same row and cell', () => {
  const out = renderToStaticMarkup(
    h(
      'table',
      null,
      h('tbody', null, h(GroupHeader, { as: 'row', colSpan: 3, name: 'A', collapsible: false })),
    ),
  );
  assert.match(
    out,
    /<tr class="os-group-header-row"><th class="os-group-header-cell" scope="rowgroup" colSpan="3"><div class="os-group-header" data-collapsible="false">/,
  );
  assert.doesNotMatch(out, /<button/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const NAME = '<span class="os-group-header-name">Checkout</span>';
const COUNT = '<span class="os-group-header-count">3</span>';
const toggle =
  '<span class="os-group-header-end"><button type="button" class="os-group-header-toggle" aria-label="Collapse Checkout" aria-expanded="true" aria-controls="r1"><svg class="os-icon" aria-hidden="true" data-glyph="chevron-down"><use href="#x"></use></svg></button></span>';
const band = (attrs, note, end = '') =>
  `<div class="os-group-header"${attrs}><span class="os-group-header-label">${NAME}${COUNT}${note ? `<span class="os-group-header-note">${note}</span>` : ''}</span>${end}</div>`;
const inRow = (attrs, end) =>
  `<table class="os-table" aria-label="Runs"><tbody><tr class="os-group-header-row"><th class="os-group-header-cell" scope="rowgroup" colspan="2">${band(attrs, '', end)}</th></tr><tr><td>Run</td><td>Passed</td></tr></tbody></table>`;

const NOTE = '2 need review and then a long second clause · 3 items';
const lineOf = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cs = globalThis.getComputedStyle(el);
      return {
        x: r.x,
        right: r.right,
        mid: r.y + r.height / 2,
        cut: el.scrollWidth > el.clientWidth,
        overflow: cs.textOverflow,
        color: cs.color,
        size: cs.fontSize,
        weight: cs.fontWeight,
      };
    });

test('the note sits on the name line, after the count, muted and small', async () => {
  const page = await open(
    browser,
    `<div style="width:600px">${band('', '2 need review · 3 items')}</div>`,
  );
  const [name, count, note] = await Promise.all([
    lineOf(page, '.os-group-header-name'),
    lineOf(page, '.os-group-header-count'),
    lineOf(page, '.os-group-header-note'),
  ]);
  assert.ok(Math.abs(note.mid - name.mid) <= 1, `${note.mid} vs ${name.mid}`);
  assert.ok(note.x >= count.right - 0.5, `${note.x} vs ${count.right}`);
  assert.equal(note.color, await token(page, 'muted', 'color'));
  assert.equal(note.size, '12px');
  assert.equal(note.weight, '400');
});

test('a long note is cut with an ellipsis while the name stays whole', async () => {
  const page = await open(browser, `<div style="width:260px">${band('', NOTE, toggle)}</div>`);
  const [name, note] = await Promise.all([
    lineOf(page, '.os-group-header-name'),
    lineOf(page, '.os-group-header-note'),
  ]);
  assert.equal(name.cut, false, 'the name is cut before the note');
  assert.equal(note.cut, true);
  assert.equal(note.overflow, 'ellipsis');
});

test('a name that cannot fit even with no note is cut', async () => {
  const page = await open(
    browser,
    `<div style="width:90px">${band('', NOTE).replace('Checkout', 'Checkout service and every repository behind it')}</div>`,
  );
  const name = await lineOf(page, '.os-group-header-name');
  assert.equal(name.cut, true);
  assert.equal(name.overflow, 'ellipsis');
});

test('plain has no fill, the name at the body weight, and a hairline under it', async () => {
  const page = await open(
    browser,
    `${band('', '', toggle)}${band(' data-surface="plain"', '', toggle)}`,
  );
  const [shaded, plain] = await Promise.all([
    style(page, '.os-group-header:nth-of-type(1)', ['backgroundColor', 'boxShadow']),
    style(page, '.os-group-header:nth-of-type(2)', ['backgroundColor', 'boxShadow']),
  ]);
  assert.notEqual(shaded.backgroundColor, 'rgba(0, 0, 0, 0)');
  assert.equal(plain.backgroundColor, 'rgba(0, 0, 0, 0)');
  const line = await token(page, 'line-row');
  assert.ok(plain.boxShadow.includes(line), plain.boxShadow);
  assert.match(plain.boxShadow, /0px -[\d.]+px 0px 0px inset/);
  const [bandName, plainName] = await Promise.all([
    style(page, '.os-group-header:nth-of-type(1) .os-group-header-name', ['fontWeight']),
    style(page, '.os-group-header:nth-of-type(2) .os-group-header-name', ['fontWeight']),
  ]);
  assert.equal(bandName.fontWeight, '480');
  assert.equal(plainName.fontWeight, '400');
});

test('a plain head that opens the first group of a table keeps its hairline', async () => {
  const page = await open(browser, inRow(' data-surface="plain"', toggle));
  const { boxShadow } = await style(page, '.os-group-header', ['boxShadow']);
  assert.ok(boxShadow.includes(await token(page, 'line-row')), boxShadow);
});

const heights = (page) =>
  page
    .locator('.os-group-header-cell')
    .first()
    .evaluate((cell) => ({
      cell: cell.getBoundingClientRect().height,
      band: cell.firstElementChild.getBoundingClientRect().height,
    }));

test('mouse: a row head is the head height with or without a toggle', async () => {
  const withToggle = await open(browser, inRow('', toggle));
  const without = await open(browser, inRow(' data-collapsible="false"', ''));
  assert.deepEqual(await heights(withToggle), { cell: 28, band: 28 });
  assert.deepEqual(await heights(without), { cell: 28, band: 28 });
});

test('finger: a row head without a toggle keeps the mouse head height, one with a toggle grows to 44', async () => {
  const withToggle = await open(browser, inRow('', toggle), { touch: true });
  const without = await open(browser, inRow(' data-collapsible="false"', ''), { touch: true });
  assert.deepEqual(await heights(withToggle), { cell: 44, band: 44 });
  assert.deepEqual(await heights(without), { cell: 28, band: 28 });
});

test('finger: a head without a toggle follows the density knob', async () => {
  const page = await open(browser, inRow(' data-collapsible="false"', ''), { touch: true });
  await page.addStyleTag({ content: '@layer os.tokens { :root { --k-density: 1; } }' });
  assert.deepEqual(await heights(page), { cell: 24, band: 24 });
});

test('finger: a non-collapsible head with actions keeps room for them', async () => {
  const actions =
    '<span class="os-group-header-end"><span class="os-group-header-actions"><button class="os-icon-button" type="button" aria-label="Add" data-size="sm"></button></span></span>';
  const page = await open(browser, inRow(' data-collapsible="false"', actions), { touch: true });
  assert.deepEqual(await heights(page), { cell: 44, band: 44 });
});
