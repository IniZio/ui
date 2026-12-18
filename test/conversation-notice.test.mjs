import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { ConversationCard, ConversationNotice, Icon } from '@iniz/ui';
import { h, paint, read, render } from './support/conversation.mjs';
import { launch, open, token } from './support/styled-page.mjs';

// ConversationNotice: a quiet card that reports a state, a wait or a failure. A mark column, a content
// column with the title, its action, the text and the children, and a detail block across both.

const MARK = h(Icon, { name: 'status-wait' });
const FULL = {
  mark: MARK,
  title: 'Waiting for the runner',
  action: h('a', { href: '#status' }, 'View status'),
  text: 'It usually takes under a minute.',
  detail: 'queue: ci-linux\nposition: 3',
};
const notice = (props = {}, ...children) =>
  render(h(ConversationNotice, { ...FULL, ...props }, ...children));
const frame = (width, body) => '<div style="width:' + width + 'px">' + body + '</div>';
const NOTICE = '.os-conversation-notice';

test('a plain notice is a status, a bad notice an alert, and a given role wins', () => {
  assert.match(notice(), /^<div [^>]*role="status"/);
  assert.match(notice({ tone: 'bad' }), /^<div [^>]*role="alert"/);
  assert.match(notice({ tone: 'bad', role: 'status' }), /^<div [^>]*role="status"/);
  assert.match(notice({ role: 'alert' }), /^<div [^>]*role="alert"/);
  assert.match(notice(), /data-tone="plain"/);
});

test('the parts come in order: mark, title, action, text, children, detail', () => {
  const out = notice({}, h('div', { key: 'kid', id: 'kid' }, 'Child'));
  const order = [
    'os-conversation-notice-mark',
    'os-conversation-notice-title',
    'os-conversation-notice-action',
    'os-conversation-notice-text',
    'id="kid"',
    'os-conversation-notice-detail',
  ].map((needle) => out.indexOf(needle));
  assert.ok(
    order.every((i) => i >= 0),
    String(order),
  );
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  assert.match(out, /<pre class="os-conversation-notice-detail">/);
});

test('the action link takes the package class and an empty slot renders nothing', () => {
  assert.match(notice(), /<a href="#status" class="os-conversation-notice-link">/);
  const bare = render(h(ConversationNotice, { title: 'Done' }));
  for (const slot of ['mark', 'action', 'text', 'body', 'detail']) {
    assert.doesNotMatch(bare, new RegExp('os-conversation-notice-' + slot), slot);
  }
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

test('the card is a two column grid with a raised fill, an inset line and no drop shadow', async () => {
  const page = await open(browser, frame(480, notice()));
  const got = await read(page, NOTICE, [
    'display',
    'columnGap',
    'rowGap',
    'paddingTop',
    'paddingLeft',
    'borderTopLeftRadius',
    'backgroundColor',
    'boxShadow',
  ]);
  assert.equal(got.display, 'grid');
  assert.equal(got.columnGap, '8px');
  assert.equal(got.rowGap, '4px');
  assert.equal(got.paddingTop, '10px');
  assert.equal(got.paddingLeft, '12px');
  assert.equal(got.borderTopLeftRadius, await token(page, 'radius-sheet', 'borderTopLeftRadius'));
  assert.equal(got.backgroundColor, await token(page, 'raised'));
  assert.equal(got.boxShadow, (await paint(page, 'var(--os-line)')) + ' 0px 0px 0px 1px inset');
  const cols = await page.locator(NOTICE).evaluate((el) => {
    return globalThis.getComputedStyle(el).gridTemplateColumns.split(' ').length;
  });
  assert.equal(cols, 2);
});

test('with no mark it is one column and the title starts at the padding', async () => {
  const page = await open(browser, frame(480, notice({ mark: undefined })));
  const got = await page.locator(NOTICE).evaluate((el) => {
    const box = el.getBoundingClientRect();
    const title = el.querySelector('.os-conversation-notice-title').getBoundingClientRect();
    return {
      cols: globalThis.getComputedStyle(el).gridTemplateColumns.split(' ').length,
      offset: title.left - box.left,
    };
  });
  assert.equal(got.cols, 1);
  assert.equal(got.offset, 12);
});

test('the mark is centred on the title first line, even when the title wraps', async () => {
  const title = 'Waiting for a runner to pick up this job from the shared queue '.repeat(3);
  const page = await open(browser, frame(300, notice({ title })));
  const got = await page.locator(NOTICE).evaluate((el) => {
    const mark = el.querySelector('.os-conversation-notice-mark svg').getBoundingClientRect();
    const range = globalThis.document.createRange();
    range.selectNodeContents(el.querySelector('.os-conversation-notice-title'));
    const first = range.getClientRects()[0];
    return {
      mark: mark.top + mark.height / 2,
      line: first.top + first.height / 2,
      size: mark.width,
    };
  });
  assert.ok(Math.abs(got.mark - got.line) <= 1, JSON.stringify(got));
  assert.equal(got.size, 14);
});

test('the title is strong 13px/18px and the action follows it inline, 12px and muted', async () => {
  const page = await open(browser, frame(480, notice()));
  const title = await read(page, '.os-conversation-notice-title', [
    'fontWeight',
    'fontSize',
    'lineHeight',
  ]);
  assert.deepEqual(title, { fontWeight: '480', fontSize: '13px', lineHeight: '18px' });
  const action = await read(page, '.os-conversation-notice-link', [
    'fontSize',
    'color',
    'textDecorationLine',
  ]);
  assert.equal(action.fontSize, '12px');
  assert.equal(action.color, await token(page, 'muted', 'color'));
  assert.equal(action.textDecorationLine, 'none');
  await page.locator('.os-conversation-notice-link').hover();
  const hover = await read(page, '.os-conversation-notice-link', ['textDecorationLine']);
  assert.equal(hover.textDecorationLine, 'underline');
  const gap = await page.locator(NOTICE).evaluate((el) => {
    const range = globalThis.document.createRange();
    range.selectNodeContents(el.querySelector('.os-conversation-notice-title'));
    const t = range.getBoundingClientRect();
    const a = el.querySelector('.os-conversation-notice-action').getBoundingClientRect();
    return { gap: a.left - t.right, sameLine: Math.abs(a.top - t.top) < 4 };
  });
  assert.ok(Math.abs(gap.gap - 8) <= 0.5 && gap.sameLine, JSON.stringify(gap));
});

test('a button action takes the same package look', async () => {
  const page = await open(
    browser,
    frame(480, notice({ action: h('button', { type: 'button' }, 'Retry') })),
  );
  const got = await read(page, '.os-conversation-notice-link', [
    'fontSize',
    'color',
    'backgroundColor',
    'borderTopWidth',
  ]);
  assert.equal(got.fontSize, '12px');
  assert.equal(got.color, await token(page, 'muted', 'color'));
  assert.equal(got.backgroundColor, 'rgba(0, 0, 0, 0)');
  assert.equal(got.borderTopWidth, '0px');
});

test('the text sits under the title, in the content column', async () => {
  const page = await open(browser, frame(480, notice()));
  const got = await page.locator(NOTICE).evaluate((el) => {
    const left = (node) => {
      const range = globalThis.document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect().left;
    };
    const p = el.querySelector('.os-conversation-notice-text');
    return {
      title: left(el.querySelector('.os-conversation-notice-title')),
      text: left(p),
      top: p.getBoundingClientRect().top,
      head: el.querySelector('.os-conversation-notice-head').getBoundingClientRect().bottom,
      font:
        globalThis.getComputedStyle(p).fontSize + '/' + globalThis.getComputedStyle(p).lineHeight,
      margin: globalThis.getComputedStyle(p).marginTop,
    };
  });
  assert.ok(Math.abs(got.title - got.text) <= 0.5, JSON.stringify(got));
  assert.equal(got.font, '13px/18px');
  assert.equal(got.margin, '0px');
  assert.equal(got.top - got.head, 4);
});

test('a child element keeps its own margin, and the card sets none on it', async () => {
  const page = await open(
    browser,
    frame(480, notice({}, h('p', { key: 'a', id: 'kid' }, 'Product text'))),
  );
  const got = await page.evaluate(() => {
    const kid = globalThis.document.getElementById('kid');
    const cs = globalThis.getComputedStyle(kid);
    return {
      kid: cs.marginTop + ' ' + cs.marginBottom,
      browser: cs.fontSize + ' ' + cs.fontSize,
      inBody: kid.parentElement.classList.contains('os-conversation-notice-body'),
      hasClass: kid.hasAttribute('class'),
    };
  });
  assert.equal(got.kid, got.browser, 'the browser default of 1em');
  assert.ok(got.inBody);
  assert.equal(got.hasClass, false);
});

test('the rows between title, text, children and detail are 4px each', async () => {
  const page = await open(
    browser,
    frame(480, notice({}, h('div', { key: 'k', id: 'kid' }, 'Child'))),
  );
  const gaps = await page.locator(NOTICE).evaluate((el) => {
    const box = (sel) => el.querySelector(sel).getBoundingClientRect();
    const rows = [
      box('.os-conversation-notice-head'),
      box('.os-conversation-notice-text'),
      box('#kid'),
      box('.os-conversation-notice-detail'),
    ];
    return rows.slice(1).map((r, i) => r.top - rows[i].bottom);
  });
  assert.deepEqual(gaps, [4, 4, 4]);
});

test('the card label and the notice title take the strong weight of the page', async () => {
  const page = await open(
    browser,
    frame(
      480,
      notice() +
        render(h(ConversationCard, { label: 'Question', title: 'Which branch should I use?' })),
    ),
  );
  await page.addStyleTag({ content: '@layer os.tokens { :root { --k-weight-strong: 600; } }' });
  const strong = await token(page, 'weight-strong', 'fontWeight');
  assert.equal(strong, '600');
  const title = await read(page, '.os-conversation-notice-title', ['fontWeight']);
  const label = await read(page, '.os-conversation-card-label', ['fontWeight']);
  assert.equal(title.fontWeight, strong);
  assert.equal(label.fontWeight, strong);
});

test('the detail is a mono well across both columns', async () => {
  const page = await open(browser, frame(480, notice()));
  const got = await page.locator(NOTICE).evaluate((el) => {
    const box = el.getBoundingClientRect();
    const pre = el.querySelector('pre');
    const r = pre.getBoundingClientRect();
    const cs = globalThis.getComputedStyle(pre);
    return {
      left: r.left - box.left,
      right: box.right - r.right,
      margin: cs.marginTop,
      padding: cs.paddingTop + ' ' + cs.paddingLeft,
      font: cs.fontSize + '/' + cs.lineHeight,
      white: cs.whiteSpace,
      wrap: cs.overflowWrap,
      face: cs.fontFamily,
      bg: cs.backgroundColor,
      radius: cs.borderTopLeftRadius,
    };
  });
  assert.equal(got.left, 12);
  assert.equal(got.right, 12);
  assert.equal(got.margin, '0px');
  assert.equal(got.padding, '8px 8px');
  assert.equal(got.font, '12px/18px');
  assert.equal(got.white, 'pre-wrap');
  assert.equal(got.wrap, 'anywhere');
  assert.equal(got.face, await token(page, 'font-mono', 'fontFamily'));
  assert.equal(got.bg, await token(page, 'well'));
  assert.equal(got.radius, await token(page, 'radius-control', 'borderTopLeftRadius'));
});

test('a 120-character title wraps as text and stays inside the card', async () => {
  const title = ('Could not reach the build runner after three attempts ' + 'x'.repeat(70)).slice(
    0,
    120,
  );
  assert.equal(title.length, 120);
  const page = await open(browser, frame(320, notice({ title })));
  const got = await page.locator(NOTICE).evaluate((el) => {
    const box = el.getBoundingClientRect();
    const t = el.querySelector('.os-conversation-notice-title');
    return {
      lines: t.getClientRects().length,
      height: t.getBoundingClientRect().height,
      right: t.getBoundingClientRect().right,
      box: box.right,
      action: el.querySelector('.os-conversation-notice-action').getBoundingClientRect().right,
    };
  });
  assert.ok(got.height > 18, 'wrapped: ' + got.height);
  assert.ok(got.right <= got.box + 0.5, 'the title stays in the card');
  assert.ok(got.action <= got.box + 0.5, 'the action stays in the card');
});

test('tone bad: alert role, the line, the title and the mark take the bad token', async () => {
  const page = await open(
    browser,
    frame(480, notice({ tone: 'bad', mark: h(Icon, { name: 'status-bad' }) })),
  );
  assert.equal(await page.locator(NOTICE).getAttribute('role'), 'alert');
  const line = await paint(page, 'color-mix(in srgb, var(--os-bad) 30%, transparent)');
  const root = await read(page, NOTICE, ['boxShadow']);
  assert.equal(root.boxShadow, line + ' 0px 0px 0px 1px inset');
  const bad = await token(page, 'bad', 'color');
  assert.equal((await read(page, '.os-conversation-notice-title', ['color'])).color, bad);
  assert.equal((await read(page, '.os-conversation-notice-mark svg', ['color'])).color, bad);
});

test('tone plain: the mark svg is muted', async () => {
  const page = await open(browser, frame(480, notice()));
  const got = await read(page, '.os-conversation-notice-mark svg', ['color']);
  assert.equal(got.color, await token(page, 'muted', 'color'));
});

test('nothing scrolls sideways at 240px, with a long unbroken detail and title', async () => {
  const page = await open(
    browser,
    frame(
      240,
      notice({
        title: 'A'.repeat(90),
        detail: 'https://example.com/' + 'segment/'.repeat(30),
      }),
    ),
  );
  const got = await page.evaluate(() => {
    const doc = globalThis.document;
    const card = doc.querySelector('.os-conversation-notice').getBoundingClientRect();
    const rights = [...doc.querySelectorAll('.os-conversation-notice *')].map(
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
    fileURLToPath(new URL('../src/components/Conversation/Conversation.html', import.meta.url)),
    'utf8',
  );
  const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
  const classes = (html) =>
    new Set([...html.matchAll(/\b(os-conversation-notice[a-z-]*)\b/g)].map((m) => m[1]));
  const fromFixture = classes(fixture);
  const fromReact = classes(notice());
  assert.deepEqual([...fromFixture].sort(), [...fromReact].sort());
  for (const name of fromFixture) assert.ok(css.includes('.' + name), name);
});
