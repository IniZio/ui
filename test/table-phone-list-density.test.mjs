import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

// A phone list row follows --k-density the way the --os-h-* tokens do: its block padding and its
// minimum height shrink with the knob, never below the 44px tap size. At 0 nothing moves.

const row = (id, cells) => `<tr id="${id}">${cells}</tr>`;
const title = (text) =>
  `<td data-part="title"><span class="os-table-title"><span class="os-table-title-text">${text}</span></span></td>`;
const meta = (text) => `<td data-part="meta" data-kind="muted">${text}</td>`;
const BODY = `<table class="os-table" data-phone="list" aria-label="Runs"><tbody>
${row('two', title('Retry settlement batches') + meta('Merged') + meta('2h'))}
${row('one', title('Retry'))}
</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const heights = async (touch, density) => {
  const page = await open(browser, BODY, { width: 390, touch });
  if (density !== undefined)
    await page.addStyleTag({ content: `@layer os.tokens { :root { --k-density: ${density}; } }` });
  return page.evaluate(() =>
    Object.fromEntries(
      ['two', 'one'].map((id) => [
        id,
        globalThis.document.getElementById(id).getBoundingClientRect().height,
      ]),
    ),
  );
};

test('at density 0 the rows are as they were: 60 for a short row, 62 for two lines under a finger', async () => {
  assert.deepEqual(await heights(true), { two: 62, one: 60 });
  assert.deepEqual(await heights(false), { two: 60, one: 60 });
  assert.deepEqual(await heights(true, 0), await heights(true));
});

for (const touch of [true, false]) {
  const how = touch ? 'finger' : 'mouse';
  test(`${how}: density 0.5 gives a two-line row of about 48px`, async () => {
    const { two, one } = await heights(touch, 0.5);
    assert.ok(two >= 48 && two <= 50, `two lines: ${two}`);
    assert.equal(one, 48);
  });
  test(`${how}: a row is never under 44px, whatever the density`, async () => {
    for (const density of [1, 2, 5]) {
      const { two, one } = await heights(touch, density);
      assert.ok(two >= 44 && one >= 44, `density ${density}: ${two}, ${one}`);
      assert.equal(one, 44, `density ${density}`);
    }
  });
}

test('the block padding shrinks with the knob: 10px at 0, 4px at 0.5, none from 1', async () => {
  const pad = async (density) => {
    const page = await open(browser, BODY, { width: 390, touch: true });
    if (density)
      await page.addStyleTag({
        content: `@layer os.tokens { :root { --k-density: ${density}; } }`,
      });
    return page.locator('#two').evaluate((el) => {
      const s = globalThis.getComputedStyle(el);
      return [s.paddingTop, s.paddingBottom];
    });
  };
  assert.deepEqual(await pad(0), ['10px', '10px']);
  assert.deepEqual(await pad(0.5), ['4px', '4px']);
  assert.deepEqual(await pad(1), ['0px', '0px']);
});
