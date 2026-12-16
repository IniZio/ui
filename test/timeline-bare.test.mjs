import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Timeline, TimelineItem } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A ledger of plain events has no marks: a time gutter, one hairline rule and text. A row can also
// carry a small slot at its end, such as a link.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const list = (props, ...items) => renderToStaticMarkup(h(Timeline, props, ...items));

test('an item with neither avatar nor glyph draws no lead and no disc', () => {
  const out = list({}, h(TimelineItem, { time: '17:20' }, 'Ken started the task.'));
  assert.doesNotMatch(out, /os-timeline-lead|os-timeline-glyph/);
  assert.match(out, /data-bare=""/);
});

test('an item with a mark keeps its lead and is not bare', () => {
  const out = list({}, h(TimelineItem, { glyph: 'status-ok', time: '17:20' }, 'Ran.'));
  assert.match(out, /os-timeline-lead/);
  assert.doesNotMatch(out, /data-bare/);
});

test('the end slot renders after the text and the time', () => {
  const out = list(
    {},
    h(TimelineItem, { time: '17:20', end: h('a', { href: '#log' }, 'Log') }, 'Setup ran.'),
  );
  assert.match(out, /<span class="os-timeline-end"><a href="#log">Log<\/a><\/span>/);
  assert.ok(out.indexOf('os-timeline-text') < out.indexOf('os-timeline-time'));
  assert.ok(out.indexOf('os-timeline-time') < out.indexOf('os-timeline-end'));
});

test('an item with no end draws no end slot', () => {
  assert.doesNotMatch(list({}, h(TimelineItem, {}, 'Plain.')), /os-timeline-end|data-end/);
});

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 900, height: 700 } });
});
after(() => browser?.close());

const ledger = (density) =>
  list(
    { timePlacement: 'start', density },
    h(TimelineItem, { time: '17:20' }, 'Ken started the task from a prompt.'),
    h(
      TimelineItem,
      { time: '17:21', end: h('a', { href: '#log' }, 'Log') },
      'Setup ran make setup in 23s.',
    ),
    h(TimelineItem, { time: '17:24' }, 'Pushed the branch.'),
  );
const load = (body) =>
  page.setContent(withStyles('<html><body style="margin:0">' + body + '</body></html>', css));

test('a compact bare row is 28px high', async () => {
  await load(ledger('compact'));
  const heights = await page.$$eval('.os-timeline-item', (els) =>
    els.map((el) => el.getBoundingClientRect().height),
  );
  assert.deepEqual(heights, [28, 28, 28]);
});

test('the rail is one hairline between the gutter and the text, unbroken across rows', async () => {
  await load(ledger('compact'));
  const m = await page.$$eval('.os-timeline-item', (els) =>
    els.map((el) => {
      const rail = globalThis.getComputedStyle(el, '::before');
      const box = el.getBoundingClientRect();
      const time = el.querySelector('.os-timeline-time').getBoundingClientRect();
      const text = el.querySelector('.os-timeline-text').getBoundingClientRect();
      return {
        content: rail.content,
        width: parseFloat(rail.width),
        x: box.left + parseFloat(rail.left),
        top: parseFloat(rail.top),
        bottom: parseFloat(rail.bottom),
        timeRight: time.left + 56,
        textLeft: text.left,
      };
    }),
  );
  for (const r of m) {
    assert.notEqual(r.content, 'none');
    assert.equal(r.width, 1);
    assert.ok(r.x >= r.timeRight && r.x < r.textLeft, JSON.stringify(r));
  }
  assert.equal(new Set(m.map((r) => Math.round(r.x))).size, 1);
  assert.equal(m[1].top, 0);
  assert.equal(m[1].bottom, 0);
});

test('the end slot sits on the first line at the end edge and does not wrap', async () => {
  await load(ledger('compact'));
  const m = await page.$eval('.os-timeline-item:nth-child(2)', (el) => {
    const box = el.getBoundingClientRect();
    const end = el.querySelector('.os-timeline-end').getBoundingClientRect();
    const text = el.querySelector('.os-timeline-text').getBoundingClientRect();
    return {
      right: box.right,
      endRight: end.right,
      endTop: end.top,
      textTop: text.top,
      textRight: text.right,
      endLeft: end.left,
    };
  });
  assert.equal(m.endRight, m.right);
  assert.ok(Math.abs(m.endTop - m.textTop) < 6, JSON.stringify(m));
  assert.ok(m.endLeft >= m.textRight, JSON.stringify(m));
});
