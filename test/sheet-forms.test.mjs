import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// Sheet side="bottom" is the phone bottom sheet the design language promises: it sits on the bottom
// edge at full width with the 12px dialog corner on top, a 36 by 4 grabber 8px from its top, stops
// 48px short of the top of the window, and clears the bottom safe area. It rises as it fades in, and
// only fades under reduced motion. Sheet fill drops the body padding, so a viewer bleeds to the edges.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Sheet } from ${JSON.stringify(entry)};
const { side, fill, body, foot } = globalThis.sheet;
const content = {
  short: h('p', null, 'Run 4182 passed.'),
  tall: h('div', null, Array.from({ length: 80 }, (_, i) => h('p', { key: i }, 'Line ' + i))),
  viewer: h('iframe', { title: 'Viewer', srcDoc: '<p>viewer</p>' }),
}[body];
createRoot(document.getElementById('root')).render(
  h(Sheet, {
    open: true, onOpenChange: () => {}, title: 'Run details', side, fill,
    actions: foot ? h(Button, null, 'Rerun') : undefined,
  }, content),
);`;

const bundle = async () => {
  const virtual = '\0sheet-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'sheet-entry',
        resolveId: (source) => (source.endsWith('sheet-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'sheet-entry', formats: ['iife'], name: 'Sheets', fileName: 'sheets' },
    },
  });
  return [out].flat()[0].output[0].code;
};

const PHONE = { width: 390, height: 844 };
/** A notched phone: the safe area the page would get from env(safe-area-inset-bottom). */
const NOTCH = '<style>:root { --os-safe-bottom: 34px; }</style>';

let browser;
let script;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  script = await bundle();
});
after(() => browser?.close());

const open = async (
  sheet,
  { viewport = PHONE, reducedMotion = 'no-preference', head = '', touch = false } = {},
) => {
  const page = await browser.newPage({
    viewport,
    reducedMotion,
    hasTouch: touch,
    isMobile: touch,
  });
  await page.setContent(
    withStyles(`<html><head>${head}</head><body><div id="root"></div></body></html>`, css),
  );
  await page.evaluate((value) => (globalThis.sheet = value), sheet);
  await page.addScriptTag({ content: script });
  await page.getByRole('dialog', { name: 'Run details' }).waitFor();
  await page.waitForTimeout(400);
  return page;
};

/** What the user sees of the open sheet: its box, corners, grabber, and its body and foot. */
const read = (page) =>
  page.getByRole('dialog', { name: 'Run details' }).evaluate((sheet) => {
    const win = sheet.ownerDocument.defaultView;
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return {
        top: r.top,
        bottom: r.bottom,
        left: r.left,
        right: r.right,
        width: r.width,
        height: r.height,
      };
    };
    const style = win.getComputedStyle(sheet);
    const grabber = win.getComputedStyle(sheet, '::after');
    const body = sheet.querySelector(':scope > [tabindex="-1"]');
    const child = body.firstElementChild;
    const bodyStyle = win.getComputedStyle(body);
    const foot = body.nextElementSibling?.matches('div:not([data-base-ui-focus-guard])')
      ? body.nextElementSibling
      : null;
    return {
      sheet: box(sheet),
      window: { width: win.innerWidth, height: win.innerHeight },
      corners: [
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomRightRadius,
        style.borderBottomLeftRadius,
      ],
      grabber: {
        content: grabber.content,
        width: grabber.width,
        height: grabber.height,
        top: grabber.top,
      },
      body: box(body),
      bodyPadding: bodyStyle.padding,
      bodyPaddingBottom: bodyStyle.paddingBottom,
      child: box(child),
      footPaddingBottom: foot ? win.getComputedStyle(foot).paddingBottom : null,
    };
  });

test('a bottom sheet sits on the bottom edge at full width with the dialog corner on top', async () => {
  const page = await open({ side: 'bottom', body: 'short', foot: true });
  const m = await read(page);
  assert.equal(m.sheet.bottom, m.window.height);
  assert.equal(m.sheet.left, 0);
  assert.equal(m.sheet.width, m.window.width);
  assert.deepEqual(m.corners, ['12px', '12px', '0px', '0px']);
  assert.ok(m.sheet.height < m.window.height - 200, 'a short body makes a short sheet');
  await page.close();
});

test('a bottom sheet has a 36 by 4 grabber 8px from its top', async () => {
  const page = await open({ side: 'bottom', body: 'short' });
  const m = await read(page);
  assert.notEqual(m.grabber.content, 'none');
  assert.deepEqual([m.grabber.width, m.grabber.height, m.grabber.top], ['36px', '4px', '8px']);
  await page.close();
});

test('a tall bottom sheet stops 48px short of the top and its body scrolls', async () => {
  const page = await open({ side: 'bottom', body: 'tall', foot: true });
  const m = await read(page);
  assert.equal(m.sheet.top, 48);
  assert.equal(m.sheet.bottom, m.window.height);
  assert.ok(m.child.height > m.body.height, 'the body holds more than it shows');
  await page.close();
});

test('a bottom sheet clears the bottom safe area, in its foot or else its body', async () => {
  let page = await open({ side: 'bottom', body: 'short', foot: true }, { head: NOTCH });
  assert.equal((await read(page)).footPaddingBottom, '46px');
  await page.close();
  page = await open({ side: 'bottom', body: 'short' }, { head: NOTCH });
  assert.equal((await read(page)).bodyPaddingBottom, '54px');
  await page.close();
});

test('a bottom sheet is wider than a phone too: it still spans the window', async () => {
  const page = await open(
    { side: 'bottom', body: 'short' },
    { viewport: { width: 820, height: 1180 } },
  );
  const m = await read(page);
  assert.equal(m.sheet.width, 820);
  assert.equal(m.sheet.bottom, 1180);
  await page.close();
});

/** The sheet as it starts to open: the frame the entry animates from. */
const entering = (page) =>
  page.getByRole('dialog', { name: 'Run details' }).evaluate((sheet) => {
    sheet.setAttribute('data-instant', '');
    sheet.setAttribute('data-starting-style', '');
    const style = sheet.ownerDocument.defaultView.getComputedStyle(sheet);
    return { transform: style.transform, opacity: style.opacity };
  });

test('a bottom sheet rises 16px as it fades in', async () => {
  const page = await open({ side: 'bottom', body: 'short' });
  const from = await entering(page);
  assert.equal(from.opacity, '0');
  assert.equal(from.transform, 'matrix(1, 0, 0, 1, 0, 16)');
  await page.close();
});

test('under reduced motion a bottom sheet only fades', async () => {
  const page = await open({ side: 'bottom', body: 'short' }, { reducedMotion: 'reduce' });
  const from = await entering(page);
  assert.equal(from.opacity, '0');
  assert.equal(from.transform, 'none');
  await page.close();
});

test('a side sheet keeps its end edge, corners and padded body', async () => {
  const page = await open({ body: 'short' }, { viewport: { width: 1280, height: 800 } });
  const m = await read(page);
  assert.equal(m.sheet.right, 1280);
  assert.equal(m.sheet.top, 0);
  assert.equal(m.sheet.width, 480);
  assert.equal(m.grabber.content, 'none');
  assert.equal(m.bodyPadding, '20px');
  await page.close();
});

for (const side of ['end', 'bottom']) {
  test(`a filled ${side} sheet has no body padding and its viewer fills the body`, async () => {
    const page = await open({ side, fill: true, body: 'viewer', foot: true });
    const m = await read(page);
    assert.equal(m.bodyPadding, '0px');
    assert.equal(m.body.height > 300, true, 'the body has room for a viewer');
    assert.deepEqual(m.child, m.body);
    await page.close();
  });
}

test('a filled bottom sheet takes the full height a sheet may have', async () => {
  const page = await open({ side: 'bottom', fill: true, body: 'viewer' });
  const m = await read(page);
  assert.equal(m.sheet.top, 48);
  await page.close();
});

test('the plain HTML bottom sheet sits on the bottom edge with its grabber', async () => {
  const page = await browser.newPage({ viewport: PHONE });
  await page.setContent(
    withStyles(
      `<html><body><dialog class="os-sheet-popup" data-side="bottom" aria-labelledby="t">
        <div class="os-sheet-head"><h2 class="os-sheet-title" id="t">Run details</h2></div>
        <div class="os-sheet-body" tabindex="-1"><p>Run 4182 passed.</p></div>
      </dialog></body></html>`,
      css,
    ),
  );
  await page.evaluate(() => globalThis.document.querySelector('dialog').showModal());
  await page.waitForTimeout(400);
  const m = await read(page);
  assert.equal(m.sheet.bottom, PHONE.height);
  assert.equal(m.sheet.width, PHONE.width);
  assert.deepEqual(m.corners, ['12px', '12px', '0px', '0px']);
  assert.deepEqual([m.grabber.width, m.grabber.height], ['36px', '4px']);
  await page.close();
});

// The look of the bottom sheet's head and the filled viewer, as measured on the page.
const DESKTOP = { width: 1280, height: 800 };

const headOf = (page) =>
  page.getByRole('dialog', { name: 'Run details' }).evaluate((sheet) => {
    const doc = sheet.ownerDocument;
    const text = (el) => {
      const range = doc.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    const title = sheet.querySelector('h2');
    const close = sheet.querySelector('button');
    const popup = sheet.getBoundingClientRect();
    const grabber = doc.defaultView.getComputedStyle(sheet, '::after');
    const t = text(title);
    const c = close.getBoundingClientRect();
    return {
      grabberBottom: parseFloat(grabber.top) + parseFloat(grabber.height),
      gapToTitle: t.top - popup.top - (parseFloat(grabber.top) + parseFloat(grabber.height)),
      closeVsTitle: c.top + c.height / 2 - (t.top + t.height / 2),
    };
  });

for (const touch of [false, true]) {
  test(`a bottom sheet's title sits 12px under the grabber, level with Close (${touch ? 'touch' : 'mouse'})`, async () => {
    const page = await open({ side: 'bottom', body: 'short' }, { touch });
    const m = await headOf(page);
    assert.ok(Math.abs(m.gapToTitle - 12) <= 0.5, `grabber to title ${m.gapToTitle}px`);
    assert.ok(Math.abs(m.closeVsTitle) <= 0.5, `Close is ${m.closeVsTitle}px off the title`);
    await page.close();
  });
}

test('on a desktop window a bottom sheet is a centred 640px card with no grabber for a mouse', async () => {
  const page = await open({ side: 'bottom', body: 'short' }, { viewport: DESKTOP });
  const m = await read(page);
  assert.equal(m.sheet.width, 640);
  assert.equal(m.sheet.left, 320);
  assert.equal(m.sheet.bottom, DESKTOP.height);
  assert.equal(m.grabber.content, 'none');
  await page.close();
});

test('on a desktop-wide touch screen a bottom sheet keeps its grabber', async () => {
  const page = await open({ side: 'bottom', body: 'short' }, { viewport: DESKTOP, touch: true });
  const m = await read(page);
  assert.notEqual(m.grabber.content, 'none');
  await page.close();
});

for (const side of ['end', 'bottom']) {
  test(`a filled ${side} sheet's viewer has no border`, async () => {
    const page = await open({ side, fill: true, body: 'viewer', foot: true });
    const border = await page
      .getByRole('dialog', { name: 'Run details' })
      .locator('iframe')
      .evaluate((el) => {
        const s = el.ownerDocument.defaultView.getComputedStyle(el);
        return [s.borderTopWidth, s.borderLeftWidth, s.borderRightWidth, s.borderBottomWidth];
      });
    assert.deepEqual(border, ['0px', '0px', '0px', '0px']);
    await page.close();
  });
}

test('the plain HTML filled sheet has no border on its viewer', async () => {
  const page = await browser.newPage({ viewport: PHONE });
  await page.setContent(
    withStyles(
      `<html><body><dialog class="os-sheet-popup" data-fill aria-labelledby="t">
        <div class="os-sheet-head"><h2 class="os-sheet-title" id="t">Run details</h2></div>
        <div class="os-sheet-body" tabindex="-1"><iframe title="Viewer" srcdoc="<p>viewer</p>"></iframe></div>
      </dialog></body></html>`,
      css,
    ),
  );
  await page.evaluate(() => globalThis.document.querySelector('dialog').showModal());
  const border = await page.locator('iframe').evaluate((el) => {
    const s = el.ownerDocument.defaultView.getComputedStyle(el);
    return [s.borderTopWidth, s.borderLeftWidth];
  });
  assert.deepEqual(border, ['0px', '0px']);
  await page.close();
});
