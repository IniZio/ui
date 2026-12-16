import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Select } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

const html = (props) =>
  renderToStaticMarkup(
    h(
      Select,
      { 'aria-label': 'Repository', ...props },
      h('option', null, 'example-org/harbor-shop'),
    ),
  );

test('quiet and mono are typed props that render as data attributes', () => {
  const out = html({ variant: 'quiet', mono: true });
  assert.match(out, /data-variant="quiet"/);
  assert.match(out, /data-mono/);
});

test('a default select keeps its markup as it was', () => {
  assert.doesNotMatch(html({}), /data-variant|data-mono/);
  assert.doesNotMatch(html({ variant: 'default', mono: false }), /data-variant|data-mono/);
});

const body =
  html({ variant: 'quiet', id: 'q' }) +
  html({ id: 'plain' }) +
  html({ variant: 'quiet', mono: true, id: 'm' }) +
  html({ variant: 'quiet', disabled: true, id: 'd' });

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

for (const scheme of ['light', 'dark']) {
  test(`quiet has no border and no fill, only the value and a chevron, in ${scheme}`, async () => {
    const page = await open(browser, body, { scheme });
    const q = await style(page, '#q', [
      'backgroundColor',
      'backgroundImage',
      'boxShadow',
      'borderTopWidth',
      'color',
    ]);
    assert.equal(q.backgroundColor, 'rgba(0, 0, 0, 0)');
    assert.equal(q.backgroundImage, 'none');
    assert.equal(q.boxShadow, 'none');
    assert.equal(q.borderTopWidth, '0px');
    assert.equal(q.color, await token(page, 'text', 'color'));
    assert.equal(await page.locator('.os-select-glyph svg').count(), 4);
    const plain = await style(page, '#plain', ['boxShadow']);
    assert.notEqual(plain.boxShadow, 'none');
  });

  test(`quiet takes a wash on hover and the focus ring on focus, in ${scheme}`, async () => {
    const page = await open(browser, body, { scheme });
    await page.locator('#q').hover();
    await page.waitForTimeout(300);
    const hover = await style(page, '#q', ['backgroundColor', 'boxShadow']);
    assert.equal(hover.backgroundColor, await token(page, 'hover'));
    assert.equal(hover.boxShadow, 'none');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    const focus = await style(page, '#q', ['boxShadow']);
    assert.ok(focus.boxShadow.includes(await token(page, 'focus', 'color')), focus.boxShadow);
  });
}

test('mono sets the value in the mono face and default does not', async () => {
  const page = await open(browser, body);
  const mono = await token(page, 'font-mono', 'fontFamily');
  assert.equal((await style(page, '#m', ['fontFamily'])).fontFamily, mono);
  assert.notEqual((await style(page, '#q', ['fontFamily'])).fontFamily, mono);
});

test('a quiet select hugs its value: the chevron sits 4 to 6px after the text', async () => {
  const two = renderToStaticMarkup(
    h(
      Select,
      { 'aria-label': 'Branch', variant: 'quiet', id: 'hug' },
      h('option', null, 'main'),
      h('option', null, 'feature/a-much-longer-branch-name-than-main'),
    ),
  );
  const page = await open(
    browser,
    two + '<span id="ruler" style="position:absolute;white-space:pre">main</span>',
  );
  const m = await page.evaluate(() => {
    const sel = globalThis.document.querySelector('#hug');
    const ruler = globalThis.document.querySelector('#ruler');
    const cs = globalThis.getComputedStyle(sel);
    Object.assign(ruler.style, {
      font: cs.font,
      fontVariationSettings: cs.fontVariationSettings,
      letterSpacing: cs.letterSpacing,
    });
    const glyph = sel.parentElement.querySelector('.os-select-glyph svg').getBoundingClientRect();
    return {
      textEnd:
        sel.getBoundingClientRect().left +
        parseFloat(cs.paddingLeft) +
        ruler.getBoundingClientRect().width,
      glyphLeft: glyph.left,
      root: sel.parentElement.getBoundingClientRect().width,
      select: sel.getBoundingClientRect().width,
    };
  });
  const gap = m.glyphLeft - m.textEnd;
  assert.ok(gap >= 4 && gap <= 6, 'gap ' + gap);
  assert.equal(m.root, m.select);
});

test('in a stretching cell the chevron stays inside the quiet select, mono or not', async () => {
  const cell = (props) =>
    '<div style="display:grid;grid-template-columns:400px">' + html(props) + '</div>';
  const page = await open(
    browser,
    cell({ variant: 'quiet', id: 'in-q' }) + cell({ variant: 'quiet', mono: true, id: 'in-m' }),
  );
  for (const id of ['in-q', 'in-m']) {
    const m = await page.evaluate((sel) => {
      const el = globalThis.document.querySelector(sel);
      const box = el.getBoundingClientRect();
      const glyph = el.parentElement.querySelector('.os-select-glyph svg').getBoundingClientRect();
      return { left: box.left, right: box.right, glyphLeft: glyph.left, glyphRight: glyph.right };
    }, '#' + id);
    assert.ok(m.glyphLeft >= m.left && m.glyphRight <= m.right, id + ' ' + JSON.stringify(m));
  }
});

test('a disabled quiet select stays flat and dims', async () => {
  const page = await open(browser, body);
  const d = await style(page, '#d', ['backgroundColor', 'boxShadow', 'color']);
  assert.equal(d.backgroundColor, 'rgba(0, 0, 0, 0)');
  assert.equal(d.boxShadow, 'none');
  assert.equal(d.color, await token(page, 'disabled', 'color'));
});
