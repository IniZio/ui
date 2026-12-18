import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ConversationStatus, Icon } from '@iniz/ui';
import { geometry, glyph, h, read, render } from './support/conversation.mjs';
import { launch, open, token } from './support/styled-page.mjs';

// ConversationStatus: the one status line under the items. A 32px muted line with an optional lead
// picture before the text.

const reactForm = (lead) =>
  render(
    h(
      ConversationStatus,
      lead ? { lead: h(Icon, { name: 'status-run' }) } : {},
      'Working on step 2 of 3',
    ),
  );
const htmlForm = (lead) =>
  `<p class="os-conversation-status">${lead ? `<span class="os-conversation-status-lead">${glyph('status-run')}</span>` : ''}<span>Working on step 2 of 3</span></p>`;
const FORMS = [
  ['React', reactForm],
  ['HTML', htmlForm],
];

test('renders a paragraph, with the lead in its own span before the text', () => {
  assert.match(
    reactForm(false),
    /^<p class="os-conversation-status"><span>Working on step 2 of 3<\/span><\/p>$/,
  );
  assert.match(
    reactForm(true),
    /^<p class="os-conversation-status"><span class="os-conversation-status-lead"><svg[^>]*data-glyph="status-run"[^>]*>.*<\/svg><\/span><span>Working on step 2 of 3<\/span><\/p>$/,
  );
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const STATUS = '.os-conversation-status';

for (const [name, form] of FORMS) {
  test(`${name}: a 32px flex line, centred, 6px gap, muted 13px/18px`, async () => {
    const page = await open(browser, `<div style="width:600px">${form(true)}</div>`);
    const got = await read(page, STATUS, [
      'display',
      'alignItems',
      'columnGap',
      'minHeight',
      'marginTop',
      'color',
      'fontSize',
      'lineHeight',
    ]);
    assert.deepEqual(got, {
      display: 'flex',
      alignItems: 'center',
      columnGap: '6px',
      minHeight: '32px',
      marginTop: '0px',
      color: await token(page, 'muted', 'color'),
      fontSize: '13px',
      lineHeight: '18px',
    });
    const height = await page.locator(STATUS).evaluate((el) => el.getBoundingClientRect().height);
    assert.equal(height, 32);
  });

  test(`${name}: the lead sits before the text, 6px away, and does not shrink`, async () => {
    const page = await open(browser, `<div style="width:200px">${form(true)}</div>`);
    const got = await page.locator(STATUS).evaluate((el) => {
      const lead = el.querySelector('.os-conversation-status-lead');
      const lr = lead.getBoundingClientRect();
      const range = globalThis.document.createRange();
      range.selectNodeContents(el.lastElementChild);
      const tr = range.getBoundingClientRect();
      return {
        flex: globalThis.getComputedStyle(lead).flexShrink,
        gap: tr.left - lr.right,
        lead: lr.left - el.getBoundingClientRect().left,
      };
    });
    assert.equal(got.flex, '0');
    assert.ok(Math.abs(got.gap - 6) <= 0.5, `gap ${got.gap}`);
    assert.equal(got.lead, 0);
  });

  test(`${name}: under a coarse pointer the line stays 13px/18px and 32px high`, async () => {
    const page = await open(browser, `<div style="width:600px">${form(false)}</div>`, {
      touch: true,
    });
    assert.deepEqual(await read(page, STATUS, ['fontSize', 'lineHeight', 'minHeight']), {
      fontSize: '13px',
      lineHeight: '18px',
      minHeight: '32px',
    });
  });
}

test('React and HTML give the status line the same geometry', async () => {
  for (const lead of [false, true]) {
    const [a, b] = await Promise.all(
      FORMS.map(async ([, form]) =>
        geometry(await open(browser, `<div style="width:600px">${form(lead)}</div>`)),
      ),
    );
    assert.deepEqual(a, b, `lead ${lead}`);
  }
});
