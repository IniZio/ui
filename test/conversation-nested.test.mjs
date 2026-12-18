import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ConversationActivity, ConversationMessage } from '@iniz/ui';
import { geometry, glyph, h, read, render } from './support/conversation.mjs';
import { launch, open, token } from './support/styled-page.mjs';

// A nested ConversationActivity folds a whole stretch of the conversation. Its body holds items,
// not detail lines, so it is a column with a start border and each item keeps its own style.

const LABEL = 'Worked for 38m · 13 steps';
const reactForm = (props = {}) =>
  render(
    h(
      ConversationActivity,
      { label: LABEL, glyph: 'history', nested: true, ...props },
      h(ConversationMessage, { from: 'agent' }, 'I found two images that pin the old version.'),
      h(
        ConversationActivity,
        { label: 'Read 2 files', glyph: 'file-text', defaultOpen: true },
        h('li', null, 'Dockerfile.ci'),
      ),
    ),
  );
const htmlForm = ({ defaultOpen } = {}) =>
  `<details class="os-conversation-activity" data-nested=""${defaultOpen ? ' open' : ''}><summary class="os-conversation-activity-summary">${glyph('history')}<span>${LABEL}</span>${glyph('chevron-right')}</summary><div class="os-conversation-activity-lines"><div class="os-conversation-message" data-from="agent">I found two images that pin the old version.</div><details class="os-conversation-activity" open><summary class="os-conversation-activity-summary">${glyph('file-text')}<span>Read 2 files</span>${glyph('chevron-right')}</summary><ul class="os-conversation-activity-lines"><li>Dockerfile.ci</li></ul></details></div></details>`;
const FORMS = [
  ['React', reactForm],
  ['HTML', htmlForm],
];

test('nested renders data-nested and a div body instead of a list', () => {
  const out = reactForm();
  assert.match(out, /^<details class="os-conversation-activity" data-nested=""/);
  assert.match(out, /<\/summary><div class="os-conversation-activity-lines">/);
  assert.doesNotMatch(reactForm({ nested: undefined }), /data-nested/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const BODY = '.os-conversation-activity[data-nested] > .os-conversation-activity-lines';

for (const [name, form] of FORMS) {
  test(`${name}: opened, the body is a column with a start border`, async () => {
    const page = await open(browser, form({ defaultOpen: true }));
    const got = await read(page, BODY, [
      'display',
      'flexDirection',
      'rowGap',
      'marginTop',
      'marginRight',
      'marginBottom',
      'marginLeft',
      'paddingLeft',
      'borderLeftWidth',
      'borderLeftStyle',
      'borderLeftColor',
      'borderTopWidth',
    ]);
    assert.deepEqual(got, {
      display: 'flex',
      flexDirection: 'column',
      rowGap: '10px',
      marginTop: '6px',
      marginRight: '0px',
      marginBottom: '2px',
      marginLeft: '6px',
      paddingLeft: '12px',
      borderLeftWidth: '1px',
      borderLeftStyle: 'solid',
      borderLeftColor: await token(page, 'line', 'color'),
      borderTopWidth: '0px',
    });
  });

  test(`${name}: the nested items keep their own style`, async () => {
    const page = await open(browser, form({ defaultOpen: true }));
    const message = await read(page, '.os-conversation-message', [
      'fontFamily',
      'fontSize',
      'lineHeight',
      'color',
    ]);
    assert.deepEqual(message, {
      fontFamily: await token(page, 'font-text', 'fontFamily'),
      fontSize: '13px',
      lineHeight: '20px',
      color: await token(page, 'text', 'color'),
    });
    const inner = '.os-conversation-activity .os-conversation-activity';
    assert.deepEqual(await read(page, `${inner} > summary`, ['color', 'fontSize', 'lineHeight']), {
      color: await token(page, 'muted', 'color'),
      fontSize: '12px',
      lineHeight: '18px',
    });
    const lines = await read(page, `${inner} > ul`, [
      'fontFamily',
      'color',
      'paddingLeft',
      'borderLeftWidth',
    ]);
    assert.deepEqual(lines, {
      fontFamily: await token(page, 'font-mono', 'fontFamily'),
      color: await token(page, 'muted', 'color'),
      paddingLeft: '19px',
      borderLeftWidth: '0px',
    });
  });

  test(`${name}: a closed nested activity hides its body and opens from the keyboard`, async () => {
    const page = await open(browser, form());
    assert.equal(await page.locator(BODY).isVisible(), false);
    await page.locator('.os-conversation-activity-summary').first().focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator(BODY).isVisible(), true);
  });
}

test('React and HTML give a nested activity the same geometry, closed and open', async () => {
  for (const defaultOpen of [false, true]) {
    const [a, b] = await Promise.all(
      FORMS.map(async ([, form]) => geometry(await open(browser, form({ defaultOpen })))),
    );
    assert.deepEqual(a, b, `open ${defaultOpen}`);
  }
});
