import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Conversation } from '@iniz/ui';
import { geometry, h, read, render } from './support/conversation.mjs';
import { launch, open } from './support/styled-page.mjs';

// Conversation: the scrolling column. A log with a 10px gap and 12px block padding that scrolls on
// its own when the parent gives it a height.

const LONG = 'A long line of text that fills the column. '.repeat(8);
const messages = (n) => Array.from({ length: n }, (_, i) => ({ text: `Message ${i}. ${LONG}` }));
const reactColumn = (n) =>
  render(
    h(
      Conversation,
      { 'aria-label': 'Task' },
      ...messages(n).map((m, i) => h('p', { key: i }, m.text)),
    ),
  );
const htmlColumn = (n) =>
  `<div class="os-conversation" role="log" aria-label="Task">${messages(n)
    .map((m) => `<p>${m.text}</p>`)
    .join('')}</div>`;
const FORMS = [
  ['React', reactColumn],
  ['HTML', htmlColumn],
];

test('renders a log named by aria-label with the package class', () => {
  const out = reactColumn(1);
  assert.match(out, /^<div[^>]*class="os-conversation"/);
  assert.match(out, /role="log"/);
  assert.match(out, /aria-label="Task"/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const sizes = (page) =>
  page.locator('.os-conversation').evaluate((el) => ({
    height: el.getBoundingClientRect().height,
    scroll: el.scrollHeight,
    client: el.clientHeight,
  }));

for (const [name, column] of FORMS) {
  test(`${name}: a flex column with a 10px gap and 12px block padding`, async () => {
    const page = await open(browser, `<div style="width:600px">${column(2)}</div>`);
    const got = await read(page, '.os-conversation', [
      'display',
      'flexDirection',
      'rowGap',
      'paddingTop',
      'paddingBottom',
      'overflowY',
    ]);
    assert.deepEqual(got, {
      display: 'flex',
      flexDirection: 'column',
      rowGap: '10px',
      paddingTop: '12px',
      paddingBottom: '12px',
      overflowY: 'auto',
    });
  });

  test(`${name}: scrolls on its own in a parent with a block height`, async () => {
    const page = await open(browser, `<div style="width:600px;height:240px">${column(12)}</div>`);
    const got = await sizes(page);
    assert.ok(got.height <= 240.5, `column is ${got.height} high`);
    assert.ok(got.scroll > got.client, 'the content overflows into its own scroll');
  });

  test(`${name}: scrolls on its own in a flex column parent with a height`, async () => {
    const page = await open(
      browser,
      `<div style="display:flex;flex-direction:column;width:600px;height:240px">${column(12)}<div style="flex:none;height:60px"></div></div>`,
    );
    const got = await sizes(page);
    assert.ok(Math.abs(got.height - 180) <= 0.5, `column is ${got.height} high`);
    assert.ok(got.scroll > got.client);
  });

  test(`${name}: with no parent height it shows every message`, async () => {
    const page = await open(browser, `<div style="width:600px">${column(6)}</div>`);
    const got = await sizes(page);
    assert.equal(got.scroll, got.client);
    assert.ok(got.height > 300);
  });
}

test('React and HTML give the column and its children the same geometry', async () => {
  const [a, b] = await Promise.all(
    FORMS.map(async ([, column]) => {
      const page = await open(browser, `<div style="width:600px">${column(4)}</div>`);
      return geometry(page);
    }),
  );
  assert.deepEqual(a, b);
  assert.equal(a.length, 1);
});
