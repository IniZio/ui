import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TableTitle } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

// TableTitle covers="row": the title link's press area is the whole row. A link or button in another
// cell stays above it, the focus ring goes round the row, and the row fills as an interactive row does.

const html = (element) => renderToStaticMarkup(element);

const title = (covers, href) =>
  `<td data-part="title"><span class="os-table-title"${covers ? ` data-covers="${covers}"` : ''}><a class="os-table-title-text" href="${href}">Deploy preview</a></span></td>`;
const row = (id, covers) =>
  `<tr id="${id}">${title(covers, '#' + id)}<td data-part="meta" data-probe="${id}-meta">2h ago</td><td data-part="meta"><a class="os-hit" href="#${id}-other" data-probe="${id}-link">Logs</a></td><td data-part="trailing"><button type="button" class="os-button" data-variant="default" data-size="sm" data-probe="${id}-button">Run</button></td></tr>`;
const BODY = `<table class="os-table" data-phone="list" aria-label="Deploys"><tbody>${row('row', 'row')}${row('plain')}</tbody></table>`;

test('covers="row" on a link title renders data-covers on the title, and only then', () => {
  assert.match(
    html(h(TableTitle, { href: '/a', covers: 'row' }, 'A')),
    /^<span class="os-table-title" data-covers="row"><a /,
  );
  assert.doesNotMatch(html(h(TableTitle, { href: '/a' }, 'A')), /data-covers/);
  assert.doesNotMatch(html(h(TableTitle, { href: '/a', covers: 'title' }, 'A')), /data-covers/);
  assert.doesNotMatch(html(h(TableTitle, { covers: 'row' }, 'A')), /data-covers/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const centre = async (page, probe) => {
  const box = await page.locator(`[data-probe="${probe}"]`).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
/** What a press at the middle of a probe lands on: the closest link or button, by its probe or href. */
const landsOn = (page, { x, y }) =>
  page.evaluate(
    ([px, py]) => {
      const hit = globalThis.document.elementFromPoint(px, py)?.closest('a, button');
      return hit ? (hit.getAttribute('data-probe') ?? hit.getAttribute('href')) : null;
    },
    [x, y],
  );

for (const [name, opts] of [
  ['desktop', { width: 1280 }],
  ['phone', { width: 390, touch: true }],
]) {
  test(`${name}: a press anywhere on a covered row follows the title link`, async () => {
    const page = await open(browser, BODY, opts);
    const tr = await page.locator('#row').boundingBox();
    for (const at of [
      { x: tr.x + 4, y: tr.y + tr.height / 2 },
      { x: tr.x + tr.width - 4, y: tr.y + 4 },
      await centre(page, 'row-meta'),
    ])
      assert.equal(await landsOn(page, at), '#row', JSON.stringify(at));
    await page.mouse.click((await centre(page, 'row-meta')).x, (await centre(page, 'row-meta')).y);
    assert.equal(await page.evaluate(() => globalThis.location.hash), '#row');
  });

  test(`${name}: a link or button in another cell stays above the title link and takes its own press`, async () => {
    const page = await open(browser, BODY, opts);
    assert.equal(await landsOn(page, await centre(page, 'row-link')), 'row-link');
    assert.equal(await landsOn(page, await centre(page, 'row-button')), 'row-button');
    const at = await centre(page, 'row-link');
    await page.mouse.click(at.x, at.y);
    assert.equal(await page.evaluate(() => globalThis.location.hash), '#row-other');
  });

  test(`${name}: the default covers="title" leaves the rest of the row alone`, async () => {
    const page = await open(browser, BODY, opts);
    assert.equal(await landsOn(page, await centre(page, 'plain-meta')), null);
  });

  test(`${name}: the focus ring goes round the row, not the title cell`, async () => {
    const page = await open(browser, BODY, opts);
    await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const link = globalThis.document.activeElement;
      const own = (el) => {
        const s = globalThis.getComputedStyle(el);
        return { style: s.outlineStyle, width: s.outlineWidth };
      };
      return {
        link: link.getAttribute('href'),
        row: own(link.closest('tr')),
        cell: own(link.closest('td')),
      };
    });
    assert.equal(ring.link, '#row');
    assert.deepEqual(ring.row, { style: 'solid', width: '2px' });
    assert.equal(ring.cell.style, 'none');
  });
}

test('desktop: the title does not underline on hover and the row fills as an interactive row does', async () => {
  const page = await open(browser, BODY, { width: 1280 });
  const at = await centre(page, 'row-meta');
  await page.mouse.move(at.x, at.y);
  assert.equal(
    (await style(page, '#row a.os-table-title-text', ['textDecorationLine'])).textDecorationLine,
    'none',
  );
  assert.equal(
    (await style(page, '#row', ['backgroundColor'])).backgroundColor,
    await token(page, 'hover'),
  );
  const plain = await centre(page, 'plain-meta');
  await page.mouse.move(plain.x, plain.y);
  assert.equal(
    (await style(page, '#plain', ['backgroundColor'])).backgroundColor,
    'rgba(0, 0, 0, 0)',
  );
});

test('desktop: a link title with covers="title" still underlines on hover', async () => {
  const page = await open(browser, BODY, { width: 1280 });
  await page.locator('#plain a.os-table-title-text').hover();
  assert.equal(
    (await style(page, '#plain a.os-table-title-text', ['textDecorationLine'])).textDecorationLine,
    'underline',
  );
});
