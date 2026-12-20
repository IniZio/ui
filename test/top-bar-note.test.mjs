import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Breadcrumb, IconButton, TopBar } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

const NOTE = 'Waiting on the payment provider, 3 of 5 retries used, next attempt in 40 seconds';
const CURRENT = '#1505 Refund webhooks after a provider timeout';
const ITEMS = [
  { label: 'Runs', href: '#' },
  { label: 'Payments service', href: '#' },
];

const reactBar = renderToStaticMarkup(
  h(TopBar, {
    variant: 'pane',
    start: h(Breadcrumb, { items: ITEMS, current: CURRENT }),
    note: NOTE,
    end: [
      h(IconButton, { key: 'a', label: 'Rerun', icon: 'refresh' }),
      h(IconButton, { key: 'b', label: 'More', icon: 'dots' }),
    ],
  }),
);
const button = (label, glyph) =>
  `<button class="os-icon-button" type="button" aria-label="${label}" data-size="md"><svg class="os-icon" aria-hidden="true" data-glyph="${glyph}"><use href="/dist/icons.svg#${glyph}"></use></svg></button>`;
const htmlBar = `<header class="os-top-bar" data-variant="pane"><div class="os-top-bar-inner"><div class="os-top-bar-start"><nav class="os-breadcrumb" aria-label="Breadcrumb"><ol class="os-breadcrumb-list"><li class="os-breadcrumb-item"><a class="os-breadcrumb-link" href="#">Runs</a></li><li class="os-breadcrumb-item"><a class="os-breadcrumb-link" href="#">Payments service</a></li><li class="os-breadcrumb-item"><span class="os-breadcrumb-current" aria-current="page">${CURRENT}</span></li></ol></nav></div><div class="os-top-bar-end"><span class="os-top-bar-note">${NOTE}</span>${button('Rerun', 'refresh')}${button('More', 'dots')}</div></div></header>`;
const FORMS = { React: reactBar, 'plain HTML': htmlBar };

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const measure = (page) =>
  page.evaluate(() => {
    const q = (sel) => globalThis.document.querySelector(sel);
    const inner = q('.os-top-bar-inner');
    const note = q('.os-top-bar-note');
    const current = q('.os-breadcrumb-current');
    const bar = inner.getBoundingClientRect();
    const buttons = [...globalThis.document.querySelectorAll('.os-top-bar-end > button')].map((b) =>
      b.getBoundingClientRect(),
    );
    return {
      barOverflows: inner.scrollWidth > inner.clientWidth,
      noteWidth: note.getBoundingClientRect().width,
      noteCut: note.scrollWidth > note.clientWidth,
      noteEllipsis: globalThis.getComputedStyle(note).textOverflow,
      currentCut: current.scrollWidth > current.clientWidth,
      buttonWidths: buttons.map((b) => b.width),
      buttonsInside: buttons.every((b) => b.left >= bar.left && b.right <= bar.right + 0.01),
    };
  });

const at = async (markup, width, touch = false) => {
  const page = await open(browser, markup, { width, touch });
  const result = await measure(page);
  await page.context().close();
  return result;
};

for (const [form, markup] of Object.entries(FORMS)) {
  test(`${form}: with room the note shows whole and nothing is cut`, async () => {
    const got = await at(markup, 1400);
    assert.equal(got.noteCut, false);
    assert.equal(got.currentCut, false);
    assert.equal(got.barOverflows, false);
    assert.ok(got.noteWidth > 0);
  });

  test(`${form}: the note is cut with an ellipsis and the breadcrumb stays whole`, async () => {
    let seen = 0;
    for (let width = 1100; width >= 640; width -= 20) {
      const got = await at(markup, width);
      if (!got.noteCut) continue;
      seen += 1;
      assert.equal(got.noteEllipsis, 'ellipsis');
      assert.equal(got.currentCut, false, `the breadcrumb at ${width}`);
      assert.deepEqual(got.buttonWidths, [28, 28], `the buttons at ${width}`);
      assert.equal(got.buttonsInside, true);
      assert.equal(got.barOverflows, false);
    }
    assert.ok(seen > 3, 'the sweep met a cut note');
  });

  test(`${form}: the breadcrumb shrinks only once the note is gone`, async () => {
    let shrunk = 0;
    for (let width = 700; width >= 320; width -= 20) {
      const got = await at(markup, width);
      assert.deepEqual(got.buttonWidths, [28, 28], `the buttons at ${width}`);
      assert.equal(got.buttonsInside, true, `the buttons inside the bar at ${width}`);
      assert.equal(got.barOverflows, false, `the bar at ${width}`);
      if (got.currentCut) {
        shrunk += 1;
        assert.ok(got.noteWidth < 0.5, `the note is gone when the breadcrumb is cut at ${width}`);
      }
    }
    assert.ok(shrunk > 3, 'the sweep met a cut breadcrumb');
  });

  test(`${form}: on a phone the buttons stay inside the bar`, async () => {
    const got = await at(markup, 390, true);
    assert.equal(got.barOverflows, false);
    assert.equal(got.buttonsInside, true);
    assert.deepEqual(got.buttonWidths, [36, 36]);
    assert.ok(got.noteWidth < 0.5);
  });
}
