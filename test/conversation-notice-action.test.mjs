import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ConversationNotice, Icon } from '@iniz/ui';
import { h, render } from './support/conversation.mjs';
import { launch, open } from './support/styled-page.mjs';

// The action is one phrase, so a narrow notice moves it to the next line whole, at the title's edge,
// and the title keeps its own words.

const notice = render(
  h(ConversationNotice, {
    mark: h(Icon, { name: 'status-wait' }),
    title: 'Nobody answered a terminal prompt',
    action: h('a', { href: '#agent' }, 'View in Agent'),
  }),
);

const measure = async (width) => {
  const page = await open(browser, '<div style="width:' + width + 'px">' + notice + '</div>');
  return page.locator('.os-conversation-notice').evaluate((el) => {
    const action = el.querySelector('.os-conversation-notice-action');
    const range = globalThis.document.createRange();
    range.selectNodeContents(el.querySelector('.os-conversation-notice-title'));
    const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
    return {
      titleLines: lines.size,
      titleLeft: range.getBoundingClientRect().left,
      actionLeft: action.getBoundingClientRect().left,
      actionRects: action.getClientRects().length,
      actionTop: action.getBoundingClientRect().top,
      titleTop: range.getClientRects()[0].top,
      titleRight: range.getBoundingClientRect().right,
      right: el.getBoundingClientRect().right,
      scroll: el.scrollWidth,
      client: el.clientWidth,
    };
  });
};

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

test('in a narrow notice the action moves to the next line whole', async () => {
  const got = await measure(340);
  assert.equal(got.actionRects, 1, JSON.stringify(got));
  assert.equal(got.titleLines, 1, 'the title keeps its line: ' + JSON.stringify(got));
  assert.ok(
    got.actionTop > got.titleTop + 2,
    'the action is under the title: ' + JSON.stringify(got),
  );
  assert.ok(
    Math.abs(got.actionLeft - got.titleLeft) <= 1,
    'the action starts at the title edge: ' + JSON.stringify(got),
  );
  assert.ok(got.titleRight <= got.right + 0.5, 'the title stays in the notice');
  assert.ok(got.scroll <= got.client, 'the notice overflows sideways');
});

test('with room the action stays on the title line', async () => {
  const got = await measure(720);
  assert.equal(got.actionRects, 1, JSON.stringify(got));
  assert.ok(Math.abs(got.actionTop - got.titleTop) <= 2, JSON.stringify(got));
  assert.ok(
    Math.abs(got.actionLeft - got.titleRight - 8) <= 1,
    'the gap is 8px: ' + JSON.stringify(got),
  );
});
