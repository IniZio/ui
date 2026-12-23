import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';

// A long menu on a desktop stops at the window edge and scrolls inside its popup, in React and in
// plain HTML. Arrowing to an item below the fold scrolls it into view. A short menu keeps its height
// and still flips above a trigger near the bottom edge.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const DAYS = ['Today', 'Yesterday', 'Monday', 'Sunday', 'Saturday'];
const PER_DAY = 7;
const COUNT = DAYS.length * PER_DAY;

const source = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Menu, MenuRadioGroup, MenuRadioItem } from ${entry};
const days = ${JSON.stringify(DAYS)};
createRoot(globalThis.document.getElementById('root')).render(
  h(Menu, { open: true, trigger: h('button', null, 'Version') },
    days.map((day, d) => h(MenuRadioGroup, { key: day, label: day, defaultValue: d === 0 ? 'v0-0' : undefined },
      Array.from({ length: ${PER_DAY} }, (_, i) =>
        h(MenuRadioItem, { key: i, value: 'v' + d + '-' + i, description: 'Published by Staff at 1' + i + ':00' }, 'Version ' + (d * ${PER_DAY} + i + 1)))))));`;

const radio = (n, checked) =>
  `<div class="os-menu-item" role="menuitemradio" tabindex="-1" aria-checked="${checked}" data-tone="default"><span class="os-menu-label">Version ${n}<span class="os-menu-description">Published by Staff at 10:00</span></span><span class="os-menu-check"></span></div>`;
const plain = (top, days) =>
  `<button type="button" class="os-button" style="position:fixed;top:${top}px;left:40px" popovertarget="m" aria-haspopup="menu">Version</button>
<div id="m" class="os-menu-popup" popover role="menu" tabindex="-1">${days
    .map(
      (day, d) =>
        `<div role="group" aria-labelledby="g${d}"><div class="os-menu-heading" id="g${d}" aria-hidden="true">${day}</div>${Array.from(
          { length: PER_DAY },
          (_, i) => radio(d * PER_DAY + i + 1, d + i === 0),
        ).join('')}</div>`,
    )
    .join('')}</div>`;

let browser;
let code;
before(async () => {
  browser = await launch();
  code = await bundle(source);
});
after(() => browser?.close());

const reactPage = async (top = 40) => {
  const page = await open(browser, `<div id="root" style="padding:${top}px 40px"></div>`);
  await page.addScriptTag({ content: code });
  await page.getByRole('menu').waitFor();
  return page;
};
const plainPage = async (top, days = DAYS, css = '') => {
  const page = await open(browser, plain(top, days));
  await page.addScriptTag({ content: script });
  if (css) await page.addStyleTag({ content: css });
  await page.getByRole('button', { name: 'Version' }).click();
  await page.getByRole('menu').waitFor();
  await page.waitForFunction(() => globalThis.document.activeElement?.closest('[role=menu]'));
  return page;
};

const measure = (page) =>
  page.getByRole('menu').evaluate((menu) => {
    const box = menu.getBoundingClientRect();
    return {
      top: box.top,
      bottom: box.bottom,
      viewport: globalThis.innerHeight,
      scrollHeight: menu.scrollHeight,
      clientHeight: menu.clientHeight,
      overscroll: globalThis.getComputedStyle(menu).overscrollBehaviorY,
    };
  });

/** Arrows from the first item to the last and reports where the last item sits against the popup. */
const arrowToLast = async (page) => {
  const items = page.getByRole('menuitemradio');
  await items.first().focus();
  for (let i = 1; i < COUNT; i++) await page.keyboard.press('ArrowDown');
  return page.getByRole('menu').evaluate((menu) => {
    const focused = globalThis.document.activeElement;
    const item = focused.getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    return {
      text: focused.textContent,
      itemBottom: item.bottom,
      popupBottom: Math.min(box.bottom, globalThis.innerHeight),
    };
  });
};

for (const [path, load] of [
  ['React', reactPage],
  ['plain HTML', plainPage],
]) {
  test(`${path}: a long menu under a trigger near the top stays inside a 900px window and scrolls`, async () => {
    const page = await load(40);
    const m = await measure(page);
    assert.ok(
      m.bottom <= m.viewport,
      `popup ends at ${m.bottom}, past the window at ${m.viewport}`,
    );
    assert.ok(m.top < 120, `popup starts at ${m.top}, not under the trigger`);
    assert.ok(m.scrollHeight > m.clientHeight, 'the popup does not scroll');
    assert.equal(m.overscroll, 'contain');
    await page.context().close();
  });

  test(`${path}: a long menu over a trigger near the bottom opens above it, inside the window`, async () => {
    const page = await load(820);
    const m = await measure(page);
    const trigger = await page.getByRole('button', { name: 'Version' }).boundingBox();
    assert.ok(m.top >= 0, `popup starts at ${m.top}, above the window`);
    assert.ok(m.bottom <= trigger.y, `popup ends at ${m.bottom}, over the trigger at ${trigger.y}`);
    assert.ok(m.scrollHeight > m.clientHeight, 'the popup does not scroll');
    await page.context().close();
  });

  test(`${path}: arrowing to the last item scrolls it into view`, async () => {
    const page = await load(40);
    const last = await arrowToLast(page);
    assert.match(last.text, new RegExp(`Version ${COUNT}(?!\\d)`));
    assert.ok(
      last.itemBottom <= last.popupBottom + 0.5,
      `last item ends at ${last.itemBottom}, below the popup at ${last.popupBottom}`,
    );
    await page.context().close();
  });
}

test('plain HTML: arrowing to the last item while the menu still opens scrolls it into view', async () => {
  const page = await plainPage(40, DAYS, '.os-menu-popup { --os-dur-pop: 5s; }');
  const last = await arrowToLast(page);
  assert.ok(
    last.itemBottom <= last.popupBottom + 0.5,
    `last item ends at ${last.itemBottom}, below the popup at ${last.popupBottom}`,
  );
  await page.context().close();
});

test('plain HTML: choosing an item below the fold keeps the menu scrolled to it', async () => {
  const page = await plainPage(40);
  await arrowToLast(page);
  const item = page.getByRole('menuitemradio', { name: new RegExp(`Version ${COUNT}(?!\\d)`) });
  await item.click();
  const at = await item.evaluate((el) => {
    const box = el.closest('[role=menu]').getBoundingClientRect();
    return {
      bottom: el.getBoundingClientRect().bottom,
      popup: Math.min(box.bottom, globalThis.innerHeight),
    };
  });
  assert.equal(await item.getAttribute('aria-checked'), 'true');
  assert.ok(
    at.bottom <= at.popup + 0.5,
    `chosen item ends at ${at.bottom}, below the popup at ${at.popup}`,
  );
  await page.context().close();
});

test('plain HTML: a short menu keeps its height and flips above a trigger near the bottom', async () => {
  const page = await plainPage(840, DAYS.slice(0, 1));
  const m = await measure(page);
  const trigger = await page.getByRole('button', { name: 'Version' }).boundingBox();
  assert.equal(m.scrollHeight, m.clientHeight, 'a short menu scrolls');
  assert.ok(
    m.bottom <= trigger.y,
    `popup ends at ${m.bottom}, not above the trigger at ${trigger.y}`,
  );
  await page.context().close();
});
