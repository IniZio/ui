import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Conversation, ConversationActivity } from '@iniz/ui';
import { geometry, glyph, h, read, render } from './support/conversation.mjs';
import { launch, open } from './support/styled-page.mjs';

// ConversationActivity label: the summary is one line. A label longer than the column ends in an
// ellipsis, and the glyph and chevron keep their size and stay in the column.

const LONG = 'pnpm exec vitest run --coverage --reporter=verbose --bail '.repeat(4).slice(0, 300);
const SHORT = 'Read 2 files';
const COLUMN = 320;

const reactForm = (label, props = {}) =>
  render(
    h(
      Conversation,
      { 'aria-label': 'Task' },
      h(ConversationActivity, { label, glyph: 'terminal', ...props }, h('li', null, 'line')),
    ),
  );
const htmlForm = (label) =>
  '<div class="os-conversation" role="log" aria-label="Task"><details class="os-conversation-activity"><summary class="os-conversation-activity-summary">' +
  glyph('terminal') +
  '<span title="' +
  label +
  '">' +
  label +
  '</span>' +
  glyph('chevron-right') +
  '</summary><ul class="os-conversation-activity-lines"><li>line</li></ul></details></div>';
const FORMS = [
  ['React', reactForm],
  ['HTML', htmlForm],
];

test('a string label carries itself as the title of its span', () => {
  assert.match(reactForm(SHORT), /<span title="Read 2 files">Read 2 files<\/span>/);
});

test('a label that holds an element has no title, and a number label is text', () => {
  const rich = reactForm(h('b', null, 'Ran'));
  assert.match(rich, /<span><b>Ran<\/b><\/span>/);
  assert.match(reactForm(12), /<span title="12">12<\/span>/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const SUMMARY = '.os-conversation-activity-summary';
const PAGE = (body, width = COLUMN) => '<div style="width:' + width + 'px">' + body + '</div>';
const rect = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, width: r.width, height: r.height };
    });

for (const [name, form] of FORMS) {
  test(name + ': a 300-character label is one 18px line ending in an ellipsis', async () => {
    const page = await open(browser, PAGE(form(LONG)));
    const summary = await rect(page, SUMMARY);
    const column = await rect(page, '.os-conversation');
    assert.equal(summary.height, 18);
    assert.ok(summary.right <= column.right + 0.5, 'the summary stays in the column');
    assert.ok(Math.abs(summary.width - column.width) <= 0.5, 'a long label fills the column');
    const label = await read(page, SUMMARY + ' > span', ['textOverflow', 'whiteSpace', 'overflow']);
    assert.deepEqual(label, { textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' });
    const clipped = await page
      .locator(SUMMARY + ' > span')
      .evaluate((el) => el.scrollWidth > el.clientWidth);
    assert.ok(clipped, 'the label is cut');
    assert.equal(await page.locator(SUMMARY + ' > span').textContent(), LONG);
    assert.equal(await page.locator(SUMMARY + ' > span').getAttribute('title'), LONG);
  });

  test(
    name + ': with a long label the glyph and chevron are in the column at full size',
    async () => {
      const page = await open(browser, PAGE(form(LONG)));
      const column = await rect(page, '.os-conversation');
      const icons = await page.locator(SUMMARY + ' > svg').evaluateAll((all) =>
        all.map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, width: r.width, height: r.height };
        }),
      );
      assert.equal(icons.length, 2);
      for (const icon of icons) {
        assert.equal(icon.width, 13);
        assert.equal(icon.height, 13);
        assert.ok(icon.left >= column.left - 0.5 && icon.right <= column.right + 0.5);
      }
      const label = await rect(page, SUMMARY + ' > span');
      assert.ok(icons[0].right <= label.left + 0.5, 'the glyph is before the label');
      assert.ok(label.right <= icons[1].left + 0.5, 'the chevron is after the label');
      assert.ok(
        Math.abs(icons[1].right - column.right) <= 0.5,
        'the chevron sits at the column end',
      );
    },
  );

  test(name + ': a short label hugs its content and the chevron follows it', async () => {
    const page = await open(browser, PAGE(form(SHORT)));
    const summary = await rect(page, SUMMARY);
    const column = await rect(page, '.os-conversation');
    assert.ok(summary.width < column.width / 2, 'the summary is ' + summary.width + ' wide');
    const label = await rect(page, SUMMARY + ' > span');
    const chevron = await rect(page, SUMMARY + ' > svg:last-child');
    assert.ok(
      Math.abs(chevron.left - label.right - 6) <= 0.5,
      'the chevron is 6px after the label',
    );
    const clipped = await page
      .locator(SUMMARY + ' > span')
      .evaluate((el) => el.scrollWidth > el.clientWidth);
    assert.equal(clipped, false);
  });

  test(
    name + ': a long label stays one line in a narrow column under a coarse pointer',
    async () => {
      const page = await open(browser, PAGE(form(LONG), 260), { touch: true });
      const summary = await rect(page, SUMMARY);
      assert.equal(summary.height, 18);
      const column = await rect(page, '.os-conversation');
      assert.ok(summary.right <= column.right + 0.5);
    },
  );
}

test('React and HTML give a long and a short label the same geometry', async () => {
  for (const label of [LONG, SHORT]) {
    const [a, b] = await Promise.all(
      FORMS.map(async ([, form]) => geometry(await open(browser, PAGE(form(label))))),
    );
    assert.deepEqual(a, b, label.slice(0, 20));
  }
});
