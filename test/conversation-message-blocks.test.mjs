import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { Conversation, ConversationMessage } from '@iniz/ui';
import { geometry, h, paint, read, render } from './support/conversation.mjs';
import { launch, open, token } from './support/styled-page.mjs';

// ConversationMessage with prose holding rendered markdown: paragraphs, lists, code blocks, links,
// headings and quotes read as prose at the message's own text size, with no consumer CSS. The reset
// from base.css strips list markers and paragraph space, so every check also runs with it loaded.

const BASE = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/base.css')), 'utf8');
const CODE_LINE = 'docker build --build-arg NODE_VERSION=24 -f Dockerfile.ci .';
const MARKDOWN =
  '<p>Two images pin <code>node:22</code> and the <a href="#runner">runner notes</a> say why.</p>' +
  '<ul><li>First item</li><li>Second item<ul><li>Nested item</li></ul></li></ul>' +
  '<ol><li>Step one</li><li>Step two</li></ol>' +
  '<pre><code>' +
  CODE_LINE +
  '</code></pre>';
const LONG_WORD = 'a1b2c3d4e5'.repeat(12);

const reactBody = (from, inner, prose = true) =>
  render(
    h(
      Conversation,
      { 'aria-label': 'Task' },
      h(ConversationMessage, { from, prose, dangerouslySetInnerHTML: { __html: inner } }),
    ),
  );
const htmlBody = (from, inner, prose = true) =>
  '<div class="os-conversation" role="log" aria-label="Task"><div class="os-conversation-message" data-from="' +
  from +
  (prose ? '" data-prose>' : '">') +
  inner +
  '</div></div>';
const FORMS = [
  ['React', reactBody],
  ['HTML', htmlBody],
];
const HOSTS = [
  ['alone', (body) => body],
  ['after the reset', (body) => '<style>' + BASE + '</style>' + body],
];

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const PAGE = (body) => '<div style="width:600px">' + body + '</div>';
const MESSAGE = '.os-conversation-message';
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

for (const [name, form] of FORMS) {
  for (const [host, wrap] of HOSTS) {
    const prepare = (from, inner, options) => open(browser, wrap(PAGE(form(from, inner))), options);

    test(
      name + ' ' + host + ': direct blocks stack 8px apart and add no outer margin',
      async () => {
        for (const from of ['agent', 'person']) {
          const page = await prepare(from, MARKDOWN);
          const message = await rect(page, MESSAGE);
          const pad = from === 'person' ? 8 : 0;
          const tops = [];
          for (const tag of ['p', 'ul', 'ol', 'pre']) {
            tops.push(await rect(page, MESSAGE + ' > ' + tag));
          }
          close(tops[0].top, message.top + pad, from + ' first block starts at the message');
          close(tops[3].bottom, message.bottom - pad, from + ' last block ends at the message');
          for (let i = 1; i < tops.length; i++) {
            close(tops[i].top - tops[i - 1].bottom, 8, from + ' gap before block ' + i);
          }
        }
      },
    );

    test(
      name + ' ' + host + ': lists show markers, indented 18px, items 2px apart, nested lists work',
      async () => {
        const page = await prepare('agent', MARKDOWN);
        const ul = await read(page, MESSAGE + ' > ul', ['listStyleType', 'paddingInlineStart']);
        assert.deepEqual(ul, { listStyleType: 'disc', paddingInlineStart: '18px' });
        const ol = await read(page, MESSAGE + ' > ol', ['listStyleType', 'paddingInlineStart']);
        assert.deepEqual(ol, { listStyleType: 'decimal', paddingInlineStart: '18px' });
        const nested = await read(page, MESSAGE + ' li > ul', [
          'listStyleType',
          'paddingInlineStart',
        ]);
        assert.equal(nested.paddingInlineStart, '18px');
        assert.notEqual(nested.listStyleType, 'none');
        const first = await rect(page, MESSAGE + ' > ul > li', 0);
        const second = await rect(page, MESSAGE + ' > ul > li', 1);
        close(second.top - first.bottom, 2, 'gap between items');
        close(first.left - (await rect(page, MESSAGE + ' > ul')).left, 18, 'item indent');
        const inner = await rect(page, MESSAGE + ' li > ul > li');
        close(inner.left - second.left, 18, 'nested indent');
        assert.equal((await read(page, MESSAGE + ' > ul > li', ['display'])).display, 'list-item');
      },
    );

    test(
      name +
        ' ' +
        host +
        ': a code block is mono 12px on 18px lines in a well, and scrolls on its own',
      async () => {
        const wide = '<pre><code>' + CODE_LINE.repeat(8) + '</code></pre>';
        const page = await prepare('agent', '<p>Run:</p>' + wide);
        const got = await read(page, MESSAGE + ' pre', [
          'display',
          'fontFamily',
          'fontSize',
          'lineHeight',
          'backgroundColor',
          'paddingTop',
          'paddingRight',
          'paddingBottom',
          'paddingLeft',
          'borderTopLeftRadius',
          'overflowX',
        ]);
        assert.deepEqual(got, {
          display: 'block',
          fontFamily: await token(page, 'font-mono', 'fontFamily'),
          fontSize: '12px',
          lineHeight: '18px',
          backgroundColor: await token(page, 'well'),
          paddingTop: '8px',
          paddingRight: '10px',
          paddingBottom: '8px',
          paddingLeft: '10px',
          borderTopLeftRadius: await token(page, 'radius-mark', 'borderTopLeftRadius'),
          overflowX: 'auto',
        });
        const sizes = await page.locator(MESSAGE + ' pre').evaluate((el) => ({
          scroll: el.scrollWidth,
          client: el.clientWidth,
        }));
        assert.ok(sizes.scroll > sizes.client, 'the block scrolls sideways');
        const message = await rect(page, MESSAGE);
        const pre = await rect(page, MESSAGE + ' pre');
        assert.ok(pre.right <= message.right + 0.5, 'the block stays inside the message');
        const short = await prepare('agent', '<p>Run:</p><pre><code>pnpm test</code></pre>');
        close(
          message.right - message.left,
          (await rect(short, MESSAGE)).right - (await rect(short, MESSAGE)).left,
          'message width',
        );
        close(
          (await rect(page, MESSAGE + ' pre')).height,
          18 + 16,
          'one line of code is 18px plus the 16px of padding',
        );
      },
    );

    test(
      name +
        ' ' +
        host +
        ': a code block in a person message never takes the message past its limit',
      async () => {
        const wide = '<pre><code>' + CODE_LINE.repeat(8) + '</code></pre>';
        const page = await prepare('person', wide);
        const message = await rect(page, MESSAGE);
        const column = await rect(page, '.os-conversation');
        close(message.right, column.right, 'ends at the column end');
        assert.ok(message.right - message.left <= 510.5, 'at most 85% wide');
        const pre = await rect(page, MESSAGE + ' pre');
        assert.ok(pre.right <= message.right + 0.5);
      },
    );

    test(
      name + ' ' + host + ': a 120-character unbroken string wraps inside the message',
      async () => {
        for (const from of ['agent', 'person']) {
          for (const inner of [
            '<p>' + LONG_WORD + '</p>',
            '<p>See <a href="#x">' + LONG_WORD + '</a> now.</p>',
            '<ul><li>' + LONG_WORD + '</li></ul>',
            LONG_WORD,
          ]) {
            const page = await prepare(from, inner);
            const fit = await page.locator(MESSAGE).evaluate((el) => ({
              scroll: el.scrollWidth,
              client: el.clientWidth,
              right: el.getBoundingClientRect().right,
              reach: Math.max(
                ...[...el.querySelectorAll('*')].map((c) => c.getBoundingClientRect().right),
                0,
              ),
            }));
            assert.ok(
              fit.scroll <= fit.client,
              from + ' ' + inner.slice(0, 20) + ' overflows: ' + fit.scroll + ' > ' + fit.client,
            );
            assert.ok(fit.reach <= fit.right + 0.5, from + ' a child reaches past the message');
            assert.ok(fit.right <= (await rect(page, '.os-conversation')).right + 0.5);
          }
        }
      },
    );

    test(
      name + ' ' + host + ': a link takes the accent colour and the package underline',
      async () => {
        const page = await prepare('agent', MARKDOWN);
        const got = await read(page, MESSAGE + ' a', [
          'color',
          'textDecorationLine',
          'textUnderlineOffset',
          'textDecorationThickness',
        ]);
        assert.deepEqual(got, {
          color: await token(page, 'accent', 'color'),
          textDecorationLine: 'underline',
          textUnderlineOffset: '2px',
          textDecorationThickness: '1px',
        });
        await page.locator(MESSAGE + ' a').hover();
        const hovered = await read(page, MESSAGE + ' a', ['textDecorationThickness']);
        assert.equal(hovered.textDecorationThickness, '2px');
      },
    );

    test(
      name +
        ' ' +
        host +
        ': headings are body size in the strong weight, quotes are quiet',
      async () => {
        const inner =
          '<h1>One</h1><h2>Two</h2><h3>Three</h3><h4>Four</h4><p>Text <strong>bold</strong></p>' +
          '<blockquote>Quoted</blockquote><p>After</p>';
        const page = await prepare('agent', inner);
        const strong = await token(page, 'weight-strong', 'fontWeight');
        for (const tag of ['h1', 'h2', 'h3', 'h4']) {
          const got = await read(page, MESSAGE + ' ' + tag, [
            'fontSize',
            'lineHeight',
            'fontWeight',
          ]);
          assert.deepEqual(got, { fontSize: '13px', lineHeight: '20px', fontWeight: strong }, tag);
        }
        const bold = await read(page, MESSAGE + ' strong', ['fontWeight']);
        assert.equal(bold.fontWeight, strong);
        const quote = await read(page, MESSAGE + ' blockquote', [
          'borderInlineStartWidth',
          'borderInlineStartStyle',
          'borderInlineStartColor',
          'color',
          'marginInlineStart',
        ]);
        assert.equal(quote.borderInlineStartStyle, 'solid');
        assert.ok(parseFloat(quote.borderInlineStartWidth) >= 1);
        assert.equal(quote.borderInlineStartColor, await token(page, 'line', 'color'));
        assert.equal(quote.color, await token(page, 'muted', 'color'));
        assert.equal(quote.marginInlineStart, '0px');
      },
    );

    test(
      name +
        ' ' +
        host +
        ': a message without blocks keeps its height, with or without one paragraph',
      async () => {
        const text = 'A long line of text that fills the column and wraps onto more lines. '.repeat(
          6,
        );
        const bare = await prepare('agent', text);
        const para = await prepare('agent', '<p>' + text + '</p>');
        const lines = Math.round((await rect(bare, MESSAGE)).height / 20);
        assert.ok(lines >= 2);
        close((await rect(bare, MESSAGE)).height, lines * 20, 'bare text is whole 20px lines');
        close((await rect(para, MESSAGE)).height, lines * 20, 'one paragraph is the same height');
        const code = await prepare('agent', 'Run <code>pnpm test</code> first.');
        close((await rect(code, MESSAGE)).height, 20, 'inline code stays one line');
        const person = await prepare('person', '<p>Upgrade Node.</p>');
        close(
          (await rect(person, MESSAGE)).height,
          20 + 16,
          'a person box is a line plus its padding',
        );
      },
    );

    test(
      name + ' ' + host + ': the person box keeps its padding and tint around blocks',
      async () => {
        const page = await prepare('person', MARKDOWN);
        const got = await read(page, MESSAGE, [
          'paddingTop',
          'paddingLeft',
          'borderTopLeftRadius',
          'backgroundColor',
        ]);
        assert.equal(got.paddingTop, '8px');
        assert.equal(got.paddingLeft, '12px');
        assert.equal(got.borderTopLeftRadius, '14px');
        assert.equal(
          got.backgroundColor,
          await paint(page, 'color-mix(in oklch, var(--os-accent) 13%, transparent)'),
        );
      },
    );

    test(
      name + ' ' + host + ': without prose, a paragraph, list and link look as they do outside',
      async () => {
        const inner = '<p>See <a href="#x">the notes</a>.</p><ul><li>One</li><li>Two</li></ul>';
        const page = await open(
          browser,
          wrap(PAGE(form('agent', inner, false) + '<div id="outside">' + inner + '</div>')),
        );
        const props = ['marginTop', 'marginBottom', 'paddingLeft', 'listStyleType', 'color'];
        const got = await page.evaluate((names) => {
          const doc = globalThis.document;
          const message = doc.querySelector('.os-conversation-message');
          const outside = doc.querySelector('#outside');
          const context = globalThis.getComputedStyle(message);
          for (const p of ['color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight']) {
            outside.style[p] = context[p];
          }
          const values = (root) =>
            ['p', 'ul', 'a'].map((tag) => {
              const cs = globalThis.getComputedStyle(root.querySelector(tag));
              return [tag, Object.fromEntries(names.map((n) => [n, cs[n]]))];
            });
          return { inside: values(message), outside: values(outside) };
        }, props);
        assert.equal(
          await page.locator('.os-conversation-message').getAttribute('data-prose'),
          null,
        );
        assert.deepEqual(got.inside, got.outside);
      },
    );

    test(
      name + ' ' + host + ': under a coarse pointer a code block takes the touch small size',
      async () => {
        const page = await prepare('agent', MARKDOWN, { touch: true });
        const got = await read(page, MESSAGE + ' pre', ['fontSize', 'lineHeight']);
        assert.deepEqual(got, { fontSize: '13px', lineHeight: '18px' });
        const body = await read(page, MESSAGE + ' > p', ['fontSize']);
        assert.equal(body.fontSize, '15px');
      },
    );
  }
}

test('React and HTML give a markdown message the same geometry', async () => {
  for (const from of ['person', 'agent']) {
    const [a, b] = await Promise.all(
      FORMS.map(async ([, form]) => geometry(await open(browser, PAGE(form(from, MARKDOWN))))),
    );
    assert.deepEqual(a, b, from);
  }
});
