import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

const body = `
<div class="os-tabs" data-variant="segmented" id="ref">
  <div class="os-tabs-list" role="tablist" aria-label="Reference">
    <button type="button" class="os-tabs-tab" role="tab" aria-selected="true" id="ref-on">On</button>
    <button type="button" class="os-tabs-tab" role="tab" aria-selected="false" tabindex="-1">Off</button>
  </div>
</div>
<div class="os-tabs" data-variant="segmented" role="radiogroup" aria-label="Start from">
  <div class="os-tabs-list">
    <label class="os-tabs-tab" id="l-hand"><input type="radio" name="starts" value="hand" checked>By hand</label>
    <label class="os-tabs-tab" id="l-saved"><input type="radio" name="starts" value="saved">From a saved task</label>
    <label class="os-tabs-tab" id="l-repeat"><input type="radio" name="starts" value="repeat">On a schedule</label>
  </div>
</div>`;

let browser;
let page;
before(async () => {
  browser = await launch();
  page = await open(browser, body);
});
after(() => browser?.close());

const paint = (sel) =>
  page.locator(sel).evaluate(async (el) => {
    await Promise.all(globalThis.document.getAnimations().map((a) => a.finished));
    const cs = globalThis.getComputedStyle(el, '::after');
    return { background: cs.backgroundImage + cs.backgroundColor, shadow: cs.boxShadow };
  });

const checkedLabel = () =>
  page.evaluate(
    () => globalThis.document.querySelector('input[name="starts"]:checked').parentElement.id,
  );

test('the checked label draws the thumb of a selected tab', async () => {
  const thumb = await paint('#ref-on');
  assert.deepEqual(await paint('#l-hand'), thumb);
  const rest = await paint('#l-saved');
  assert.notEqual(rest.background, thumb.background);
  assert.notEqual(rest.shadow, thumb.shadow);
});

test('a click on another label moves the thumb', async () => {
  const thumb = await paint('#ref-on');
  await page.locator('#l-saved').click();
  assert.equal(await checkedLabel(), 'l-saved');
  assert.deepEqual(await paint('#l-saved'), thumb);
  assert.notDeepEqual(await paint('#l-hand'), thumb);
});

test('ArrowRight moves the thumb to the next label', async () => {
  const thumb = await paint('#ref-on');
  await page.keyboard.press('ArrowRight');
  assert.equal(await checkedLabel(), 'l-repeat');
  assert.deepEqual(await paint('#l-repeat'), thumb);
  assert.notDeepEqual(await paint('#l-saved'), thumb);
});

test('the focus ring shows on the label while its radio has keyboard focus', async () => {
  const ring = (sel) =>
    page.locator(sel).evaluate((el) => globalThis.getComputedStyle(el).outlineStyle);
  assert.notEqual(await ring('#l-repeat'), 'none');
  assert.equal(await ring('#l-saved'), 'none');
});

test('the radio is invisible and fills its label, and the label has a pointer cursor', async () => {
  const radio = page.locator('#l-hand input');
  const opacity = await radio.evaluate((el) => globalThis.getComputedStyle(el).opacity);
  assert.equal(opacity, '0');
  const [label, box] = await Promise.all([
    page.locator('#l-hand').boundingBox(),
    radio.boundingBox(),
  ]);
  for (const key of ['x', 'y', 'width', 'height']) {
    assert.ok(Math.abs(label[key] - box[key]) <= 1, key + ' of the radio matches the label');
  }
  const cursor = await page
    .locator('#l-hand')
    .evaluate((el) => globalThis.getComputedStyle(el).cursor);
  assert.equal(cursor, 'pointer');
});
