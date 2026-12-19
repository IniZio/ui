import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MenuItem, Property, PropertyList } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// A list can widen its label column, and a plain value can be cut at one line or two.

const PUBLISHED = 'Dev Arora (GitHub Actions)';
const LONG =
  'Dev Arora (GitHub Actions) on behalf of the release rota and the nightly review queue';
const PATH = 'checkout-web/research/conversion-dashboard-2026-q4';
const render = (el) => renderToStaticMarkup(el);
const sidebar = (inner) => `<div style="width:248px">${inner}</div>`;
const list = (props, ...rows) => h(PropertyList, { 'aria-label': 'Details', ...props }, ...rows);
const row = (label, value, props) => h(Property, { label, ...props }, value);
const menu = h(MenuItem, null, 'Queued');
const styles = (html) => html.match(/\sstyle=/g)?.length ?? 0;
const sameMarkup = (html) => html.replace(/_R_[a-z0-9]+_/g, 'ID');

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const measure = async (html) => {
  const page = await open(browser, sidebar(html));
  const result = await page.evaluate(() => {
    const rect = (el) => el.getBoundingClientRect();
    const textTop = (el) => {
      const range = globalThis.document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects()[0].top;
    };
    const rows = [...globalThis.document.querySelectorAll('.os-property-list-row')];
    return rows.map((r) => {
      const dt = r.querySelector('dt');
      const dd = r.querySelector('dd');
      return {
        term: rect(dt).width,
        valueHeight: rect(dd).height,
        rowHeight: rect(r).height,
        scrollWidth: dd.scrollWidth,
        clientWidth: dd.clientWidth,
        title: dd.getAttribute('title'),
        termTop: textTop(dt),
        firstLineTop: textTop(dd),
        ellipsis: globalThis.getComputedStyle(dd).textOverflow,
        listOverflows: dd.closest('dl').scrollWidth > dd.closest('dl').clientWidth,
      };
    });
  });
  await page.context().close();
  return result;
};

test('a list with neither prop renders as it always did', () => {
  const html = render(list({}, row('Branch', 'main'), row('Kind', 'File')));
  assert.equal(
    sameMarkup(html),
    '<dl aria-label="Details" class="os-property-list"><div class="os-property-list-row" data-kind="plain"><dt class="os-property-list-term" id="ID">Branch</dt><dd class="os-property-list-value">main</dd></div><div class="os-property-list-row" data-kind="plain"><dt class="os-property-list-term" id="ID">Kind</dt><dd class="os-property-list-value">File</dd></div></dl>',
  );
  assert.equal(styles(html), 0, 'no element has a style attribute');
  assert.doesNotMatch(html, /title=|data-lines|data-label/);
});

test('labels wide: the label cell measures 84px, and a list without it 72px', async () => {
  const wideHtml = render(
    list({ labels: 'wide' }, row('Published by', PUBLISHED), row('Kind', 'File')),
  );
  const narrowHtml = render(list({}, row('Kind', 'File')));
  assert.equal(styles(wideHtml), 0, 'no element has a style attribute');
  assert.equal(styles(narrowHtml), 0, 'no element has a style attribute');
  assert.match(wideHtml, /^<dl [^>]*data-labels="wide"/);
  const [wide, narrow] = await Promise.all([measure(wideHtml), measure(narrowHtml)]);
  assert.deepEqual(
    wide.map((r) => r.term),
    [84, 84],
  );
  assert.equal(narrow[0].term, 72);
});

test('lines 1 cuts a long value to one line and keeps the whole text in its title', async () => {
  const [cut, short] = await Promise.all([
    measure(render(list({ labels: 'wide' }, row('Published by', LONG, { lines: 1 })))),
    measure(render(list({ labels: 'wide' }, row('Published by', 'Dev', { lines: 1 })))),
  ]);
  assert.equal(cut[0].valueHeight, short[0].valueHeight);
  assert.equal(cut[0].rowHeight, short[0].rowHeight);
  assert.ok(cut[0].scrollWidth > cut[0].clientWidth, 'the text is wider than its box');
  assert.equal(cut[0].ellipsis, 'ellipsis');
  assert.equal(cut[0].title, LONG);
  assert.equal(short[0].title, 'Dev');
});

test('lines 2 wraps a long path to two lines inside the list, with the label level with line one', async () => {
  const [two, one] = await Promise.all([
    measure(render(list({ labels: 'wide' }, row('Address', PATH, { lines: 2 })))),
    measure(render(list({ labels: 'wide' }, row('Address', 'main', { lines: 2 })))),
  ]);
  const lineHeight = two[0].valueHeight - one[0].valueHeight;
  assert.ok(lineHeight > 0 && lineHeight <= 19, `the second line adds ${lineHeight}px`);
  assert.equal(two[0].listOverflows, false);
  assert.ok(two[0].scrollWidth <= two[0].clientWidth, 'the path breaks inside its word');
  assert.ok(
    Math.abs(two[0].termTop - two[0].firstLineTop) <= 2,
    `${two[0].termTop} against ${two[0].firstLineTop}`,
  );
  assert.equal(two[0].title, PATH);
});

test('a value with a menu ignores lines', () => {
  const withLines = render(list({}, row('Status', 'Running', { menu, lines: 1 })));
  const without = render(list({}, row('Status', 'Running', { menu })));
  assert.equal(sameMarkup(withLines), sameMarkup(without));
  assert.doesNotMatch(withLines, /data-lines|title=/);
});

test('the plain HTML form gives the same label width and cut', async () => {
  const term = (label) => `<dt class="os-property-list-term">${label}</dt>`;
  const html = `<dl class="os-property-list" aria-label="Details" data-labels="wide"><div class="os-property-list-row" data-kind="plain" data-lines="1">${term('Published by')}<dd class="os-property-list-value" title="${LONG}">${LONG}</dd></div><div class="os-property-list-row" data-kind="plain" data-lines="2">${term('Address')}<dd class="os-property-list-value" title="${PATH}">${PATH}</dd></div><div class="os-property-list-row" data-kind="plain">${term('Kind')}<dd class="os-property-list-value">File</dd></div></dl>`;
  const [cut, wrapped, plain] = await measure(html);
  assert.equal(cut.term, 84);
  assert.equal(plain.term, 84);
  assert.equal(plain.valueHeight, 28);
  assert.equal(cut.valueHeight, 28);
  assert.ok(cut.scrollWidth > cut.clientWidth);
  assert.equal(cut.ellipsis, 'ellipsis');
  assert.ok(wrapped.valueHeight > 28 && wrapped.valueHeight <= 47);
  assert.ok(wrapped.scrollWidth <= wrapped.clientWidth);
  assert.ok(Math.abs(wrapped.termTop - wrapped.firstLineTop) <= 2);
});
