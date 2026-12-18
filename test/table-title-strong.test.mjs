import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TableTitle } from '@iniz/ui';
import { launch, open, style } from './support/styled-page.mjs';

// TableTitle strong: the title text takes the strong weight, so a title can lead a muted second column.

test('strong renders data-strong on the title, and nothing by default', () => {
  assert.match(
    renderToStaticMarkup(h(TableTitle, { strong: true }, 'Run')),
    /^<span class="os-table-title" data-strong="">/,
  );
  assert.doesNotMatch(renderToStaticMarkup(h(TableTitle, { strong: false }, 'Run')), /data-strong/);
  assert.doesNotMatch(renderToStaticMarkup(h(TableTitle, null, 'Run')), /data-strong/);
});

const title = (attrs, text) =>
  `<span class="os-table-title"${attrs}><span class="os-table-title-text">${text}</span><span class="os-table-labels"><span class="os-tag" data-hue="blue">flaky</span></span></span>`;
const linked = (attrs) =>
  `<span class="os-table-title"${attrs}><a class="os-table-title-text" href="#run">Linked</a></span>`;
const BODY = `<table class="os-table" aria-label="Runs"><tbody>
<tr><td id="plain">${title('', 'Plain')}</td></tr>
<tr><td id="strong">${title(' data-strong=""', 'Strong')}</td></tr>
<tr><td id="link">${linked(' data-strong=""')}</td></tr>
</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const weight = async (page, selector) => (await style(page, selector, ['fontWeight'])).fontWeight;

for (const touch of [false, true]) {
  test(`${touch ? 'finger' : 'mouse'}: a strong title is at the strong weight and a plain one at the body weight`, async () => {
    const page = await open(browser, BODY, { touch, width: touch ? 390 : 1280 });
    assert.equal(await weight(page, '#plain .os-table-title-text'), '400');
    assert.equal(await weight(page, '#strong .os-table-title-text'), '480');
    assert.equal(await weight(page, '#link .os-table-title-text'), '480');
  });
}

test('the labels after a strong title keep their own weight', async () => {
  const page = await open(browser, BODY);
  assert.equal(await weight(page, '#strong .os-tag'), await weight(page, '#plain .os-tag'));
});

test('the knob follows: a theme that sets the strong weight moves a strong title only', async () => {
  const page = await open(browser, BODY);
  await page.addStyleTag({ content: '@layer os.tokens { :root { --k-weight-strong: 600; } }' });
  assert.equal(await weight(page, '#strong .os-table-title-text'), '600');
  assert.equal(await weight(page, '#plain .os-table-title-text'), '400');
});
