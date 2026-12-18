import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, Composer, IconButton } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

const props = {
  label: 'Message',
  id: 'c',
  variant: 'inline',
  placeholder: 'Reply…',
  end: h(Button, { type: 'submit', size: 'sm', id: 'go' }, 'Send'),
};
const html = (extra) => renderToStaticMarkup(h(Composer, { ...props, ...extra }));
const attach = h(IconButton, { icon: 'upload', label: 'Attach', id: 'attach' });
const three = 'one\ntwo\nthree';

const form = (out) => out.match(/<form[^>]*>/)[0];

test('inline renders the default markup with data-variant on the form, and no new element', () => {
  assert.equal(form(html({})), '<form id="c" class="os-composer" data-variant="inline">');
  const body = (out) => out.replace(/^<form[^>]*>/, '');
  assert.equal(body(html({})), body(html({ variant: 'default' })));
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const rect = (page, sel) => page.locator(sel).boundingBox();
const length = (page, name) => token(page, name, 'width').then((w) => parseFloat(w));
const near = (a, b, why) => assert.ok(Math.abs(a - b) <= 0.5, `${why}: ${a} vs ${b}`);

for (const touch of [false, true]) {
  const where = touch ? 'a finger' : 'a pointer';

  test(`at rest the box is one row plus its 2px padding: a control with a pointer, a hit area with a finger, with ${where}`, async () => {
    const page = await open(browser, html({}) + html({ id: 'text', defaultValue: 'one line' }), {
      touch,
    });
    const want = (await length(page, touch ? 'hit' : 'h-control')) + 4;
    near((await rect(page, '#c')).height, want, 'placeholder only');
    near((await rect(page, '#text')).height, want, 'one line of text');
    near((await rect(page, '#c textarea')).height, want - 4, 'text area');
  });

  test(`enabled and disabled have the same height and positions, with ${where}`, async () => {
    const boxes = async (extra) => {
      const page = await open(browser, html({ start: attach, ...extra }), { touch });
      return Promise.all(['#c', '#c textarea', '#attach', '#go'].map((sel) => rect(page, sel)));
    };
    assert.deepEqual(await boxes({ disabled: true }), await boxes({}));
  });

  test(`the end button is centred in the height, with the same space at the end edge, with ${where}`, async () => {
    const page = await open(browser, html({}), { touch });
    const [f, b] = await Promise.all([rect(page, '#c'), rect(page, '#go')]);
    const above = b.y - f.y;
    const below = f.y + f.height - (b.y + b.height);
    const end = f.x + f.width - (b.x + b.width);
    near(above, below, 'above and below');
    near(end, above, 'at the end edge');
    assert.ok(above > 0);
  });
}

test('a taller text keeps the end controls on the last line, not centred', async () => {
  const page = await open(browser, html({ start: attach, defaultValue: three }));
  const rest = await open(browser, html({ start: attach }));
  const [f, b, a] = await Promise.all([rect(page, '#c'), rect(page, '#go'), rect(page, '#attach')]);
  const [rf, rb, ra] = await Promise.all([
    rect(rest, '#c'),
    rect(rest, '#go'),
    rect(rest, '#attach'),
  ]);
  assert.ok(f.height > rf.height + 30, 'the box grew with its text');
  near(
    f.y + f.height - (b.y + b.height),
    rf.y + rf.height - (rb.y + rb.height),
    'button to bottom',
  );
  near(f.y + f.height - (a.y + a.height), rf.y + rf.height - (ra.y + ra.height), 'start to bottom');
  assert.ok(b.y + b.height / 2 > f.y + f.height * 0.75, 'not centred');
});

test('the text area grows up to its max height and then scrolls', async () => {
  const lines = Array.from({ length: 30 }, (_, n) => n).join('\n');
  const page = await open(browser, html({ defaultValue: lines }));
  const box = await rect(page, '#c textarea');
  assert.equal(box.height, 220);
  const scrolls = await page
    .locator('#c textarea')
    .evaluate((el) => el.scrollHeight > el.clientHeight);
  assert.ok(scrolls);
});

test('the row reads text area, start, note, hint, end, with the text area taking the free width', async () => {
  const page = await open(
    browser,
    html({ start: attach, note: 'Replies are public.', hint: true }),
  );
  const xs = await Promise.all(
    ['#c textarea', '#attach', '.os-composer-note', '.os-composer-hint', '#go'].map((s) =>
      rect(page, s),
    ),
  );
  xs.slice(1).forEach((r, n) =>
    assert.ok(r.x >= xs[n].x + xs[n].width, `item ${n + 1} follows item ${n}`),
  );
  const f = await rect(page, '#c');
  assert.ok(xs[0].width > f.width / 2, 'the text area takes the free width');
  const row = xs.map((r) => r.y + r.height / 2);
  row.forEach((y) => near(y, row[0], 'one row'));
});

test('an empty start slot takes no width and adds no gap', async () => {
  const page = await open(browser, html({}));
  const gap = await length(page, 'space-2');
  const [t, g, f] = await Promise.all([
    rect(page, '#c textarea'),
    rect(page, '#go'),
    rect(page, '#c'),
  ]);
  near(g.x - (t.x + t.width), gap, 'one gap between the text area and the end');
  near(f.x + f.width - (g.x + g.width), (f.height - g.height) / 2, 'end inset');
  const slot = await style(page, '.os-composer-start', ['display']);
  assert.equal(slot.display, 'none');
});

test('below 320px the controls wrap under the text area and nothing overflows at 240px', async () => {
  const wrap = (width, out) => `<div style="width:${width}px">${out}</div>`;
  const wide = await open(browser, wrap(320, html({ start: attach })));
  const [wf, wt, wb] = await Promise.all([
    rect(wide, '#c'),
    rect(wide, '#c textarea'),
    rect(wide, '#go'),
  ]);
  assert.ok(wb.y < wt.y + wt.height, 'at 320px the controls share the text row');
  near(wf.height, (await length(wide, 'h-control')) + 4, 'one row at 320px');
  const page = await open(
    browser,
    wrap(240, html({ start: attach, note: 'Replies are public.', hint: true })),
  );
  const f = await rect(page, '#c');
  const t = await rect(page, '#c textarea');
  const items = await Promise.all(
    ['#attach', '.os-composer-note', '#go'].map((s) => rect(page, s)),
  );
  assert.equal(f.width, 240);
  for (const r of [t, ...items]) {
    assert.ok(r.x >= f.x && r.x + r.width <= f.x + f.width, 'inside the form across');
    assert.ok(r.y + r.height <= f.y + f.height, 'inside the form down');
  }
  assert.ok(items[0].y >= t.y + t.height, 'the controls sit under the text area');
  const over = await page.locator('#c').evaluate((el) => el.scrollWidth - el.clientWidth);
  assert.equal(over, 0);
});

test('the corner is the control radius plus the box padding', async () => {
  const page = await open(browser, html({ start: attach }));
  const radius = await length(page, 'radius-control');
  const corner = await style(page, '#c', ['borderTopLeftRadius', 'borderBottomRightRadius']);
  assert.equal(parseFloat(corner.borderTopLeftRadius), radius + 2);
  assert.equal(parseFloat(corner.borderBottomRightRadius), radius + 2);
});

test('the corner follows the radius knob with the control radius, not the sheet radius', async () => {
  const page = await open(browser, html({}));
  await page.addStyleTag({ content: '@layer os.tokens { :root { --k-radius: 1; } }' });
  const radius = await length(page, 'radius-control');
  const sheet = await length(page, 'radius-sheet');
  const corner = await style(page, '#c', ['borderTopLeftRadius']);
  assert.notEqual(radius + 2, sheet);
  assert.equal(parseFloat(corner.borderTopLeftRadius), radius + 2);
});

test('the look is the default look: shadow, background and colour', async () => {
  const props = ['boxShadow', 'backgroundColor', 'color'];
  const page = await open(browser, html({}) + html({ id: 'plain', variant: 'default' }));
  assert.deepEqual(await style(page, '#c', props), await style(page, '#plain', props));
  const off = await open(
    browser,
    html({ disabled: true }) + html({ id: 'plain', variant: 'default', disabled: true }),
  );
  assert.deepEqual(await style(off, '#c', props), await style(off, '#plain', props));
});

test('a long placeholder stays on one line with an ellipsis', async () => {
  const long = 'Sam has the keyboard. '.repeat(12);
  const page = await open(
    browser,
    `<div style="width:360px">${html({ placeholder: long, disabled: true })}</div>`,
  );
  near((await rect(page, '#c')).height, (await length(page, 'h-control')) + 4, 'one row');
  const mark = await page
    .locator('#c textarea')
    .evaluate((el) => globalThis.getComputedStyle(el, '::placeholder').textOverflow);
  assert.equal(mark, 'ellipsis');
});

test('dock and note keep working with inline', async () => {
  const note = 'Replies are public.';
  const page = await open(browser, html({ note, dock: true }), { width: 390, touch: true });
  const f = await style(page, '#c', ['position']);
  assert.equal(f.position, 'fixed');
  const [n, g, t] = await Promise.all([
    rect(page, '.os-composer-note'),
    rect(page, '#go'),
    rect(page, '#c textarea'),
  ]);
  assert.ok(n.x + n.width <= g.x, 'the note sits before the end control');
  assert.ok(n.x >= t.x + t.width, 'and after the text area');
});

test('hero and default keep their heights', async () => {
  const sizes = async (touch) => {
    const out = {};
    for (const variant of ['default', 'hero']) {
      const page = await open(
        browser,
        html({
          variant,
          start: h(Button, { variant: 'quiet' }, 'Attach'),
          end: h(Button, { type: 'submit', variant: 'primary' }, 'Start'),
        }),
        { touch },
      );
      out[variant] = (await rect(page, '#c')).height;
    }
    return out;
  };
  assert.deepEqual(await sizes(false), { default: 76, hero: 104 });
  assert.deepEqual(await sizes(true), { default: 92, hero: 128 });
});

test('the HTML form of the fixture draws the same box as the React one', async () => {
  const fixture = await readFile(
    fileURLToPath(import.meta.resolve('../src/components/Composer/Composer.html')),
    'utf8',
  );
  const plain = fixture.match(/<form[^>]*data-variant="inline"[^>]*>[\s\S]*?<\/form>/)[0];
  const react = renderToStaticMarkup(
    h(Composer, {
      label: 'Message, inline',
      variant: 'inline',
      placeholder: 'Reply to the thread…',
      end: h(Button, { type: 'submit', size: 'sm' }, 'Send'),
      id: 'react',
    }),
  );
  const page = await open(browser, plain.replace('<form', '<form id="plain"') + react);
  const boxes = (id) =>
    Promise.all([`#${id}`, `#${id} textarea`, `#${id} .os-button`].map((sel) => rect(page, sel)));
  const [a, b] = await Promise.all([boxes('plain'), boxes('react')]);
  a.forEach((r, n) => {
    near(r.width, b[n].width, 'width');
    near(r.height, b[n].height, 'height');
    near(r.x, b[n].x, 'x');
  });
});
