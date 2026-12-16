import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Timeline, TimelineItem } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A ledger puts a time in a fixed gutter before each mark, and marks the one row still happening.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const item = (props, kids = 'Tests ran') => h(TimelineItem, { glyph: 'status-ok', ...props }, kids);
const list = (props, ...items) => renderToStaticMarkup(h(Timeline, props, ...items));

test('a start time renders in a gutter before the mark', () => {
  const out = list(
    { timePlacement: 'start' },
    item({ time: '17:31', dateTime: '2026-12-12T17:31:00Z' }),
  );
  const gutter = out.indexOf('os-timeline-time');
  assert.ok(gutter > 0 && gutter < out.indexOf('os-timeline-lead'));
  assert.match(
    out,
    /<time class="os-timeline-time" datetime="2026-12-12T17:31:00Z">17:31<\/time>/i,
  );
  assert.match(out, /data-time="start"/);
});

test('the layout is unchanged when the placement is not set', () => {
  const out = list({}, item({ time: '3m ago' }));
  assert.ok(out.indexOf('os-timeline-lead') < out.indexOf('os-timeline-time'));
  assert.doesNotMatch(out, /data-time/);
});

test('a live row is announced politely and marked live', () => {
  const out = list({}, item({ live: true }, 'Running tests'));
  assert.match(out, /aria-live="polite"/);
  assert.match(out, /data-live=""/);
});

test('a row that is not live carries no live attributes', () => {
  const out = list({}, item({}));
  assert.doesNotMatch(out, /aria-live|data-live/);
});

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 900, height: 700 } });
});
after(() => browser?.close());

const load = (body, scheme = 'light') =>
  page.setContent(
    withStyles(`<html data-scheme="${scheme}"><body style="margin:0">${body}</body></html>`, css),
  );

test('every gutter has the same width, so marks line up whatever the time', async () => {
  await load(
    list(
      { timePlacement: 'start' },
      item({ time: '9:05' }),
      item({ time: '17:31:45' }),
      item({}, 'No time here'),
    ),
  );
  const rects = await page.$$eval('.os-timeline-lead', (els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().left)),
  );
  assert.equal(new Set(rects).size, 1, rects.join(','));
  const nums = await page.$eval(
    '.os-timeline-time',
    (el) => globalThis.getComputedStyle(el).fontVariantNumeric,
  );
  assert.match(nums, /tabular-nums/);
});

test('a live mark pulses, and holds still under reduced motion', async () => {
  const markup = list({ timePlacement: 'start' }, item({ time: 'now', live: true }, 'Working'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await load(markup);
  const name = () =>
    page.$eval('.os-timeline-lead', (el) => globalThis.getComputedStyle(el).animationName);
  assert.notEqual(await name(), 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await name(), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});
