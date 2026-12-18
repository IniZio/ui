import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ConversationActivity, ConversationStep } from '@iniz/ui';
import { geometry, glyph, h, read, render } from './support/conversation.mjs';
import { launch, open, token } from './support/styled-page.mjs';

// ConversationStep: a line of a plan inside an activity. The leading glyph and the text colour
// follow the state: done, now (the one in text colour) and next.

const STEPS = [
  ['done', 'circle-check', 'Find the CI images'],
  ['now', 'circle-dot', 'Bump the Node version'],
  ['next', 'circle-dashed', 'Run the image builds'],
];
const reactPlan = () =>
  render(
    h(
      ConversationActivity,
      { label: 'Plan', glyph: 'list-filter', defaultOpen: true },
      ...STEPS.map(([state, , text]) => h(ConversationStep, { key: state, state }, text)),
    ),
  );
const htmlPlan = () =>
  `<details class="os-conversation-activity" open><summary class="os-conversation-activity-summary">${glyph('list-filter')}<span>Plan</span>${glyph('chevron-right')}</summary><ul class="os-conversation-activity-lines">${STEPS.map(([state, name, text]) => `<li class="os-conversation-step" data-state="${state}">${glyph(name)}<span>${text}</span></li>`).join('')}</ul></details>`;
const FORMS = [
  ['React', reactPlan],
  ['HTML', htmlPlan],
];

test('each state renders its glyph and data-state on a list item', () => {
  const out = reactPlan();
  for (const [state, name, text] of STEPS) {
    assert.match(
      out,
      new RegExp(
        `<li class="os-conversation-step" data-state="${state}"><svg[^>]*data-glyph="${name}"[^>]*>.*?</svg><span>${text}</span></li>`,
      ),
    );
  }
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const step = (state) => `.os-conversation-step[data-state="${state}"]`;

for (const [name, form] of FORMS) {
  test(`${name}: a step is a 22px flex line in the text font, with 6px between glyph and text`, async () => {
    const page = await open(browser, form());
    for (const [state] of STEPS) {
      const got = await read(page, step(state), [
        'display',
        'alignItems',
        'columnGap',
        'minHeight',
        'fontFamily',
        'fontSize',
        'lineHeight',
      ]);
      assert.deepEqual(got, {
        display: 'flex',
        alignItems: 'center',
        columnGap: '6px',
        minHeight: '22px',
        fontFamily: await token(page, 'font-text', 'fontFamily'),
        fontSize: '12px',
        lineHeight: '18px',
      });
      const height = await page
        .locator(step(state))
        .evaluate((el) => el.getBoundingClientRect().height);
      assert.equal(height, 22);
    }
  });

  test(`${name}: only the step now is in the text colour`, async () => {
    const page = await open(browser, form());
    const muted = await token(page, 'muted', 'color');
    const text = await token(page, 'text', 'color');
    assert.equal((await read(page, step('done'), ['color'])).color, muted);
    assert.equal((await read(page, step('next'), ['color'])).color, muted);
    assert.equal((await read(page, step('now'), ['color'])).color, text);
  });

  test(`${name}: the glyph is 13px and sits on the line's centre`, async () => {
    const page = await open(browser, form());
    for (const [state] of STEPS) {
      const got = await page.locator(step(state)).evaluate((li) => {
        const g = li.querySelector('svg').getBoundingClientRect();
        const r = li.getBoundingClientRect();
        return { w: g.width, h: g.height, mid: g.top + g.height / 2 - (r.top + r.height / 2) };
      });
      assert.deepEqual([got.w, got.h], [13, 13]);
      assert.ok(Math.abs(got.mid) <= 0.5);
    }
  });

  test(`${name}: under a coarse pointer the steps take the touch small size`, async () => {
    const page = await open(browser, form(), { touch: true });
    assert.deepEqual(await read(page, step('now'), ['fontSize', 'lineHeight']), {
      fontSize: '13px',
      lineHeight: '18px',
    });
  });
}

test('React and HTML give a plan the same geometry', async () => {
  const [a, b] = await Promise.all(
    FORMS.map(async ([, form]) => geometry(await open(browser, form()))),
  );
  assert.deepEqual(a, b);
  assert.ok(a.length >= 10);
});
