import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Page } from '@iniz/ui';
import { launch, open, style } from './support/styled-page.mjs';

// Page flush: no padding above the content, so a table with sticky heads starts right under the title
// bar. The sides and the bottom keep the page padding, at every width.

test('flush renders data-flush on the page, and only when set', () => {
  assert.match(
    renderToStaticMarkup(h(Page, { flush: true }, 'x')),
    /^<div class="os-page" data-width="default" data-flush="">/,
  );
  assert.doesNotMatch(renderToStaticMarkup(h(Page, null, 'x')), /data-flush/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const page = (width, flush) =>
  `<div class="os-page" data-width="${width}"${flush ? ' data-flush=""' : ''}><div class="os-page-body"><div class="probe">Content</div></div></div>`;

for (const width of ['narrow', 'default', 'wide']) {
  test(`${width}: a flush page has no padding above its content and keeps the rest`, async () => {
    const view = await open(browser, page(width, true), { width: 1280 });
    const padding = await style(view, '.os-page-body', [
      'paddingTop',
      'paddingRight',
      'paddingBottom',
      'paddingLeft',
    ]);
    assert.deepEqual(padding, {
      paddingTop: '0px',
      paddingRight: '16px',
      paddingBottom: '16px',
      paddingLeft: '16px',
    });
    const [body, content] = await Promise.all([
      view.locator('.os-page-body').boundingBox(),
      view.locator('.probe').boundingBox(),
    ]);
    assert.equal(content.y, body.y);
  });

  test(`${width}: without flush the page keeps its 16px above`, async () => {
    const view = await open(browser, page(width, false), { width: 1280 });
    assert.equal((await style(view, '.os-page-body', ['paddingTop'])).paddingTop, '16px');
  });
}

test('a flush page on a phone has no padding above either', async () => {
  const view = await open(browser, page('default', true), { width: 390, touch: true });
  assert.equal((await style(view, '.os-page-body', ['paddingTop'])).paddingTop, '0px');
});
