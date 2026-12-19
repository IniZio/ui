import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { launch, open, token } from './support/styled-page.mjs';
import { bundle } from './support/react-page.mjs';
import { read } from './support/conversation.mjs';

// Disclosure: a native details with a quiet head that folds a block of content. The head holds a
// chevron marker that turns when open, then the label on one line. It folds with no script, in
// plain HTML as in React.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Disclosure } from ${JSON.stringify(entry)};
const s = window.scenario;
const body = () => h('div', { className: 'probe' }, 'Body text');
function Controlled() {
  const [open, setOpen] = useState(false);
  const change = (next) => {
    window.events.push(next);
    if (s.follow) setOpen(next);
  };
  return h('div', null,
    h(Disclosure, { label: s.label, open, onOpenChange: change }, body()),
    h('button', { id: 'external', onClick: () => setOpen((now) => !now) }, 'External'));
}
function Page() {
  if (s.mode === 'controlled') return h(Controlled);
  const inner = h(Disclosure, { label: 'Inner heading' }, h('div', { className: 'probe' }, 'Inner text'));
  const props = {
    label: s.label,
    size: s.size,
    defaultOpen: s.defaultOpen,
    onOpenChange: (next) => window.events.push(next),
  };
  const node = h(Disclosure, props, s.nested ? inner : body());
  return s.box ? h('div', { style: { width: s.box + 'px' } }, node) : node;
}
createRoot(document.getElementById('root')).render(h(Page));`;

const marker =
  '<svg class="os-icon os-disclosure-marker" aria-hidden="true" data-glyph="chevron-right"><use href="#chevron-right"></use></svg>';
const details = ({ label, size = 'md', defaultOpen }, inner) =>
  `<details class="os-disclosure" data-size="${size}"${defaultOpen ? ' open' : ''}><summary class="os-disclosure-head">${marker}<span class="os-disclosure-label" title="${label}">${label}</span></summary>${inner}</details>`;
const htmlMarkup = (scenario) => {
  const inner = scenario.nested
    ? details({ label: 'Inner heading' }, '<div class="probe">Inner text</div>')
    : '<div class="probe">Body text</div>';
  const node = details(scenario, inner);
  return scenario.box ? `<div style="width:${scenario.box}px">${node}</div>` : node;
};

let browser;
let script;
before(async () => {
  script = await bundle(SOURCE);
  browser = await launch();
});
after(() => browser?.close());

const LABEL = 'Setup notes';
const scene = (extra = {}) => ({ label: LABEL, ...extra });
const react = async (scenario, options) => {
  const page = await open(browser, '<div id="root"></div>', options);
  await page.evaluate((s) => Object.assign(globalThis, { scenario: s, events: [] }), scenario);
  await page.addScriptTag({ content: script });
  await page.locator('.os-disclosure').first().waitFor();
  return page;
};
const html = (scenario, options) => open(browser, htmlMarkup(scenario), options);
const FORMS = [
  ['React', react],
  ['HTML', html],
];

const HEAD = '.os-disclosure-head';
const MARKER = '.os-disclosure-marker';
const isOpen = (page) =>
  page
    .locator('.os-disclosure')
    .first()
    .evaluate((el) => el.open);
const bodyShown = (page) => page.locator('.probe').first().isVisible();
const events = (page) => page.evaluate(() => globalThis.events);

for (const [name, form] of FORMS) {
  test(
    name + ': closed hides the body, and Enter and Space on the head open and close it',
    async () => {
      const page = await form(scene());
      assert.equal(await isOpen(page), false);
      assert.equal(await bodyShown(page), false);
      await page.locator(HEAD).focus();
      await page.keyboard.press('Enter');
      assert.equal(await isOpen(page), true);
      assert.equal(await bodyShown(page), true);
      await page.keyboard.press('Space');
      assert.equal(await isOpen(page), false);
      await page.keyboard.press('Space');
      assert.equal(await isOpen(page), true);
      await page.keyboard.press('Enter');
      assert.equal(await isOpen(page), false);
      assert.equal(await bodyShown(page), false);
    },
  );

  test(name + ': the marker turns from the end side to 90 degrees when open', async () => {
    const page = await form(scene(), { reducedMotion: 'reduce' });
    assert.equal((await read(page, MARKER, ['rotate'])).rotate, 'none');
    await page.locator(HEAD).click();
    assert.equal((await read(page, MARKER, ['rotate'])).rotate, '90deg');
    await page.locator(HEAD).click();
    assert.equal((await read(page, MARKER, ['rotate'])).rotate, 'none');
    const opened = await form(scene({ defaultOpen: true }), { reducedMotion: 'reduce' });
    assert.equal((await read(opened, MARKER, ['rotate'])).rotate, '90deg');
  });

  test(name + ': the marker is a 10px faint chevron before the label', async () => {
    const page = await form(scene());
    const got = await read(page, MARKER, ['width', 'height', 'color']);
    assert.deepEqual(got, {
      width: '10px',
      height: '10px',
      color: await token(page, 'faint', 'color'),
    });
    assert.equal(await page.locator(MARKER).getAttribute('data-glyph'), 'chevron-right');
    const order = await page
      .locator(HEAD)
      .evaluate((el) => [...el.children].map((child) => child.tagName.toLowerCase()));
    assert.deepEqual(order, ['svg', 'span']);
  });

  test(
    name + ': the marker moves on motion tokens, and not at all under reduced motion',
    async () => {
      const calm = await form(scene(), { reducedMotion: 'no-preference' });
      const moving = await read(calm, MARKER, ['transitionProperty', 'transitionDuration']);
      assert.match(moving.transitionProperty, /rotate/);
      assert.equal(moving.transitionDuration, '0.15s');
      const still = await form(scene(), { reducedMotion: 'reduce' });
      assert.equal((await read(still, MARKER, ['transitionDuration'])).transitionDuration, '0s');
    },
  );

  test(name + ': the md head is a 24px muted strong line of 12px text, 6px apart', async () => {
    const page = await form(scene());
    const got = await read(page, HEAD, [
      'display',
      'alignItems',
      'columnGap',
      'cursor',
      'fontSize',
      'fontWeight',
      'color',
      'listStyleType',
    ]);
    assert.deepEqual(got, {
      display: 'flex',
      alignItems: 'center',
      columnGap: '6px',
      cursor: 'pointer',
      fontSize: '12px',
      fontWeight: await token(page, 'weight-strong', 'fontWeight'),
      color: await token(page, 'muted', 'color'),
      listStyleType: 'none',
    });
    assert.equal((await page.locator(HEAD).boundingBox()).height, 24);
    const root = await read(page, '.os-disclosure', ['display', 'fontSize', 'lineHeight']);
    assert.deepEqual(root, { display: 'block', fontSize: '13px', lineHeight: '18px' });
  });

  test(
    name + ': the sm head is regular weight with 3px above and below and no fixed height',
    async () => {
      const page = await form(scene({ size: 'sm' }));
      const got = await read(page, HEAD, ['fontSize', 'fontWeight', 'paddingTop', 'paddingBottom']);
      assert.deepEqual(got, {
        fontSize: '12px',
        fontWeight: '400',
        paddingTop: '3px',
        paddingBottom: '3px',
      });
      assert.equal((await read(page, HEAD, ['height', 'maxHeight'])).maxHeight, 'none');
      assert.equal((await page.locator(HEAD).boundingBox()).height, 18 + 6);
    },
  );

  test(name + ': hover takes the text colour at once', async () => {
    const page = await form(scene());
    await page.locator(HEAD).hover();
    assert.equal((await read(page, HEAD, ['color'])).color, await token(page, 'text', 'color'));
    assert.notEqual(await token(page, 'text', 'color'), await token(page, 'muted', 'color'));
  });

  test(name + ': keyboard focus draws the package ring on the head', async () => {
    const page = await form(scene());
    await page.keyboard.press('Tab');
    const focused = await page
      .locator(HEAD)
      .evaluate((el) => el === globalThis.document.activeElement);
    assert.equal(focused, true);
    const got = await read(page, HEAD, [
      'outlineStyle',
      'outlineWidth',
      'outlineOffset',
      'outlineColor',
    ]);
    assert.deepEqual(got, {
      outlineStyle: 'solid',
      outlineWidth: '2px',
      outlineOffset: '2px',
      outlineColor: await token(page, 'focus', 'outlineColor'),
    });
  });

  test(
    name + ': under a coarse pointer the hit area of the head grows to the touch size',
    async () => {
      const page = await form(scene(), { touch: true });
      const got = await page.locator(HEAD).evaluate((el) => {
        const cs = globalThis.getComputedStyle(el, '::before');
        return [cs.position, cs.width, cs.height];
      });
      const head = await page.locator(HEAD).boundingBox();
      assert.deepEqual(got, ['absolute', head.width + 'px', '44px']);
      assert.equal((await page.locator(HEAD).boundingBox()).height, 24);
      const mouse = await form(scene());
      const none = await mouse
        .locator(HEAD)
        .evaluate((el) => globalThis.getComputedStyle(el, '::before').content);
      assert.equal(none, 'none');
    },
  );

  test(name + ': the body is the children, flush under the head and not indented', async () => {
    const page = await form(scene({ defaultOpen: true }));
    const [head, probe, root] = await Promise.all(
      [HEAD, '.probe', '.os-disclosure'].map((selector) =>
        page.locator(selector).first().boundingBox(),
      ),
    );
    assert.equal(probe.x, root.x);
    assert.equal(probe.y, head.y + head.height);
  });

  test(
    name + ': a long label stays on one line, ends in an ellipsis at 240px and does not overflow',
    async () => {
      const long = 'Configuration notes for the staging rollout of the new queue workers';
      const page = await form(scene({ label: long, box: 240, defaultOpen: true }));
      const got = await page.locator('.os-disclosure-label').evaluate((el) => {
        const cs = globalThis.getComputedStyle(el);
        return {
          overflow: cs.overflow,
          textOverflow: cs.textOverflow,
          whiteSpace: cs.whiteSpace,
          cut: el.scrollWidth > el.clientWidth,
          title: el.getAttribute('title'),
        };
      });
      assert.deepEqual(got, {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        cut: true,
        title: long,
      });
      const widths = await page
        .locator('.os-disclosure')
        .evaluate((el) => [el.scrollWidth, el.clientWidth]);
      assert.deepEqual(widths, [240, 240]);
      assert.equal((await page.locator(HEAD).boundingBox()).height, 24);
    },
  );

  test(name + ': a disclosure nested in another opens and closes on its own', async () => {
    const page = await form(scene({ nested: true, defaultOpen: true }));
    const inner = page.locator('.os-disclosure .os-disclosure').first();
    assert.equal(await inner.evaluate((el) => el.open), false);
    assert.equal(await page.getByText('Inner text').isVisible(), false);
    await inner.locator(HEAD).click();
    assert.equal(await page.getByText('Inner text').isVisible(), true);
    await page.locator(HEAD).first().click();
    assert.equal(
      await page
        .locator('.os-disclosure')
        .first()
        .evaluate((el) => el.open),
      false,
    );
    assert.equal(await inner.evaluate((el) => el.open), true);
  });

  test(name + ': in a right-to-left page the closed marker points to the end side', async () => {
    const page = await form(scene(), { reducedMotion: 'reduce' });
    await page.evaluate(() => {
      globalThis.document.documentElement.dir = 'rtl';
    });
    assert.deepEqual(await read(page, MARKER, ['rotate', 'scale']), {
      rotate: 'none',
      scale: '-1 1',
    });
    await page.locator(HEAD).click();
    assert.deepEqual(await read(page, MARKER, ['rotate', 'scale']), {
      rotate: '-90deg',
      scale: '-1 1',
    });
  });
}

test('React: onOpenChange is called once for each toggle of an uncontrolled disclosure', async () => {
  const page = await react(scene());
  await page.locator(HEAD).click();
  await page.locator(HEAD).click();
  await page.keyboard.press('Enter');
  assert.deepEqual(await events(page), [true, false, true]);
  const first = await react(scene({ defaultOpen: true }));
  assert.equal(await isOpen(first), true);
  assert.deepEqual(await events(first), []);
});

test('React: a controlled disclosure follows open and calls onOpenChange once for each toggle', async () => {
  const page = await react(scene({ mode: 'controlled', follow: true }));
  assert.equal(await isOpen(page), false);
  await page.locator(HEAD).click();
  assert.equal(await isOpen(page), true);
  assert.equal(await bodyShown(page), true);
  assert.deepEqual(await events(page), [true]);
  await page.locator('#external').click();
  assert.equal(await isOpen(page), false);
  assert.deepEqual(await events(page), [true]);
  await page.locator('#external').click();
  assert.equal(await isOpen(page), true);
  await page.locator(HEAD).focus();
  await page.keyboard.press('Space');
  assert.equal(await isOpen(page), false);
  assert.deepEqual(await events(page), [true, false]);
});

test('React: a controlled disclosure whose owner ignores the request stays as it is', async () => {
  const page = await react(scene({ mode: 'controlled', follow: false }));
  await page.locator(HEAD).click();
  assert.equal(await isOpen(page), false);
  assert.equal(await bodyShown(page), false);
  assert.deepEqual(await events(page), [true]);
});

test('the plain-HTML reference folds with no script loaded', async () => {
  const fixture = await readFile(
    new URL('../src/components/Disclosure/Disclosure.html', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(fixture, /<script/);
  const page = await open(browser, fixture);
  assert.equal(await page.evaluate(() => globalThis.document.scripts.length), 0);
  const closed = page.locator('details.os-disclosure').first();
  assert.equal(await closed.evaluate((el) => el.open), false);
  const height = async () => (await closed.boundingBox()).height;
  const folded = await height();
  assert.equal(folded, 24);
  await closed.locator(HEAD).click();
  assert.ok((await height()) > folded);
  await closed.locator(HEAD).click();
  assert.equal(await height(), folded);
});

test('React and HTML give the disclosure the same geometry, closed and open', async () => {
  const geometry = (page) =>
    page.evaluate(() =>
      [...globalThis.document.querySelectorAll('[class^="os-disclosure"], svg.os-icon')].map(
        (el) => {
          const r = el.getBoundingClientRect();
          const round = (n) => Math.round(n * 100) / 100;
          return [
            el.getAttribute('class'),
            round(r.x),
            round(r.y),
            round(r.width),
            round(r.height),
          ];
        },
      ),
    );
  const cases = [{}, { defaultOpen: true }, { size: 'sm' }, { box: 240, label: 'x '.repeat(80) }];
  for (const extra of cases) {
    const a = await geometry(await react(scene(extra)));
    const b = await geometry(await html(scene(extra)));
    assert.deepEqual(a, b, JSON.stringify(extra));
  }
});
