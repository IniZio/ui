import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open, style } from './support/styled-page.mjs';

// Text a part sets follows the product's text weight knob, --k-weight-text, so a product that
// sets it to 420 gets 420 in every label, chip and caption. A strong Text keeps the strong weight.

const MARKUP = `
<span class="os-text" data-tone="default" data-size="body" data-weight="normal" id="text">Updated</span>
<span class="os-text" data-tone="default" data-size="body" data-weight="strong" id="strong">Updated</span>
<div role="group" class="os-toggle-chips" aria-label="Display"><button type="button" class="os-toggle-chips-chip" aria-pressed="false">Labels</button></div>
<label class="os-checkbox"><span class="os-checkbox-box"><input class="os-checkbox-input" type="checkbox"></span>Label</label>
<label class="os-switch" data-description=""><span class="os-switch-track"><input type="checkbox" role="switch" class="os-switch-input" aria-describedby="d"><span class="os-switch-thumb"></span></span><span class="os-switch-text"><span>Label</span><span class="os-switch-description" id="d">Shown under the label.</span></span></label>
<details class="os-disclosure" data-size="sm"><summary class="os-disclosure-head"><span class="os-disclosure-label">Setup notes</span></summary>Body</details>
<section class="os-conversation-card" data-tone="attention"><div class="os-conversation-card-head"><span class="os-conversation-card-label">Question</span><span class="os-conversation-card-time">10:42</span></div></section>`;

const PARTS = {
  'a default Text': '#text',
  'a ToggleChips chip': '.os-toggle-chips-chip',
  'a Checkbox label': '.os-checkbox',
  'a Switch label': '.os-switch',
  'a Switch description': '.os-switch-description',
  'a small Disclosure head': '.os-disclosure-head',
  'a ConversationCard time': '.os-conversation-card-time',
};

let browser;
let page;
before(async () => {
  browser = await launch();
  page = await open(browser, MARKUP);
  await page.evaluate(() =>
    globalThis.document.documentElement.style.setProperty('--k-weight-text', '420'),
  );
});
after(() => browser?.close());

for (const [name, selector] of Object.entries(PARTS)) {
  test(`${name} takes the text weight knob`, async () => {
    const { fontWeight } = await style(page, selector, ['fontWeight']);
    assert.equal(fontWeight, '420');
  });
}

test('a strong Text keeps the strong weight', async () => {
  const { fontWeight } = await style(page, '#strong', ['fontWeight']);
  assert.equal(fontWeight, '480');
});
