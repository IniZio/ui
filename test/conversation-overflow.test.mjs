import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Conversation, ConversationMessage, ConversationStatus, List, ListItem } from '@iniz/ui';
import { h, render } from './support/conversation.mjs';
import { launch, open } from './support/styled-page.mjs';

// Conversation: a child with its own overflow, such as a List that clips, keeps its natural height
// when the items outgrow the column. The column scrolls instead, down to the status line.

const TEXT = 'A long line of text that fills the column and wraps onto more lines. '.repeat(4);
const CODE = '<pre><code>line one\nline two\nline three\nline four</code></pre>';
const ROWS = [
  ['#pull-412', 'Update Node to 24 in the CI images', '#412'],
  ['#pull-413', 'Pin the Node version in the build matrix', '#413'],
];

const messages = (render, n) => Array.from({ length: n }, (_, i) => render(i));
const reactList = () =>
  h(
    List,
    { 'aria-label': 'Results' },
    ...ROWS.map(([href, title, meta]) =>
      h(ListItem, { key: href, href, title, meta, leading: undefined }),
    ),
  );
const reactColumn = () =>
  render(
    h(
      Conversation,
      { 'aria-label': 'Task' },
      ...messages((i) => h(ConversationMessage, { key: i, from: 'agent' }, TEXT), 5),
      h(ConversationMessage, { from: 'agent', dangerouslySetInnerHTML: { __html: CODE } }),
      reactList(),
      h(ConversationStatus, null, 'Waiting for the builds'),
    ),
  );
const reactAlone = () => render(reactList());
const htmlList = () =>
  '<div aria-label="Results" role="list" class="os-list">' +
  ROWS.map(
    ([href, title, meta]) =>
      '<div role="listitem" class="os-list-item" data-layout="row"><a class="os-list-row" data-layout="row" href="' +
      href +
      '"><span class="os-list-title">' +
      title +
      '</span><span class="os-list-meta">' +
      meta +
      '</span></a></div>',
  ).join('') +
  '</div>';
const htmlColumn = () =>
  '<div class="os-conversation" role="log" aria-label="Task">' +
  messages(
    () => '<div class="os-conversation-message" data-from="agent">' + TEXT + '</div>',
    5,
  ).join('') +
  '<div class="os-conversation-message" data-from="agent">' +
  CODE +
  '</div>' +
  htmlList() +
  '<p class="os-conversation-status"><span>Waiting for the builds</span></p></div>';
const FORMS = [
  ['React', reactColumn, reactAlone],
  ['HTML', htmlColumn, htmlList],
];

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const height = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => el.getBoundingClientRect().height);

for (const [name, column, alone] of FORMS) {
  test(
    name + ': a list and a code block keep their height, and the column scrolls to the status line',
    async () => {
      const natural = await height(
        await open(browser, '<div style="width:600px">' + alone() + '</div>'),
        '.os-list',
      );
      const naturalCode = await height(
        await open(
          browser,
          '<div style="width:600px"><div class="os-conversation-message" data-from="agent">' +
            CODE +
            '</div></div>',
        ),
        'pre',
      );
      const page = await open(
        browser,
        '<div style="height:300px;width:600px;display:flex">' + column() + '</div>',
      );
      const got = await page.locator('.os-conversation').evaluate((el) => ({
        scroll: el.scrollHeight,
        client: el.clientHeight,
      }));
      assert.ok(got.scroll > got.client, 'the column overflows into its own scroll');
      assert.equal(await height(page, '.os-list'), natural, 'the list keeps its natural height');
      assert.equal(
        await height(page, 'pre'),
        naturalCode,
        'the code block keeps its natural height',
      );
      await page.locator('.os-conversation').evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      const edges = await page.evaluate(() => {
        const box = (s) => globalThis.document.querySelector(s).getBoundingClientRect();
        return {
          status: box('.os-conversation-status').bottom,
          column: box('.os-conversation').bottom,
          list: box('.os-list').bottom,
          statusTop: box('.os-conversation-status').top,
        };
      });
      assert.ok(edges.status <= edges.column + 0.5, 'the status line ends inside the column');
      assert.ok(edges.list <= edges.statusTop + 0.5, 'the list ends above the status line');
    },
  );
}
