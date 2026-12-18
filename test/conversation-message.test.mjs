import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Conversation, ConversationMessage } from '@iniz/ui';
import { geometry, h, paint, read, render } from './support/conversation.mjs';
import { launch, open, token } from './support/styled-page.mjs';

// ConversationMessage: a person's message is a tinted box at the end side, the agent's text has no
// box. Both read at the package body size on a 20px line, with inline code in mono.

const LONG = 'A long line of text that fills the column and wraps onto more lines. '.repeat(10);
const CODE = 'Run <code>pnpm test</code> first.';
const reactBody = (from, inner) =>
  render(
    h(
      Conversation,
      { 'aria-label': 'Task' },
      h(ConversationMessage, { from, dangerouslySetInnerHTML: { __html: inner } }),
    ),
  );
const htmlBody = (from, inner) =>
  `<div class="os-conversation" role="log" aria-label="Task"><div class="os-conversation-message" data-from="${from}">${inner}</div></div>`;
const FORMS = [
  ['React', reactBody],
  ['HTML', htmlBody],
];

test('from renders as data-from', () => {
  assert.match(reactBody('person', 'Hi'), /class="os-conversation-message" data-from="person"/);
  assert.match(reactBody('agent', 'Hi'), /class="os-conversation-message" data-from="agent"/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const PAGE = (body) => `<div style="width:600px">${body}</div>`;
const box = (page, selector = '.os-conversation-message') =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, width: r.width };
  });

for (const [name, form] of FORMS) {
  test(`${name}: a person's message is a tinted box at the end side, at most 85% wide`, async () => {
    const page = await open(browser, PAGE(form('person', LONG)));
    const got = await box(page);
    const column = await box(page, '.os-conversation');
    assert.ok(
      Math.abs(got.right - column.right) <= 0.5,
      `ends at ${got.right}, column at ${column.right}`,
    );
    assert.ok(Math.abs(got.width - 510) <= 0.5, `is ${got.width} wide`);
    const style = await read(page, '.os-conversation-message', [
      'paddingTop',
      'paddingRight',
      'paddingBottom',
      'paddingLeft',
      'borderTopLeftRadius',
      'backgroundColor',
      'color',
      'fontSize',
      'lineHeight',
    ]);
    assert.equal(style.paddingTop, '8px');
    assert.equal(style.paddingBottom, '8px');
    assert.equal(style.paddingLeft, '12px');
    assert.equal(style.paddingRight, '12px');
    assert.equal(style.borderTopLeftRadius, '14px');
    assert.equal(
      style.backgroundColor,
      await paint(page, 'color-mix(in oklch, var(--os-accent) 13%, transparent)'),
    );
    assert.notEqual(style.backgroundColor, 'rgba(0, 0, 0, 0)');
    assert.equal(style.color, await token(page, 'ink', 'color'));
    assert.equal(style.fontSize, '13px');
    assert.equal(style.lineHeight, '20px');
  });

  test(`${name}: a short person message hugs its text at the end side`, async () => {
    const page = await open(browser, PAGE(form('person', 'Upgrade Node.')));
    const got = await box(page);
    assert.ok(got.width < 200, `is ${got.width} wide`);
    assert.ok(Math.abs(got.right - (await box(page, '.os-conversation')).right) <= 0.5);
  });

  test(`${name}: the agent's text is unboxed, 64ch at most, in the body text colour`, async () => {
    const page = await open(browser, PAGE(form('agent', LONG)));
    const style = await read(page, '.os-conversation-message', [
      'paddingTop',
      'paddingLeft',
      'borderTopLeftRadius',
      'backgroundColor',
      'color',
      'fontSize',
      'lineHeight',
    ]);
    assert.equal(style.paddingTop, '0px');
    assert.equal(style.paddingLeft, '0px');
    assert.equal(style.borderTopLeftRadius, '0px');
    assert.equal(style.backgroundColor, 'rgba(0, 0, 0, 0)');
    assert.equal(style.color, await token(page, 'text', 'color'));
    assert.equal(style.fontSize, '13px');
    assert.equal(style.lineHeight, '20px');
    const got = await page.locator('.os-conversation-message').evaluate((el) => {
      const probe = globalThis.document.createElement('div');
      probe.style.width = '64ch';
      el.append(probe);
      const ch = probe.getBoundingClientRect().width;
      probe.remove();
      return { width: el.getBoundingClientRect().width, ch };
    });
    assert.ok(Math.abs(got.width - got.ch) <= 0.5, `${got.width} vs 64ch ${got.ch}`);
    assert.ok(got.width < 600);
    assert.equal((await box(page)).left, (await box(page, '.os-conversation')).left);
  });

  test(`${name}: inline code is mono at 12px`, async () => {
    const page = await open(browser, PAGE(form('agent', CODE)));
    const got = await read(page, '.os-conversation-message code', ['fontFamily', 'fontSize']);
    assert.equal(got.fontFamily, await token(page, 'font-mono', 'fontFamily'));
    assert.equal(got.fontSize, '12px');
  });

  test(`${name}: under a coarse pointer the text takes the touch body size`, async () => {
    const page = await open(browser, PAGE(form('person', CODE)), { touch: true });
    const got = await read(page, '.os-conversation-message', ['fontSize', 'lineHeight']);
    assert.deepEqual(got, { fontSize: '15px', lineHeight: '20px' });
    const code = await read(page, '.os-conversation-message code', ['fontSize']);
    assert.equal(code.fontSize, '13px');
  });
}

test('React and HTML give a message the same geometry in both forms', async () => {
  for (const from of ['person', 'agent']) {
    const [a, b] = await Promise.all(
      FORMS.map(async ([, form]) => geometry(await open(browser, PAGE(form(from, LONG + CODE))))),
    );
    assert.deepEqual(a, b, from);
  }
});
