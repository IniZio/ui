import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

const CASES = [
  { name: 'underline', variant: 'underline', size: undefined },
  { name: 'segmented md', variant: 'segmented', size: undefined },
  { name: 'segmented sm', variant: 'segmented', size: 'sm' },
  { name: 'segmented xs', variant: 'segmented', size: 'xs' },
];

const sizeAttr = (size) => (size ? ` data-size="${size}"` : '');

const buttons = ({ name, variant, size }) => `
  <div class="os-tabs" data-variant="${variant}"${sizeAttr(size)} data-case="button ${name}">
    <div class="os-tabs-list" role="tablist" aria-label="Buttons ${name}">
      <button type="button" class="os-tabs-tab" role="tab" aria-selected="true">Runs</button>
      <button type="button" class="os-tabs-tab" role="tab" aria-selected="false" tabindex="-1">Versions</button>
    </div>
  </div>`;

const links = ({ name, variant, size }, current) => `
  <nav class="os-tabs" data-variant="${variant}"${sizeAttr(size)} data-case="link ${current} ${name}" aria-label="Links ${name}">
    <div class="os-tabs-list">
      <a class="os-tabs-tab" href="#runs" aria-current="${current}">Runs</a>
      <a class="os-tabs-tab" href="#versions">Versions</a>
    </div>
  </nav>`;

const body = CASES.map((c) => buttons(c) + links(c, 'page') + links(c, 'true')).join('');

const REST = [
  'color',
  'textDecorationLine',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'backgroundColor',
  'boxShadow',
  'borderTopLeftRadius',
  'transform',
  'cursor',
];
const STATE = [...REST, 'outlineStyle', 'outlineWidth', 'outlineColor', 'outlineOffset'];

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const tabOf = (page, kind, name, which) =>
  page.locator(`[data-case="${kind} ${name}"] .os-tabs-tab`).nth(which);

const settle = (page) =>
  page.evaluate(() => Promise.all(globalThis.document.getAnimations().map((a) => a.finished)));

const read = async (page, tab, props) => {
  await settle(page);
  const box = await tab.boundingBox();
  const computed = await tab.evaluate((el, list) => {
    const cs = globalThis.getComputedStyle(el);
    return Object.fromEntries(list.map((p) => [p, cs[p]]));
  }, props);
  const cents = (n) => Math.round(n * 100) / 100;
  return { ...computed, height: cents(box.height), width: cents(box.width) };
};

const pointers = [
  { label: 'a mouse', touch: false },
  { label: 'a finger', touch: true },
];

for (const { label, touch } of pointers) {
  for (const c of CASES) {
    test(`${c.name}, ${label}: a link tab at rest and selected computes as a button tab`, async () => {
      const page = await open(browser, body, { touch });
      for (const [which, state] of [
        [0, 'selected'],
        [1, 'rest'],
      ]) {
        const button = await read(page, tabOf(page, 'button', c.name, which), REST);
        for (const current of ['page', 'true']) {
          const link = await read(page, tabOf(page, 'link ' + current, c.name, which), REST);
          assert.deepEqual(link, button, `${state} link (aria-current=${current}) differs`);
          assert.equal(link.textDecorationLine, 'none');
        }
      }
      await page.context().close();
    });
  }
}

test('a link tab marked aria-current is drawn as the selected tab, not as a rest tab', async () => {
  const page = await open(browser, body);
  const c = CASES[0];
  const current = await read(page, tabOf(page, 'link page', c.name, 0), REST);
  const rest = await read(page, tabOf(page, 'link page', c.name, 1), REST);
  const fill = (which) =>
    tabOf(page, 'link page', c.name, which).evaluate(
      (el) => globalThis.getComputedStyle(el, '::after').backgroundColor,
    );
  assert.notEqual(await fill(0), await fill(1));
  assert.notEqual(current.color, rest.color);
  await page.context().close();
});

// One mouse and one focus, so each tab takes the state alone and the reads are compared after.
const IN_STATE = {
  'focus-visible': {
    enter: async (page, tab) => {
      await tab.focus();
      assert.equal(await tab.evaluate((el) => el.matches(':focus-visible')), true);
    },
    leave: (page, tab) => tab.evaluate((el) => el.blur()),
  },
  hover: {
    enter: (page, tab) => tab.hover(),
    leave: (page) => page.mouse.move(0, 0),
  },
  pressed: {
    enter: async (page, tab) => {
      await tab.hover();
      await page.mouse.down();
    },
    leave: async (page) => {
      await page.mouse.up();
      await page.mouse.move(0, 0);
    },
  },
};

for (const c of CASES) {
  for (const [state, { enter, leave }] of Object.entries(IN_STATE)) {
    test(`${c.name}: a link tab in ${state} computes as a button tab`, async () => {
      const page = await open(browser, body);
      const reads = [];
      for (const kind of ['button', 'link page']) {
        const tab = tabOf(page, kind, c.name, 1);
        await enter(page, tab);
        reads.push(await read(page, tab, STATE));
        await leave(page, tab);
      }
      assert.deepEqual(reads[1], reads[0]);
      assert.equal(reads[1].textDecorationLine, 'none');
      await page.context().close();
    });
  }
}
