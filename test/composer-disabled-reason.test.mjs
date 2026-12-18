import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, Composer } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

const reason =
  'Replies are closed while the administrator of the group keeps this thread locked, for now.';
assert.equal(reason.length, 90);
// At 720px the box is 626px wide and 90 characters take 580px, so that width needs a longer reason.
const longer = `${reason} Ask the administrator to unlock it before you reply here.`;

const box = (id, extra) =>
  renderToStaticMarkup(
    h(Composer, {
      id,
      label: 'Message',
      variant: 'inline',
      placeholder: 'Reply…',
      end: h(Button, { type: 'submit', size: 'sm', id: `${id}-go` }, 'Send'),
      ...extra,
    }),
  );

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const rect = (page, sel) => page.locator(sel).boundingBox();
const near = (a, b, why) => assert.ok(Math.abs(a - b) <= 0.5, `${why}: ${a} vs ${b}`);
const bottomGap = async (page, id) => {
  const [f, b] = await Promise.all([rect(page, `#${id}`), rect(page, `#${id}-go`)]);
  return f.y + f.height - (b.y + b.height);
};

for (const [width, text] of [
  [390, reason],
  [720, longer],
]) {
  const page = () =>
    open(
      browser,
      [
        box('rest'),
        box('typed', { defaultValue: 'one\ntwo' }),
        box('off', { disabled: true, placeholder: text }),
        box('on', { placeholder: text }),
      ].join(''),
      { width },
    );

  test(`a disabled inline Composer wraps its reason and shows all of it, at ${width}px`, async () => {
    const p = await page();
    const [rest, off] = await Promise.all([rect(p, '#rest'), rect(p, '#off')]);
    assert.ok(off.height > rest.height + 10, `taller than a row: ${off.height} vs ${rest.height}`);
    const clipped = await p
      .locator('#off textarea')
      .evaluate((el) => el.scrollHeight > el.clientHeight);
    assert.equal(clipped, false, 'no text is clipped');
  });

  test(`its end button sits on the last line as for typed text, at ${width}px`, async () => {
    const p = await page();
    near(await bottomGap(p, 'off'), await bottomGap(p, 'typed'), 'button to bottom');
  });

  test(`an enabled inline Composer with the same reason stays one row, at ${width}px`, async () => {
    const p = await page();
    const [rest, on] = await Promise.all([rect(p, '#rest'), rect(p, '#on')]);
    near(on.height, rest.height, 'one row');
  });
}
