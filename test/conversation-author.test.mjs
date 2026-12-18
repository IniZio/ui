import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { Conversation, ConversationActivity, ConversationMessage } from '@iniz/ui';
import { geometry, glyph, h, read, render } from './support/conversation.mjs';
import { launch, open } from './support/styled-page.mjs';

// ConversationMessage author: the name of who typed a message shows above it as a sibling. It sits
// at the side of the message that follows, 2px above it, on one line in the activity summary's
// small muted text. Every check also runs with the reset from base.css loaded.

const BASE = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/base.css')), 'utf8');
const LONG_NAME = 'Eleanor-Vandermeer-Okonkwo '.repeat(12).slice(0, 300);
const COLUMN = 400;

// Two agent messages, a person's message from someone else, an agent message under a name, and a
// folded activity to read the summary's text style from.
const reactScene = (name, agentName = 'Robin') =>
  render(
    h(
      Conversation,
      { 'aria-label': 'Task' },
      h(ConversationMessage, { from: 'agent' }, 'First reply.'),
      h(ConversationMessage, { from: 'agent' }, 'Second reply.'),
      h(ConversationMessage, { from: 'person', author: name }, 'A question from someone else.'),
      h(ConversationMessage, { from: 'agent', author: agentName }, 'An agent under a name.'),
      h(ConversationActivity, { label: 'Read 2 files', glyph: 'terminal' }, h('li', null, 'line')),
    ),
  );
const htmlScene = (name, agentName = 'Robin') =>
  '<div class="os-conversation" role="log" aria-label="Task">' +
  '<div class="os-conversation-message" data-from="agent">First reply.</div>' +
  '<div class="os-conversation-message" data-from="agent">Second reply.</div>' +
  '<small class="os-conversation-author">' +
  name +
  '</small>' +
  '<div class="os-conversation-message" data-from="person">A question from someone else.</div>' +
  '<small class="os-conversation-author">' +
  agentName +
  '</small>' +
  '<div class="os-conversation-message" data-from="agent">An agent under a name.</div>' +
  '<details class="os-conversation-activity"><summary class="os-conversation-activity-summary">' +
  glyph('terminal') +
  '<span title="Read 2 files">Read 2 files</span>' +
  glyph('chevron-right') +
  '</summary><ul class="os-conversation-activity-lines"><li>line</li></ul></details></div>';
const plainReact = () =>
  render(
    h(
      Conversation,
      { 'aria-label': 'Task' },
      h(ConversationMessage, { from: 'person' }, 'A question.'),
      h(ConversationMessage, { from: 'agent' }, 'An answer.'),
    ),
  );
const plainHtml = () =>
  '<div class="os-conversation" role="log" aria-label="Task">' +
  '<div class="os-conversation-message" data-from="person">A question.</div>' +
  '<div class="os-conversation-message" data-from="agent">An answer.</div></div>';
const FORMS = [
  ['React', reactScene, plainReact],
  ['HTML', htmlScene, plainHtml],
];
const HOSTS = [
  ['alone', (body) => body],
  ['after the reset', (body) => '<style>' + BASE + '</style>' + body],
];

test('author renders the name and the message as two siblings, nothing around them', () => {
  const got = render(h(ConversationMessage, { from: 'person', author: 'Eli' }, 'Hi'));
  assert.equal(
    got,
    '<small class="os-conversation-author">Eli</small><div class="os-conversation-message" data-from="person">Hi</div>',
  );
});

test('without an author the markup is the message alone', () => {
  for (const author of [undefined, '']) {
    assert.equal(
      render(h(ConversationMessage, { from: 'agent', author }, 'Hi')),
      '<div class="os-conversation-message" data-from="agent">Hi</div>',
    );
  }
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const PAGE = (body, width = COLUMN) => '<div style="width:' + width + 'px">' + body + '</div>';
const rect = (page, selector, nth = 0) =>
  page
    .locator(selector)
    .nth(nth)
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height };
    });
const close = (got, want, what) =>
  assert.ok(Math.abs(got - want) <= 0.5, what + ': ' + got + ' vs ' + want);

const AUTHOR = '.os-conversation-author';
const MESSAGE = '.os-conversation-message';
const SUMMARY = '.os-conversation-activity-summary';
const NAME_PROPS = ['fontSize', 'lineHeight', 'color', 'fontFamily', 'fontWeight'];

for (const [name, form, plain] of FORMS) {
  for (const [host, wrap] of HOSTS) {
    const prepare = (who, options, width) => open(browser, wrap(PAGE(form(who), width)), options);
    const label = name + ' ' + host;

    test(label + ": a person's name ends where the box ends and sits 2px above it", async () => {
      for (const who of ['Eli', LONG_NAME]) {
        const page = await prepare(who);
        const author = await rect(page, AUTHOR, 0);
        const box = await rect(page, MESSAGE, 2);
        const column = await rect(page, '.os-conversation');
        close(author.right, box.right, 'name right edge vs box right edge');
        close(box.right, column.right, 'box right edge vs column');
        close(box.top - author.bottom, 2, 'gap from name to box');
        assert.ok(author.left >= column.left - 0.5, 'the name stays in the column');
      }
    });

    test(label + ': the space above the name is the gap between two messages', async () => {
      const page = await prepare('Eli');
      const first = await rect(page, MESSAGE, 0);
      const second = await rect(page, MESSAGE, 1);
      const author = await rect(page, AUTHOR, 0);
      const between = second.top - first.bottom;
      close(between, 10, 'gap between two messages');
      close(author.top - second.bottom, between, 'gap above the name');
    });

    test(label + ": the name is the activity summary's text, muted, on one line", async () => {
      const page = await prepare('Eli');
      const got = await read(page, AUTHOR, NAME_PROPS);
      const summary = await read(page, SUMMARY, NAME_PROPS);
      assert.equal(got.fontSize, summary.fontSize);
      assert.equal(got.lineHeight, summary.lineHeight);
      assert.equal(got.color, summary.color);
      assert.equal(got.fontSize, '12px');
      assert.equal(got.lineHeight, '18px');
      assert.equal((await rect(page, AUTHOR)).height, 18);
    });

    test(label + ": under a coarse pointer the name follows the summary's size", async () => {
      const page = await prepare('Eli', { touch: true });
      const got = await read(page, AUTHOR, NAME_PROPS);
      const summary = await read(page, SUMMARY, NAME_PROPS);
      assert.equal(got.fontSize, summary.fontSize);
      assert.equal(got.fontSize, '13px');
      assert.equal(got.lineHeight, summary.lineHeight);
      const author = await rect(page, AUTHOR, 0);
      const box = await rect(page, MESSAGE, 2);
      close(author.right, box.right, 'name right edge vs box right edge');
      close(box.top - author.bottom, 2, 'gap from name to box');
    });

    test(label + ': a 300-character name is one line inside the column', async () => {
      for (const width of [COLUMN, 260]) {
        const page = await prepare(LONG_NAME, undefined, width);
        const author = await rect(page, AUTHOR, 0);
        const column = await rect(page, '.os-conversation');
        assert.equal(author.height, 18);
        assert.ok(author.left >= column.left - 0.5 && author.right <= column.right + 0.5);
        const got = await read(page, AUTHOR, ['textOverflow', 'whiteSpace', 'overflow']);
        assert.deepEqual(got, {
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        });
        const cut = await page
          .locator(AUTHOR)
          .first()
          .evaluate((el) => el.scrollWidth > el.clientWidth);
        assert.ok(cut, 'the name is cut');
        close(author.right, (await rect(page, MESSAGE, 2)).right, 'long name right edge vs box');
      }
    });

    test(label + ": an agent's name sits at the start edge, 2px above its text", async () => {
      const page = await prepare('Eli', undefined);
      const author = await rect(page, AUTHOR, 1);
      const text = await rect(page, MESSAGE, 3);
      const column = await rect(page, '.os-conversation');
      close(author.left, column.left, 'name left edge vs column');
      close(author.left, text.left, 'name left edge vs text');
      close(text.top - author.bottom, 2, 'gap from name to text');
    });

    test(label + ': a long name before an agent message stays in the column', async () => {
      const page = await open(browser, wrap(PAGE(form('Eli', LONG_NAME), 260)));
      const author = await rect(page, AUTHOR, 1);
      const column = await rect(page, '.os-conversation');
      assert.equal(author.height, 18);
      assert.ok(author.left >= column.left - 0.5 && author.right <= column.right + 0.5);
    });

    test(label + ': a conversation without names keeps its geometry', async () => {
      const page = await open(browser, wrap(PAGE(plain())));
      const column = await rect(page, '.os-conversation');
      const person = await rect(page, MESSAGE, 0);
      const agent = await rect(page, MESSAGE, 1);
      close(person.top, column.top + 12, 'the first message starts under the column padding');
      close(agent.top - person.bottom, 10, 'messages stay 10px apart');
      close(person.right, column.right, "the person's box ends at the column");
      close(agent.left, column.left, "the agent's text starts at the column");
    });
  }
}

test('React and HTML give a conversation with names the same geometry', async () => {
  for (const who of ['Eli', LONG_NAME]) {
    const [a, b] = await Promise.all(
      FORMS.map(async ([, form]) => geometry(await open(browser, PAGE(form(who))))),
    );
    assert.deepEqual(a, b, who.slice(0, 20));
  }
});

test('React and HTML give a conversation without names the same geometry', async () => {
  const [a, b] = await Promise.all(
    FORMS.map(async ([, , plain]) => geometry(await open(browser, PAGE(plain())))),
  );
  assert.deepEqual(a, b);
});
