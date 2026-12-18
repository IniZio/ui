import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ConversationActivity } from '@iniz/ui';
import { geometry, glyph, h, read, render } from './support/conversation.mjs';
import { launch, open, token } from './support/styled-page.mjs';

// ConversationActivity: a folded line that opens. The summary holds a glyph, the label and a
// chevron that turns when open. Running and failed swap the leading glyph, and only failed
// changes the colour.

const LINES = ['Dockerfile.ci', 'ci/node-image.yml'];
const LABEL = 'Read 2 files';
const GLYPH = { running: 'status-run', failed: 'status-bad' };
const reactForm = (props = {}) =>
  render(
    h(
      ConversationActivity,
      { label: LABEL, glyph: 'file-text', ...props },
      ...LINES.map((line) => h('li', { key: line }, line)),
    ),
  );
const htmlForm = ({ status, defaultOpen } = {}) => {
  const lead = glyph(GLYPH[status] ?? 'file-text');
  const attrs = `${status ? ` data-status="${status}"` : ''}${defaultOpen ? ' open' : ''}`;
  return `<details class="os-conversation-activity"${attrs}><summary class="os-conversation-activity-summary">${lead}<span>${LABEL}</span>${glyph('chevron-right')}</summary><ul class="os-conversation-activity-lines">${LINES.map((l) => `<li>${l}</li>`).join('')}</ul></details>`;
};
const FORMS = [
  ['React', reactForm],
  ['HTML', htmlForm],
];

test('renders a details with a summary and a list of lines', () => {
  const out = reactForm();
  assert.match(out, /^<details class="os-conversation-activity">/);
  assert.match(out, /<summary class="os-conversation-activity-summary">/);
  assert.match(out, /<ul class="os-conversation-activity-lines"><li>Dockerfile.ci<\/li>/);
  assert.doesNotMatch(out, / open/);
  assert.doesNotMatch(out, /data-status/);
});

test('the summary ends in a chevron-right and leads with the glyph', () => {
  const glyphs = [...reactForm().matchAll(/data-glyph="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(glyphs, ['file-text', 'chevron-right']);
});

test('running leads with the running status glyph, failed with the bad one', () => {
  const lead = (status) => [...reactForm({ status }).matchAll(/data-glyph="([a-z-]+)"/g)][0][1];
  assert.equal(lead(undefined), 'file-text');
  assert.equal(lead('running'), 'status-run');
  assert.equal(lead('failed'), 'status-bad');
  assert.match(reactForm({ status: 'failed' }), /data-status="failed"/);
});

test('defaultOpen renders the details open', () => {
  assert.match(
    reactForm({ defaultOpen: true }),
    /^<details class="os-conversation-activity" open=""/,
  );
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const SUMMARY = '.os-conversation-activity-summary';
const isOpen = (page) => page.locator('.os-conversation-activity').evaluate((el) => el.open);
const turn = (page) => read(page, `${SUMMARY} > svg:last-child`, ['rotate']);

for (const [name, form] of FORMS) {
  test(`${name}: Enter and Space on the summary open and close it, and the chevron turns`, async () => {
    const page = await open(browser, form());
    assert.equal(await isOpen(page), false);
    assert.equal((await turn(page)).rotate, 'none');
    await page.locator(SUMMARY).focus();
    await page.keyboard.press('Enter');
    assert.equal(await isOpen(page), true);
    assert.equal((await turn(page)).rotate, '90deg');
    await page.keyboard.press('Space');
    assert.equal(await isOpen(page), false);
    assert.equal((await turn(page)).rotate, 'none');
    await page.keyboard.press('Space');
    assert.equal(await isOpen(page), true);
    await page.keyboard.press('Enter');
    assert.equal(await isOpen(page), false);
  });

  test(`${name}: the summary is a muted 12px/18px line of 13px glyphs, 6px apart`, async () => {
    const page = await open(browser, form({ defaultOpen: true }));
    const got = await read(page, SUMMARY, [
      'display',
      'columnGap',
      'alignItems',
      'color',
      'fontSize',
      'lineHeight',
      'cursor',
    ]);
    assert.deepEqual(got, {
      display: 'inline-flex',
      columnGap: '6px',
      alignItems: 'center',
      color: await token(page, 'muted', 'color'),
      fontSize: '12px',
      lineHeight: '18px',
      cursor: 'pointer',
    });
    const sizes = await page.locator(`${SUMMARY} > svg`).evaluateAll((all) =>
      all.map((el) => {
        const r = el.getBoundingClientRect();
        return [r.width, r.height];
      }),
    );
    assert.deepEqual(sizes, [
      [13, 13],
      [13, 13],
    ]);
  });

  test(`${name}: the lines are a mono 12px/18px muted list, indented 19px, with a 4px gap above`, async () => {
    const page = await open(browser, form({ defaultOpen: true }));
    const got = await read(page, '.os-conversation-activity-lines', [
      'marginTop',
      'paddingLeft',
      'listStyleType',
      'color',
      'fontFamily',
      'fontSize',
      'lineHeight',
    ]);
    assert.deepEqual(got, {
      marginTop: '4px',
      paddingLeft: '19px',
      listStyleType: 'none',
      color: await token(page, 'muted', 'color'),
      fontFamily: await token(page, 'font-mono', 'fontFamily'),
      fontSize: '12px',
      lineHeight: '18px',
    });
  });

  test(`${name}: running and failed change the glyph, and only failed changes the colour`, async () => {
    const colours = {};
    const lead = {};
    for (const status of [undefined, 'running', 'failed']) {
      const page = await open(browser, form({ status }));
      colours[status] = (await read(page, SUMMARY, ['color'])).color;
      lead[status] = await page.locator(`${SUMMARY} > svg:first-child`).getAttribute('data-glyph');
    }
    const muted = await token(await open(browser, form()), 'muted', 'color');
    const text = await token(await open(browser, form()), 'text', 'color');
    assert.deepEqual(lead, { undefined: 'file-text', running: 'status-run', failed: 'status-bad' });
    assert.equal(colours.undefined, muted);
    assert.equal(colours.running, muted);
    assert.equal(colours.failed, text);
    assert.notEqual(muted, text);
  });

  test(`${name}: under a coarse pointer the summary and lines take the touch small size`, async () => {
    const page = await open(browser, form({ defaultOpen: true }), { touch: true });
    assert.deepEqual(await read(page, SUMMARY, ['fontSize', 'lineHeight']), {
      fontSize: '13px',
      lineHeight: '18px',
    });
    assert.deepEqual(
      await read(page, '.os-conversation-activity-lines', ['fontSize', 'lineHeight']),
      {
        fontSize: '13px',
        lineHeight: '18px',
      },
    );
  });
}

test('React and HTML give the activity the same geometry, closed and open', async () => {
  for (const opts of [
    {},
    { defaultOpen: true },
    { status: 'running', defaultOpen: true },
    { status: 'failed' },
  ]) {
    const [a, b] = await Promise.all(
      FORMS.map(async ([, form]) => geometry(await open(browser, form(opts)))),
    );
    assert.deepEqual(a, b, JSON.stringify(opts));
  }
});
