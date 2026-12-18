import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open, token } from './support/styled-page.mjs';
import { read } from './support/conversation.mjs';

// A product sets --os-text-reading to read a thread's prose a step above body text. Only the
// messages take it; the activity summary keeps its small size. Unset, it is the body size.

const thread = (style) =>
  `<div style="width:600px;${style}"><div class="os-conversation" role="log" aria-label="Task"><div class="os-conversation-message" data-from="agent">The build passed.</div><div class="os-conversation-message" data-from="person">Ship it.</div><details class="os-conversation-activity"><summary class="os-conversation-activity-summary"><span>Ran 2 commands</span></summary><ul class="os-conversation-activity-lines"><li>make test</li></ul></details></div></div>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const sizes = (page) =>
  page.evaluate(() =>
    [
      ...globalThis.document.querySelectorAll(
        '.os-conversation-message, .os-conversation-activity-summary',
      ),
    ].map((el) => globalThis.getComputedStyle(el).fontSize),
  );

for (const touch of [false, true]) {
  const pointer = touch ? 'coarse' : 'fine';

  test(`${pointer}: messages take --os-text-reading and the activity summary keeps its size`, async () => {
    const plain = await sizes(await open(browser, thread(''), { touch }));
    const set = await sizes(await open(browser, thread('--os-text-reading:14px'), { touch }));
    assert.deepEqual(set, ['14px', '14px', plain[2]]);
  });

  test(`${pointer}: unset, a message is at the body size`, async () => {
    const page = await open(browser, thread(''), { touch });
    const body = await token(page, 'text-body', 'fontSize');
    const got = await read(page, '.os-conversation-message', ['fontSize']);
    assert.equal(got.fontSize, body);
  });
}
