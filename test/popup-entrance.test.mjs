import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { motion, record, slowMotion, stop } from './support/popup-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';

// Law 2. An anchored popup does not scale. It fades in and slides 4px away from the trigger, on the side the
// popup sits: down from a trigger above it, up from one below it, and sideways from the item that owns a
// submenu. Read per painted frame at a fifth of the speed, for a pointer open, in React and in plain HTML:
//
//   a  no frame has a scale other than 1
//   b  every frame is offset by at most 4px on the trigger's axis and by 0 on the other axis, toward the trigger
//   c  the far edge of the popup travels at most 4px, on a menu of 4 items and on one of 14 rows
//
// The side is read from where the popup comes to rest against its trigger, not from an attribute, so a popup
// that flipped is held to the side it flipped to. The popup also rests clear of its trigger, wherever it lands.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = (name) =>
  readFile(new URL('../src/components/' + name + '/' + name + '.html', import.meta.url), 'utf8');

const REACH = 4;
const TOLERANCE = 0.01;
const PLACES = {
  'top-left': { left: '40px', top: '40px' },
  'bottom-left': { left: '40px', bottom: '12px' },
  'bottom-right': { right: '12px', bottom: '12px' },
  'top-right': { right: '12px', top: '40px' },
};

const source = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ContextMenu, Menu, MenuItem, MenuSubmenu, Popover, SearchSelect } from ${entry};
const scene = globalThis.__scene;
const items = (rows) => rows
  ? Array.from({ length: rows }, (_, i) => h(MenuItem, { key: i }, 'Action ' + (i + 1)))
  : [
      h(MenuItem, { key: 'a' }, 'Rerun'),
      h(MenuItem, { key: 'b' }, 'Pause'),
      h(MenuSubmenu, { key: 'c', label: 'Assign to' }, h(MenuItem, null, 'Sam Kade'), h(MenuItem, null, 'Ines Varga')),
      h(MenuItem, { key: 'd' }, 'Export logs'),
    ];
const repos = Array.from({ length: 10 }, (_, i) => ({ value: 'r' + i, label: 'example-org/repository-' + i }));
function Select() {
  const [value, setValue] = useState('r0');
  return h(SearchSelect, { items: repos, value, onValueChange: setValue, label: 'Repository' });
}
const at = h('div', { style: { position: 'fixed', ...scene.place } },
  scene.part === 'Menu' ? h(Menu, { trigger: h('button', { id: 'trigger' }, 'Run actions') }, items(scene.rows))
  : scene.part === 'Popover' ? h(Popover, { trigger: h('button', { id: 'trigger' }, 'Display'), title: 'Display', align: scene.align ?? 'start' }, h('p', null, 'Show passed runs'))
  : h(Select));
const area = h(ContextMenu, { target: h('div', { id: 'area', tabIndex: 0, style: { position: 'fixed', inset: 0 } }, 'Run 4182') }, items());
createRoot(globalThis.document.getElementById('root')).render(scene.part === 'ContextMenu' ? area : at);`;

let browser;
let code;
before(async () => {
  browser = await launch();
  code = await bundle(source);
});
after(() => browser?.close());

const rectOf = (box) => [box.x, box.y, box.x + box.width, box.y + box.height];
const near = (a, b) => Math.abs(a - b) <= TOLERANCE;

/**
 * Records the popup the selector names while the act opens it, slowed to a fifth, and checks the entrance.
 * With an axis ('x' or 'y') the popup must sit on one side of the anchor along it and slide 4px away from
 * that side. With none (a context menu) it may slide on either axis, but on one.
 * Returns the far edge's travel, in px.
 */
async function enters(page, selector, act, anchor, axis) {
  await slowMotion(page);
  await record(page, selector);
  await act();
  await page.waitForTimeout(1400);
  const [frames] = await stop(page);
  assert.ok(frames?.length > 1, 'no visible frames');
  const rest = frames.at(-1).rect;
  const moves = frames.map(motion);
  moves.forEach((m, i) => {
    assert.ok(
      near(m.sx, 1) && near(m.sy, 1) && !m.turned,
      'frame ' +
        (i + 1) +
        ' of ' +
        frames.length +
        ' has scale ' +
        m.sx.toFixed(3) +
        ', ' +
        m.sy.toFixed(3),
    );
  });
  if (axis) {
    const at = axis === 'y' ? 1 : 0;
    const centre = (r) => (r[at] + r[at + 2]) / 2;
    const away = centre(rest) > centre(anchor) ? 1 : -1;
    const along = (m) => (axis === 'y' ? m.ty : m.tx);
    const across = (m) => (axis === 'y' ? m.tx : m.ty);
    moves.forEach((m, i) => {
      const frame = 'frame ' + (i + 1) + ' of ' + frames.length;
      assert.ok(
        near(across(m), 0),
        frame + ' is offset ' + across(m).toFixed(2) + 'px across the trigger',
      );
      const toward = -along(m) * away;
      assert.ok(
        toward >= -TOLERANCE && toward <= REACH + TOLERANCE,
        frame +
          ' is ' +
          along(m).toFixed(2) +
          'px along ' +
          axis +
          ' for a popup that sits ' +
          (away > 0 ? 'after' : 'before') +
          ' its trigger',
      );
    });
    const first = -along(moves[0]) * away;
    assert.ok(
      first >= 1,
      'the first frame is only ' + first.toFixed(2) + 'px from rest: it does not slide',
    );
  } else {
    moves.forEach((m, i) => {
      assert.ok(
        Math.min(Math.abs(m.tx), Math.abs(m.ty)) <= TOLERANCE &&
          Math.max(Math.abs(m.tx), Math.abs(m.ty)) <= REACH + TOLERANCE,
        'frame ' + (i + 1) + ' is offset ' + m.tx.toFixed(2) + 'px, ' + m.ty.toFixed(2) + 'px',
      );
    });
  }
  const travel = Math.max(...frames.flatMap((f) => f.rect.map((v, i) => Math.abs(v - rest[i]))));
  assert.ok(travel <= REACH + TOLERANCE, 'the far edge travels ' + travel.toFixed(1) + 'px');
  return travel;
}

/** The popup rests outside its trigger on the axis, or overlaps it by at most the submenu's 4px. */
const clearOf = (rest, anchor, axis, overlap = 0) => {
  const at = axis === 'y' ? 1 : 0;
  const after = rest[at] >= anchor[at + 2] - overlap - 1;
  const before = rest[at + 2] <= anchor[at] + overlap + 1;
  assert.ok(after || before, 'the popup overlaps its trigger along ' + axis);
};

const reactPage = async (scene) => {
  const page = await open(browser, '<div id="root"></div>');
  await page.evaluate((s) => (globalThis.__scene = s), scene);
  await page.addScriptTag({ content: code });
  await page
    .locator(scene.part === 'ContextMenu' ? '#area' : '#trigger, .os-search-select-trigger')
    .first()
    .waitFor();
  return page;
};

const PLAIN = {
  Menu: {
    trigger: '#os-menu-demo-trigger',
    mover: '#os-menu-demo-trigger',
    popup: '#os-menu-demo',
  },
  Popover: {
    trigger: '#os-popover-demo-trigger',
    mover: '#os-popover-demo-trigger',
    popup: '#os-popover-demo',
  },
  SearchSelect: {
    trigger: '#repo-trigger',
    mover: '.os-search-select:has(#repo-trigger)',
    popup: '#repo-popup',
  },
};

/** A plain HTML fixture with its trigger moved to a place, and a menu cut or grown to a number of rows. */
const plainPage = async (name, place, { rows } = {}) => {
  const part = PLAIN[name];
  const page = await open(browser, await fixture(name));
  await page.addScriptTag({ content: script });
  if (rows) {
    await page.locator(part.popup).evaluate((popup, n) => {
      popup.innerHTML = Array.from(
        { length: n },
        (_, i) =>
          '<div class="os-menu-item" role="menuitem" tabindex="-1" data-tone="default"><span class="os-menu-label">Action ' +
          (i + 1) +
          '</span></div>',
      ).join('');
    }, rows);
  }
  await page.locator(part.mover).evaluate((el, spot) => {
    el.style.setProperty('position', 'fixed');
    for (const [k, v] of Object.entries(spot)) el.style.setProperty(k, v);
  }, place);
  return page;
};

const click = (page, locator) => async () => {
  const box = await locator.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

const className = (name) =>
  '.os-' + name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase() + '-popup';

for (const [place, spot] of Object.entries(PLACES)) {
  for (const name of ['Menu', 'Popover', 'SearchSelect']) {
    test(
      'React: ' + name + ' at the ' + place + ' fades in and slides 4px from its trigger',
      async (t) => {
        const page = await reactPage({ part: name, place: spot });
        const trigger = page.locator('#trigger, .os-search-select-trigger').first();
        const anchor = rectOf(await trigger.boundingBox());
        const travel = await enters(page, className(name), click(page, trigger), anchor, 'y');
        const rest = rectOf(await page.locator(className(name)).boundingBox());
        clearOf(rest, anchor, 'y');
        t.diagnostic('far edge travel ' + travel.toFixed(2) + 'px');
        await page.context().close();
      },
    );
    test(
      'plain HTML: ' + name + ' at the ' + place + ' fades in and slides 4px from its trigger',
      async (t) => {
        const page = await plainPage(name, spot);
        const trigger = page.locator(PLAIN[name].trigger);
        const anchor = rectOf(await trigger.boundingBox());
        const travel = await enters(page, PLAIN[name].popup, click(page, trigger), anchor, 'y');
        const rest = rectOf(await page.locator(PLAIN[name].popup).boundingBox());
        clearOf(rest, anchor, 'y');
        t.diagnostic('far edge travel ' + travel.toFixed(2) + 'px');
        await page.context().close();
      },
    );
  }
}

for (const align of ['end', 'center']) {
  test(
    "React: a Popover aligned to its trigger's " + align + ' slides 4px from its trigger',
    async () => {
      const page = await reactPage({
        part: 'Popover',
        place: { left: '560px', top: '40px' },
        align,
      });
      const trigger = page.locator('#trigger');
      const anchor = rectOf(await trigger.boundingBox());
      await enters(page, '.os-popover-popup', click(page, trigger), anchor, 'y');
      await page.context().close();
    },
  );
}

// The far edge of a tall menu moves as far as a short one's. A 4 item menu comes from the scenes above.
for (const rows of [4, 14]) {
  for (const [place, spot] of Object.entries({
    'top-left': PLACES['top-left'],
    'bottom-left': PLACES['bottom-left'],
  })) {
    test(
      'React: the far edge of a ' + rows + ' row menu at the ' + place + ' travels at most 4px',
      async (t) => {
        const page = await reactPage({ part: 'Menu', place: spot, rows });
        const trigger = page.locator('#trigger');
        const anchor = rectOf(await trigger.boundingBox());
        const travel = await enters(page, '.os-menu-popup', click(page, trigger), anchor, 'y');
        t.diagnostic('far edge travel ' + travel.toFixed(2) + 'px');
        await page.context().close();
      },
    );
    test(
      'plain HTML: the far edge of a ' +
        rows +
        ' row menu at the ' +
        place +
        ' travels at most 4px',
      async (t) => {
        const page = await plainPage('Menu', spot, { rows });
        const trigger = page.locator(PLAIN.Menu.trigger);
        const anchor = rectOf(await trigger.boundingBox());
        const travel = await enters(page, PLAIN.Menu.popup, click(page, trigger), anchor, 'y');
        t.diagnostic('far edge travel ' + travel.toFixed(2) + 'px');
        await page.context().close();
      },
    );
  }
}

// A submenu opens beside its item: after it, or before it where it flips at the window edge. It slides 4px
// along x from the side it sits on. Neither rendering mirrors for right to left, so the side is the physical one.
for (const [place, spot] of Object.entries({
  'top-left': PLACES['top-left'],
  'top-right': PLACES['top-right'],
})) {
  test('React: a submenu of a menu at the ' + place + ' slides 4px from its item', async (t) => {
    const page = await reactPage({ part: 'Menu', place: spot });
    await page.locator('#trigger').click();
    const item = page.getByRole('menuitem', { name: 'Assign to' });
    await item.waitFor();
    await page.waitForTimeout(400);
    const anchor = rectOf(await item.boundingBox());
    const travel = await enters(
      page,
      '.os-menu-popup[data-submenu]',
      () => item.hover(),
      anchor,
      'x',
    );
    const rest = rectOf(await page.locator('.os-menu-popup[data-submenu]').boundingBox());
    clearOf(rest, anchor, 'x', 4);
    t.diagnostic('far edge travel ' + travel.toFixed(2) + 'px');
    await page.context().close();
  });
  test(
    'plain HTML: a submenu of a menu at the ' + place + ' slides 4px from its item',
    async (t) => {
      const page = await plainPage('Menu', spot);
      await page.locator('#os-menu-demo-trigger').click();
      const item = page.locator('#os-menu-demo-assign');
      await page.waitForTimeout(400);
      const anchor = rectOf(await item.boundingBox());
      const travel = await enters(
        page,
        '#os-menu-demo-assign-menu',
        () => item.hover(),
        anchor,
        'x',
      );
      const rest = rectOf(await page.locator('#os-menu-demo-assign-menu').boundingBox());
      clearOf(rest, anchor, 'x', 4);
      t.diagnostic('far edge travel ' + travel.toFixed(2) + 'px');
      await page.context().close();
    },
  );
}

// A context menu has no trigger: it slides 4px away from the pointer, down when it sits below the pointer and
// up when it sits above it, as near the bottom of the window. Opened from the keyboard it does not move.
const CONTEXT_PLACES = {
  'below the pointer': { top: '40px' },
  'above the pointer, near the window bottom': { bottom: '12px' },
};

/** A page with a context menu target at a place, the popup's selector, and the point a right-click opens it at. */
async function contextPage(rendering, place) {
  if (rendering === 'React') {
    const page = await reactPage({ part: 'ContextMenu' });
    const point = place.top ? [80, 80] : [80, 880];
    return { page, popup: '.os-menu-popup', target: page.locator('#area'), point };
  }
  const page = await plainPage('Menu', PLACES['top-left']);
  const target = page.locator('[data-context-menu]');
  await target.evaluate((el, spot) => {
    el.style.setProperty('position', 'fixed');
    el.style.setProperty('left', '400px');
    for (const [k, v] of Object.entries(spot)) el.style.setProperty(k, v);
  }, place);
  const box = await target.boundingBox();
  return { page, popup: '#os-menu-context', target, point: [box.x + 10, box.y + 6] };
}

for (const rendering of ['React', 'plain HTML']) {
  for (const [where, place] of Object.entries(CONTEXT_PLACES)) {
    test(
      rendering +
        ': a context menu opened with the pointer ' +
        where +
        ' fades in and slides 4px from it',
      async (t) => {
        const { page, popup, point } = await contextPage(rendering, place);
        const [x, y] = point;
        await slowMotion(page);
        await record(page, popup);
        await page.mouse.click(x, y, { button: 'right' });
        await page.waitForTimeout(1400);
        const [frames] = await stop(page);
        assert.ok(frames?.length > 1, 'no visible frames');
        assert.ok(
          frames.some((f) => f.opacity < 1 - TOLERANCE),
          'every frame is at full opacity: it does not fade in',
        );
        const rest = frames.at(-1).rect;
        const above = !!place.bottom;
        assert.ok(
          above ? rest[3] <= y + 1 : rest[1] >= y - 1,
          'the menu rests at ' +
            rest[1].toFixed(1) +
            ' to ' +
            rest[3].toFixed(1) +
            ', not ' +
            (above ? 'above' : 'below') +
            ' the pointer at ' +
            y,
        );
        await page.mouse.click(1, 1);
        await page.locator(popup).waitFor({ state: 'hidden' });
        await page.waitForTimeout(800);
        const travel = await enters(
          page,
          popup,
          () => page.mouse.click(x, y, { button: 'right' }),
          [x, y, x, y],
          'y',
        );
        t.diagnostic('far edge travel ' + travel.toFixed(2) + 'px');
        await page.context().close();
      },
    );
  }
  test(
    rendering + ': a context menu opened with the pointer after Escape closed one still fades in',
    async () => {
      const { page, popup, target, point } = await contextPage(
        rendering,
        CONTEXT_PLACES['below the pointer'],
      );
      await target.focus();
      await page.keyboard.press('Shift+F10');
      await page.locator(popup).waitFor();
      await page.keyboard.press('Escape');
      await page.locator(popup).waitFor({ state: 'hidden' });
      await slowMotion(page);
      await record(page, popup);
      await page.mouse.click(point[0], point[1], { button: 'right' });
      await page.waitForTimeout(1400);
      const [frames] = await stop(page);
      assert.ok(frames?.length > 1, 'no visible frames');
      assert.ok(
        frames.some((f) => f.opacity < 1 - TOLERANCE),
        'every frame is at full opacity: it does not fade in',
      );
      await page.context().close();
    },
  );
  test(rendering + ': a context menu opened with Shift+F10 neither fades nor slides', async () => {
    const { page, popup, target } = await contextPage(
      rendering,
      CONTEXT_PLACES['below the pointer'],
    );
    await target.focus();
    await slowMotion(page);
    await record(page, popup);
    await page.keyboard.press('Shift+F10');
    await page.waitForTimeout(1400);
    const [frames] = await stop(page);
    assert.ok(frames?.length > 1, 'no visible frames');
    frames.map(motion).forEach((m, i) => {
      const frame = 'frame ' + (i + 1) + ' of ' + frames.length;
      assert.ok(frames[i].opacity >= 1 - TOLERANCE, frame + ' has opacity ' + frames[i].opacity);
      assert.ok(
        near(m.tx, 0) && near(m.ty, 0),
        frame + ' is offset ' + m.tx.toFixed(2) + 'px, ' + m.ty.toFixed(2) + 'px',
      );
    });
    await page.context().close();
  });
}
