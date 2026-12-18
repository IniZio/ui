import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Breadcrumb, Button, TopBar } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

const TITLE =
  'Rework the nightly export so that it streams in small checkpointed batches, retries each failed batch twice and parks the rest on a dead letter queue for the job owner to review';
const LONG = `${TITLE} ${TITLE}`.slice(0, 200);
const ITEMS = [
  { label: 'Tasks', href: '#tasks' },
  { label: 'shop-web', href: '#shop-web' },
];

const reactTrail = (current) => h(Breadcrumb, { items: ITEMS, current });
const htmlTrail = (current) =>
  `<nav class="os-breadcrumb" aria-label="Breadcrumb"><ol class="os-breadcrumb-list"><li class="os-breadcrumb-item"><a class="os-breadcrumb-link" href="#tasks">Tasks</a></li><li class="os-breadcrumb-item"><a class="os-breadcrumb-link" href="#shop-web">shop-web</a></li><li class="os-breadcrumb-item"><span class="os-breadcrumb-current" aria-current="page">${current}</span></li></ol></nav>`;
const htmlBar = (current) =>
  `<header class="os-top-bar" data-variant="pane"><div class="os-top-bar-inner"><div class="os-top-bar-start">${htmlTrail(current)}</div><div class="os-top-bar-end"><button class="os-button" type="button" data-variant="default" data-size="md">Rerun</button><button class="os-button" type="button" data-variant="primary" data-size="md">Approve</button></div></div></header>`;
const reactBar = (current) =>
  renderToStaticMarkup(
    h(TopBar, {
      variant: 'pane',
      start: reactTrail(current),
      end: [
        h(Button, { key: 'a' }, 'Rerun'),
        h(Button, { key: 'b', variant: 'primary' }, 'Approve'),
      ],
    }),
  );

const FORMS = {
  'React trail': { inside: false, markup: (c) => renderToStaticMarkup(reactTrail(c)) },
  'plain HTML trail': { inside: false, markup: htmlTrail },
  'React trail in a top bar': { inside: true, markup: reactBar },
  'plain HTML trail in a top bar': { inside: true, markup: htmlBar },
};

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const measure = (page) =>
  page.locator('nav.os-breadcrumb').evaluate((nav) => {
    const list = nav.querySelector('ol');
    const items = [...nav.querySelectorAll('li')];
    const texts = items.map((li) => li.lastElementChild);
    const probe = globalThis.document.createElement('span');
    probe.style.cssText = 'position:absolute;width:8ch;visibility:hidden';
    items[2].append(probe);
    const eightChars = probe.getBoundingClientRect().width;
    probe.remove();
    return {
      text: texts.map((t) => t.getBoundingClientRect().width),
      cut: texts.map((t) => t.scrollWidth > t.clientWidth + 0.5),
      fits: texts.map((t) => t.scrollWidth <= t.clientWidth),
      ellipsis: texts.map((t) => globalThis.getComputedStyle(t).textOverflow),
      item: items.map((li) => li.getBoundingClientRect().width),
      separator: items.slice(1).map((li) => globalThis.getComputedStyle(li, '::before').width),
      listWidth: list.getBoundingClientRect().width,
      listHeight: list.getBoundingClientRect().height,
      overflows: list.scrollWidth > list.clientWidth + 0.5,
      eightChars,
    };
  });

const at = async (form, current, width) => {
  const { inside, markup } = FORMS[form];
  const box = `<div style="width:${width}px">${markup(current)}</div>`;
  const page = await open(browser, box);
  const result = await measure(page);
  await page.context().close();
  return { ...result, inside };
};

const close = (a, b, message) => assert.ok(Math.abs(a - b) <= 0.5, `${message}: ${a} against ${b}`);

for (const form of Object.keys(FORMS)) {
  const wide = form.includes('top bar') ? 1400 : 1000;
  const roomy = form.includes('top bar') ? 900 : 600;
  const tight = form.includes('top bar') ? 340 : 160;

  test(`${form}: with some room short, the current page is cut and earlier items keep their words`, async () => {
    const natural = await at(form, 'x', wide);
    for (const width of [roomy, roomy - 150]) {
      const got = await at(form, TITLE, width);
      assert.equal(got.text[0], natural.text[0], `Tasks at ${width}`);
      assert.equal(got.text[1], natural.text[1], `shop-web at ${width}`);
      assert.deepEqual(got.cut, [false, false, true]);
      assert.equal(got.ellipsis[2], 'ellipsis');
      assert.equal(got.overflows, false);
      assert.equal(got.listHeight, natural.listHeight);
      assert.deepEqual(got.separator, natural.separator);
      assert.ok(got.item[2] >= got.eightChars - 0.5, 'the current page keeps its floor');
    }
  });

  test(`${form}: with room for the floor only, the current page sits at 8 characters and earlier items are cut`, async () => {
    const natural = await at(form, 'x', wide);
    const got = await at(form, TITLE, tight);
    close(got.item[2], got.eightChars, 'the current page sits at its floor');
    assert.ok(got.cut[0] && got.cut[1], 'both ancestors are cut');
    assert.ok(got.text[0] < natural.text[0] && got.text[1] < natural.text[1]);
    assert.equal(got.overflows, false);
    assert.equal(got.listHeight, natural.listHeight);
    assert.deepEqual(got.separator, natural.separator);
  });

  if (form.includes('top bar')) {
    test(`${form}: earlier items lose no sub-pixel while the current page is above its floor`, async () => {
      const natural = await at(form, 'x', 3000);
      const lossy = [];
      for (let width = 500; width <= 1400; width += 37) {
        const got = await at(form, LONG, width);
        assert.ok(got.item[2] > got.eightChars, `the current page is above its floor at ${width}`);
        const lost = [0, 1].some((i) => got.text[i] !== natural.text[i] || !got.fits[i]);
        if (lost)
          lossy.push(`${width}: ${got.text.slice(0, 2)} against ${natural.text.slice(0, 2)}`);
      }
      assert.deepEqual(lossy, []);
    });
  }

  test(`${form}: a short trail with room is unchanged`, async () => {
    const natural = await at(form, 'Overview', wide);
    const got = await at(form, 'Overview', roomy);
    assert.deepEqual(got.cut, [false, false, false]);
    assert.deepEqual(got.text, natural.text);
    assert.equal(got.overflows, false);
  });
}
