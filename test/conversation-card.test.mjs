import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { Button, ConversationCard, Icon, Input } from '@iniz/ui';
import { h, read, render } from './support/conversation.mjs';
import { launch, open, token } from './support/styled-page.mjs';

// ConversationCard: a raised card where an agent asks a person something. Head, title, text, meta,
// children and actions, in that order, and an empty slot renders nothing.

const FULL = {
  mark: h(Icon, { name: 'status-attention' }),
  label: 'Question',
  time: '10:42',
  title: 'Which branch should I use?',
  text: 'The repository has two release branches.',
  meta: 'Asked by the agent',
  actions: [h(Input, { key: 'i', 'aria-label': 'Answer' }), h(Button, { key: 'b' }, 'Send')],
};
const card = (props = {}, ...children) =>
  render(h(ConversationCard, { ...FULL, ...props }, ...children));

test('renders head, title, text, meta, children and actions in that order', () => {
  const out = card({}, h('div', { id: 'extra' }, 'Extra'));
  const order = [
    'os-conversation-card-head',
    'os-conversation-card-title',
    'os-conversation-card-text',
    'os-conversation-card-meta',
    'id="extra"',
    'os-conversation-card-actions',
  ].map((needle) => out.indexOf(needle));
  assert.ok(
    order.every((i) => i >= 0),
    String(order),
  );
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  assert.match(out, /^<section /);
});

test('the head holds the mark, then the label, then the time', () => {
  const out = card();
  const head = out.match(/<div class="os-conversation-card-head">(.*?)<\/div>/)[1];
  const at = ['card-mark', 'card-label', 'card-time'].map((n) =>
    head.indexOf('os-conversation-' + n),
  );
  assert.ok(
    at.every((i) => i >= 0),
    String(at),
  );
  assert.deepEqual(
    at,
    [...at].sort((a, b) => a - b),
  );
});

test('the section is labelled by its title, or by its label with no title', () => {
  const withTitle = card();
  const titleId = withTitle.match(/<h3 class="os-conversation-card-title" id="([^"]+)"/)[1];
  assert.match(withTitle, new RegExp('<section[^>]* aria-labelledby="' + titleId + '"'));
  const noTitle = card({ title: undefined });
  const labelId = noTitle.match(/<span class="os-conversation-card-label" id="([^"]+)"/)[1];
  assert.match(noTitle, new RegExp('<section[^>]* aria-labelledby="' + labelId + '"'));
  assert.doesNotMatch(noTitle, /<h\d/);
});

test('the title is an h3 unless headingLevel says otherwise', () => {
  assert.match(card(), /<h3 class="os-conversation-card-title"/);
  assert.match(card({ headingLevel: 2 }), /<h2 class="os-conversation-card-title"/);
  assert.match(card({ headingLevel: 4 }), /<h4 class="os-conversation-card-title"/);
});

test('an empty slot renders nothing, and tone is neutral by default', () => {
  const out = render(h(ConversationCard, { label: 'Question' }));
  for (const slot of ['mark', 'time', 'title', 'text', 'meta', 'actions']) {
    assert.doesNotMatch(out, new RegExp('os-conversation-card-' + slot), slot);
  }
  assert.match(out, /data-tone="neutral"/);
  assert.match(card({ tone: 'attention' }), /data-tone="attention"/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const CARD = '.os-conversation-card';
const frame = (width, body) => '<div style="width:' + width + 'px">' + body + '</div>';

test('the card is a raised sheet on a 6px grid with 12px padding', async () => {
  const page = await open(browser, frame(480, card()));
  const got = await read(page, CARD, [
    'display',
    'rowGap',
    'paddingTop',
    'paddingLeft',
    'borderTopLeftRadius',
    'backgroundColor',
    'boxShadow',
  ]);
  assert.equal(got.display, 'grid');
  assert.equal(got.rowGap, '6px');
  assert.equal(got.paddingTop, '12px');
  assert.equal(got.paddingLeft, '12px');
  assert.equal(got.borderTopLeftRadius, await token(page, 'radius-sheet', 'borderTopLeftRadius'));
  assert.equal(got.backgroundColor, await token(page, 'raised'));
  assert.equal(got.boxShadow, await token(page, 'shadow-sheet', 'boxShadow'));
});

test('the head is a centred 12px/16px strong line with the 14px mark first and the time last', async () => {
  const page = await open(browser, frame(480, card()));
  const head = await read(page, '.os-conversation-card-head', [
    'display',
    'alignItems',
    'columnGap',
    'fontSize',
    'lineHeight',
    'fontWeight',
    'color',
  ]);
  assert.deepEqual(head, {
    display: 'flex',
    alignItems: 'center',
    columnGap: '8px',
    fontSize: '12px',
    lineHeight: '16px',
    fontWeight: '480',
    color: await token(page, 'text', 'color'),
  });
  const box = await page.locator('.os-conversation-card-head').evaluate((el) => {
    const r = (n) => el.querySelector(n).getBoundingClientRect();
    const own = el.getBoundingClientRect();
    return {
      headLeft: own.left,
      headRight: own.right,
      mark: r('.os-conversation-card-mark'),
      label: r('.os-conversation-card-label'),
      time: r('.os-conversation-card-time'),
      markShrink: globalThis.getComputedStyle(el.querySelector('.os-conversation-card-mark'))
        .flexShrink,
    };
  });
  assert.equal(box.mark.left, box.headLeft);
  assert.equal(box.mark.width, 14);
  assert.equal(box.markShrink, '0');
  assert.ok(box.label.left > box.mark.right);
  assert.ok(Math.abs(box.time.right - box.headRight) <= 0.5, 'time at the end of the head');
  assert.ok(box.time.left > box.label.right);
});

test('the time is mono, regular and muted at 12px/16px', async () => {
  const page = await open(browser, frame(480, card()));
  const got = await read(page, '.os-conversation-card-time', [
    'fontFamily',
    'fontWeight',
    'fontSize',
    'lineHeight',
    'color',
  ]);
  assert.equal(got.fontFamily, await token(page, 'font-mono', 'fontFamily'));
  assert.equal(got.fontWeight, '400');
  assert.equal(got.fontSize, '12px');
  assert.equal(got.lineHeight, '16px');
  assert.equal(got.color, await token(page, 'muted', 'color'));
});

test('the mark svg is muted when neutral and takes the accent when attention', async () => {
  for (const [tone, name] of [
    ['neutral', 'muted'],
    ['attention', 'accent'],
  ]) {
    const page = await open(browser, frame(480, card({ tone })));
    const got = await read(page, '.os-conversation-card-mark svg', ['color']);
    assert.equal(got.color, await token(page, name, 'color'), tone);
  }
});

test('the title, text and meta take their sizes, faces and colours', async () => {
  const page = await open(browser, frame(480, card()));
  const title = await read(page, '.os-conversation-card-title', [
    'marginTop',
    'fontFamily',
    'fontWeight',
    'fontSize',
    'lineHeight',
    'letterSpacing',
    'color',
    'textWrap',
  ]);
  assert.equal(title.marginTop, '0px');
  assert.equal(title.fontFamily, await token(page, 'font-title', 'fontFamily'));
  assert.equal(title.fontWeight, '600');
  assert.equal(title.fontSize, '15px');
  assert.equal(title.lineHeight, '20px');
  assert.equal(title.letterSpacing, '-0.15px');
  assert.equal(title.color, await token(page, 'ink', 'color'));
  assert.match(title.textWrap, /balance/);
  const text = await read(page, '.os-conversation-card-text', [
    'marginTop',
    'fontSize',
    'lineHeight',
    'color',
  ]);
  assert.deepEqual(text, {
    marginTop: '0px',
    fontSize: '13px',
    lineHeight: '18px',
    color: await token(page, 'muted', 'color'),
  });
  const meta = await read(page, '.os-conversation-card-meta', [
    'marginTop',
    'fontSize',
    'lineHeight',
    'color',
  ]);
  assert.deepEqual(meta, {
    marginTop: '0px',
    fontSize: '12px',
    lineHeight: '16px',
    color: await token(page, 'muted', 'color'),
  });
});

test('the text is never wider than 64ch', async () => {
  const long = 'word '.repeat(80);
  const page = await open(browser, frame(1000, card({ text: long })));
  const width = await page
    .locator('.os-conversation-card-text')
    .evaluate((el) => el.getBoundingClientRect().width);
  const ch = await page
    .locator('.os-conversation-card-text')
    .evaluate((el) => parseFloat(globalThis.getComputedStyle(el).maxWidth));
  assert.ok(width <= ch + 0.5 && width > 300, width + ' vs ' + ch);
});

test('children sit between the meta and the actions, untouched', async () => {
  const page = await open(
    browser,
    frame(480, card({}, h('p', { id: 'kid' }, 'A product paragraph'))),
  );
  const got = await page.evaluate(() => {
    const top = (sel) => globalThis.document.querySelector(sel).getBoundingClientRect().top;
    const kid = globalThis.document.getElementById('kid');
    return {
      meta: top('.os-conversation-card-meta'),
      kid: kid.getBoundingClientRect().top,
      actions: top('.os-conversation-card-actions'),
      parentIsCard: kid.parentElement.classList.contains('os-conversation-card'),
      hasClass: kid.hasAttribute('class'),
    };
  });
  assert.ok(got.meta < got.kid && got.kid < got.actions);
  assert.ok(got.parentIsCard);
  assert.equal(got.hasClass, false);
});

test('actions are a wrapping centred row 2px lower, and an input in it grows', async () => {
  const page = await open(browser, frame(480, card()));
  const row = await read(page, '.os-conversation-card-actions', [
    'display',
    'flexWrap',
    'alignItems',
    'columnGap',
    'rowGap',
    'marginTop',
  ]);
  assert.deepEqual(row, {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: '8px',
    rowGap: '8px',
    marginTop: '2px',
  });
  const input = await read(page, '.os-conversation-card-actions > input', [
    'flexGrow',
    'flexShrink',
    'flexBasis',
    'minWidth',
  ]);
  assert.deepEqual(input, {
    flexGrow: '1',
    flexShrink: '1',
    flexBasis: '160px',
    minWidth: '140px',
  });
  const wide = await page
    .locator('.os-conversation-card-actions > input')
    .evaluate((el) => el.getBoundingClientRect().width);
  assert.ok(wide > 250, 'the input takes the room the button leaves: ' + wide);
});

test('at 320px the actions row wraps and the input keeps its minimum', async () => {
  const actions = [
    h(Input, { key: 'i', 'aria-label': 'Answer' }),
    h(Button, { key: 'a' }, 'Send answer'),
    h(Button, { key: 'b' }, 'Skip'),
  ];
  const page = await open(browser, frame(320, card({ actions })));
  const got = await page.locator('.os-conversation-card-actions').evaluate((el) => {
    const kids = [...el.children].map((k) => k.getBoundingClientRect());
    return {
      tops: [...new Set(kids.map((r) => Math.round(r.top)))].length,
      input: kids[0].width,
      right: Math.max(...kids.map((r) => r.right)),
      box: el.getBoundingClientRect().right,
    };
  });
  assert.ok(got.tops >= 2, 'the buttons wrapped under the input: ' + got.tops);
  assert.ok(got.input >= 140, 'input ' + got.input);
  assert.ok(got.right <= got.box + 0.5, 'nothing leaves the row');
});

test('a card with only a label and a title is just a head and a title', async () => {
  const page = await open(
    browser,
    frame(480, render(h(ConversationCard, { label: 'Question', title: 'Ready?' }))),
  );
  const kids = await page.locator(CARD).evaluate((el) => [...el.children].map((k) => k.className));
  assert.deepEqual(kids, ['os-conversation-card-head', 'os-conversation-card-title']);
});

test('a long title wraps inside the card, and nothing scrolls sideways at 240px', async () => {
  const title =
    'Which of the two release branches should the agent open the pull request against '.repeat(2);
  const page = await open(
    browser,
    frame(240, card({ title, label: 'A question that needs a decision' })),
  );
  const got = await page.evaluate(() => {
    const doc = globalThis.document;
    const card = doc.querySelector('.os-conversation-card').getBoundingClientRect();
    const rights = [...doc.querySelectorAll('.os-conversation-card *')].map(
      (el) => el.getBoundingClientRect().right,
    );
    return {
      scroll: doc.documentElement.scrollWidth,
      client: doc.documentElement.clientWidth,
      card: card.right,
      widest: Math.max(...rights),
    };
  });
  assert.ok(got.scroll <= got.client, 'page scrolls sideways');
  assert.ok(got.widest <= got.card + 0.5, 'a part leaves the card');
});

test('the plain-HTML reference uses exactly the classes the React part renders', async () => {
  const fixture = await readFile(
    fileURLToPath(new URL('../src/components/Conversation/ConversationCard.html', import.meta.url)),
    'utf8',
  );
  const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
  const classes = (html) =>
    new Set([...html.matchAll(/\b(os-conversation-card[a-z-]*)\b/g)].map((m) => m[1]));
  const fromFixture = classes(fixture);
  const fromReact = classes(card({}, h('div')));
  assert.deepEqual([...fromFixture].sort(), [...fromReact].sort());
  for (const name of fromFixture) assert.ok(css.includes('.' + name), name);
});
