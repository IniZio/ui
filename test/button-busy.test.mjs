import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'vite';
import { Button, Icon } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));

const VARIANTS = ['default', 'quiet', 'primary', 'danger', 'destructive'];
const SIZES = ['sm', 'md'];
const CASES = VARIANTS.flatMap((variant) =>
  SIZES.flatMap((size) => [false, true].map((icon) => ({ variant, size, icon }))),
);
const id = ({ variant, size, icon }) => `${variant}-${size}-${icon ? 'icon' : 'plain'}`;

const specimen = (c, busy) =>
  h(
    'div',
    { key: id(c) + busy },
    h(
      Button,
      { variant: c.variant, size: c.size, busy, 'data-case': id(c) + (busy ? '-busy' : '-rest') },
      c.icon ? h(Icon, { name: 'play' }) : null,
      'Save',
    ),
  );
const markup = renderToStaticMarkup(
  h(
    'body',
    null,
    ...CASES.flatMap((c) => [specimen(c, false), specimen(c, true)]),
    h('div', { id: 'root' }),
  ),
);
const page_html = withStyles(`<html data-scheme="light">${markup}</html>`, css);

const reactBundle = async () => {
  const virtual = '\0press-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'press-entry',
        resolveId: (source) => (source.endsWith('press-entry') ? virtual : null),
        load: (source) =>
          source === virtual
            ? `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from ${JSON.stringify(entry)};
window.clicks = { idle: 0, busy: 0 };
createRoot(document.getElementById('root')).render(
  h('div', null,
    h(Button, { id: 'idle', onClick: () => globalThis.clicks.idle++ }, 'Save'),
    h(Button, { id: 'busy', busy: true, onClick: () => window.clicks.busy++ }, 'Save'),
  ),
);`
            : null,
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'press-entry', formats: ['iife'], name: 'Press', fileName: 'press' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let page;
let reduced;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ reducedMotion: 'no-preference' });
  reduced = await browser.newPage({ reducedMotion: 'reduce' });
  for (const p of [page, reduced]) {
    await p.setContent(page_html);
  }
  await page.addScriptTag({ content: await reactBundle() });
});
after(() => browser?.close());

const measure = (p, key) =>
  p.locator(`[data-case="${key}"]`).evaluate((button) => {
    const win = button.ownerDocument.defaultView;
    const style = win.getComputedStyle(button);
    const box = button.getBoundingClientRect();
    const glyph = button.querySelector('svg:last-child');
    const first = button.querySelector('svg:first-child');
    const glyphBox = glyph?.getBoundingClientRect();
    return {
      width: box.width,
      height: box.height,
      background: style.backgroundColor,
      border: style.borderTopColor,
      color: style.color,
      cursor: style.cursor,
      glyphColor: glyph && win.getComputedStyle(glyph).color,
      glyphAnimation: glyph && win.getComputedStyle(glyph).animationName,
      glyphCentre: glyphBox && [
        glyphBox.x + glyphBox.width / 2 - (box.x + box.width / 2),
        glyphBox.y + glyphBox.height / 2 - (box.y + box.height / 2),
      ],
      glyphLeft: glyphBox && glyphBox.x - box.x,
      iconLeft: first && first.getBoundingClientRect().x - box.x,
    };
  });

for (const c of CASES) {
  const key = id(c);
  test(`busy ${key} keeps its size, fill, border and label colour`, async () => {
    await page.mouse.move(0, 0);
    const rest = await measure(page, key + '-rest');
    const busy = await measure(page, key + '-busy');
    const still = await measure(reduced, key + '-busy');
    const stillRest = await measure(reduced, key + '-rest');
    assert.equal(busy.width, rest.width, 'width');
    assert.equal(busy.height, rest.height, 'height');
    assert.equal(busy.background, rest.background, 'background');
    assert.equal(busy.border, rest.border, 'border colour');
    assert.equal(busy.cursor, 'progress');
    assert.equal(busy.glyphColor, rest.color, 'glyph colour is the label colour at rest');
    if (c.icon) {
      assert.equal(busy.color, rest.color, 'the label stays visible beside the glyph');
      assert.equal(still.glyphLeft, stillRest.iconLeft, 'the glyph takes the leading icon place');
    } else {
      assert.equal(busy.color, 'rgba(0, 0, 0, 0)', 'the label ink is hidden under the glyph');
      assert.ok(
        Math.abs(still.glyphCentre[0]) <= 0.5 && Math.abs(still.glyphCentre[1]) <= 0.5,
        `glyph off centre by ${still.glyphCentre}`,
      );
    }
  });

  test(`busy ${key} keeps its fill under the pointer and keeps its name`, async () => {
    const rest = await measure(page, key + '-rest');
    const name = await page.locator(`[data-case="${key}-rest"]`).ariaSnapshot();
    const busy = page.locator(`[data-case="${key}-busy"]`);
    assert.equal(name, '- button "Save"');
    assert.match(await busy.ariaSnapshot(), /^- button "Save"(?: \[disabled\])?$/);
    await busy.hover({ force: true });
    assert.equal((await measure(page, key + '-busy')).background, rest.background, 'hover');
    await page.mouse.down();
    assert.equal((await measure(page, key + '-busy')).background, rest.background, 'pressed');
    await page.mouse.up();
    await page.mouse.move(0, 0);
  });
}

test('the glyph turns, and stands still under reduced motion', async () => {
  const turning = await measure(page, 'default-md-plain-busy');
  const still = await measure(reduced, 'default-md-plain-busy');
  assert.match(turning.glyphAnimation, /turn/);
  assert.equal(still.glyphAnimation, 'none');
  assert.ok(still.glyphCentre, 'the glyph is still shown');
});

test('a press on a busy Button does not reach onClick, and an idle one does', async () => {
  const press = async (sel) => {
    const box = await page.locator(sel).boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };
  await press('#idle');
  await press('#busy');
  await page.locator('#busy').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  assert.deepEqual(await page.evaluate(() => globalThis.clicks), { idle: 1, busy: 0 });
  assert.equal(await page.evaluate(() => globalThis.document.activeElement?.id), 'busy');
});
