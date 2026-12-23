import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import {
  ENGINE,
  layoutFrames,
  launchEngine,
  stillProblems,
  timingProblems,
} from './support/layout-frames.mjs';
import { open } from './support/styled-page.mjs';

// Plain HTML Menu, Popover panel and Dialog leave the same way in every engine: closed by a pointer press
// the popup fades where it sat, with its scrim; a key, reduced motion or a script closes it at once. Read
// by time from paused animations, never from wall time. ENGINE=firefox or webkit runs it in that engine.

const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = (name) =>
  readFile(new URL('../src/components/' + name + '/' + name + '.html', import.meta.url), 'utf8');

const OUTSIDE = [1200, 860];
const NEAR = 0.5;

const PARTS = {
  Menu: { popup: '#os-menu-demo', trigger: '#os-menu-demo-trigger', exit: '--os-dur-pop-exit' },
  Popover: {
    popup: '#os-popover-demo',
    trigger: '#os-popover-demo-trigger',
    exit: '--os-dur-pop-exit',
  },
  Dialog: {
    popup: '#os-dialog-demo',
    trigger: '[command="show-modal"]',
    exit: '--os-dur-modal-exit',
  },
};

let browser;
before(async () => {
  browser = await launchEngine();
});
after(() => browser?.close());

/** The layout box, taken back through the popup's transform, and its opacity; null while it is not shown. */
const READ = (el) => {
  const cs = globalThis.getComputedStyle(el);
  if (cs.display === 'none') return null;
  const r = el.getBoundingClientRect();
  const m = new globalThis.DOMMatrix(cs.transform === 'none' ? undefined : cs.transform);
  const [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat);
  return [
    r.left - ox + m.a * ox - m.e,
    r.top - oy + m.d * oy - m.f,
    el.offsetWidth,
    el.offsetHeight,
    Number(cs.opacity),
  ];
};

const STATE = (el) => {
  const shown = el.matches(':popover-open') || el.open === true;
  const id = globalThis.CSS.escape(el.id);
  const trigger = globalThis.document.querySelector('[popovertarget="' + id + '"]');
  return (shown ? 'open' : 'closed') + ' ' + (trigger?.getAttribute('aria-expanded') ?? '');
};

async function pageWith(names, { reducedMotion = 'no-preference', places = {} } = {}) {
  const html = (await Promise.all(names.map(fixture))).join('');
  const page = await open(browser, html, { reducedMotion });
  await page.addScriptTag({ content: script });
  for (const [selector, spot] of Object.entries(places)) {
    await page.locator(selector).evaluate((el, at) => {
      el.style.setProperty('position', 'fixed');
      for (const [k, v] of Object.entries(at)) el.style.setProperty(k, v);
    }, spot);
  }
  return page;
}

const press = (page, selector) => async () => {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
const pressAt =
  (page, [x, y]) =>
  () =>
    page.mouse.click(x, y);

/** Opens the part with a press and lets its entrance finish, read from its own clock. */
async function opened(page, part) {
  await press(page, part.trigger)();
  await page.locator(part.popup).waitFor();
  await page.waitForFunction(
    (sel) => globalThis.document.querySelector(sel).getAnimations({ subtree: true }).length === 0,
    PARTS[part.name]?.popup ?? part.popup,
  );
}

const tokensOf = (page, sel, names) =>
  page.locator(sel).evaluate(
    (el, list) =>
      Object.fromEntries(
        list.map((n) => {
          const v = globalThis.getComputedStyle(el).getPropertyValue(n).trim();
          return [n, /m?s$/.test(v) ? parseFloat(v) * (v.endsWith('ms') ? 1 : 1000) : v];
        }),
      ),
    names,
  );

const restOf = (page, sel) =>
  page.locator(sel).evaluate((el) => ({
    style: el.getAttribute('style'),
    animations: el.getAnimations({ subtree: true }).length,
    attributes: [...el.attributes].map((a) => a.name + '=' + a.value).sort(),
  }));

const attributesOf = (page, sel) =>
  page.locator(sel).evaluate((el) => [...el.attributes].map((a) => a.name + '=' + a.value).sort());

const stepped = (run) => run.frames.filter((f) => f.t > run.inputAt);
const fmt = (v) => v.map((n) => Math.round(n * 100) / 100).join(', ');

/** The scrim fades with the dialog: its ::backdrop, or a stand-in the dialog draws. */
function scrimProblems(plan, timing) {
  const backdrop = timingProblems(plan, 'popup', 'opacity', { ...timing, pseudo: '::backdrop' });
  const standIn = timingProblems(plan, 'popup', 'boxShadow', timing);
  return backdrop.length && standIn.length
    ? ['the scrim does not fade: ' + backdrop.join('; ')]
    : [];
}

/** Every stepped sample shows the popup where it sat open, fading from 1 down to 0. */
function placeProblems(run) {
  const openAt = run.frames[0].value.slice(0, 4);
  const shown = stepped(run).filter((f) => f.value);
  if (shown.length < 10) return ['only ' + shown.length + ' stepped samples show the popup'];
  const off = shown.find((f) => f.value.some((v, i) => i < 4 && Math.abs(v - openAt[i]) > NEAR));
  const fades = shown.map((f) => f.value[4]);
  const rises = fades.some((o, i) => i && o > fades[i - 1] + 0.001);
  return [
    ...(off ? ['a sample sits at ' + fmt(off.value.slice(0, 4)) + ', not ' + fmt(openAt)] : []),
    ...(fades[0] < 0.9 || fades.at(-1) > 0.1 || rises
      ? ['the opacity runs ' + fmt(fades) + ', not from 1 down to 0']
      : []),
  ];
}

/** The state is closed on every sample after the input, and at rest it keeps no style, motion or attribute. */
async function restProblems(page, part, attributes, run) {
  const closed = await page.locator(part.popup).evaluate(STATE);
  const flipped = [...(run.painted ?? []), ...stepped(run).map((f) => f.state)];
  const other = flipped.find((s) => s !== closed);
  const rest = await restOf(page, part.popup);
  const kept = rest.attributes.filter((a) => !attributes.includes(a));
  return [
    ...(closed.startsWith('closed') ? [] : ['it rests in state ' + closed]),
    ...(other ? ['a sample after the input shows state ' + other] : []),
    ...(rest.style === null ? [] : ['it keeps style="' + rest.style + '"']),
    ...(rest.animations ? [rest.animations + ' animations still run'] : []),
    ...(kept.length ? ['it keeps ' + kept.join(' ')] : []),
  ];
}

/** Problems with an exit: fades on the token, holds its box, flips its state first, leaves nothing. */
async function exitProblems(page, name, act) {
  const part = PARTS[name];
  const tokens = await tokensOf(page, part.popup, [part.exit, '--os-ease-out']);
  const attributes = await attributesOf(page, part.popup);
  const run = await layoutFrames(page, {
    selector: part.popup,
    read: READ,
    state: STATE,
    act,
    plan: { popup: part.popup },
    step: true,
  });
  const timing = { end: tokens[part.exit], easing: tokens['--os-ease-out'] };
  return [
    ...timingProblems(run.plan, 'popup', 'opacity', timing),
    ...(name === 'Dialog' ? scrimProblems(run.plan, timing) : []),
    ...placeProblems(run),
    ...(await restProblems(page, part, attributes, run)),
  ];
}

/** Problems with a close that must land at once: no sample shows it, nothing runs on it. */
async function atOnceProblems(page, name, act) {
  const part = PARTS[name];
  const run = await layoutFrames(page, {
    selector: part.popup,
    read: READ,
    state: STATE,
    act,
    plan: { popup: part.popup },
    step: true,
  });
  const problems = stillProblems(run.plan, { fades: false });
  const shown = run.frames.filter((f) => f.state.startsWith('closed'));
  if (shown.length)
    problems.push(
      shown.length + ' samples after the input still show it, at ' + fmt(shown[0].value),
    );
  return problems;
}

const CAUSES = {
  Menu: {
    'a press outside': (page) => pressAt(page, OUTSIDE),
    'its trigger pressed again': (page) => press(page, PARTS.Menu.trigger),
    'an item picked': (page) =>
      press(page, '#os-menu-demo > [role="menuitem"]:not([aria-haspopup])'),
  },
  Popover: {
    'a press outside': (page) => pressAt(page, OUTSIDE),
    'its trigger pressed again': (page) => press(page, PARTS.Popover.trigger),
  },
  Dialog: {
    Cancel: (page) => press(page, '#os-dialog-demo [command="close"]'),
    'a press on its backdrop': (page) => pressAt(page, [5, 895]),
  },
};

for (const [name, causes] of Object.entries(CAUSES)) {
  const part = { ...PARTS[name], name };
  for (const [cause, act] of Object.entries(causes)) {
    test('plain HTML: ' + name + ' closed by ' + cause + ' fades where it sat', async () => {
      const page = await pageWith([name]);
      await opened(page, part);
      assert.deepEqual(await exitProblems(page, name, act(page)), []);
      await page.context().close();
    });
  }
  test('plain HTML: ' + name + ' closed with Escape leaves at once', async () => {
    const page = await pageWith([name]);
    await opened(page, part);
    assert.deepEqual(await atOnceProblems(page, name, () => page.keyboard.press('Escape')), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' under reduced motion leaves at once', async () => {
    const page = await pageWith([name], { reducedMotion: 'reduce' });
    await opened(page, part);
    const [cause] = Object.values(causes);
    assert.deepEqual(await atOnceProblems(page, name, cause(page)), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' closed by its own script leaves at once', async () => {
    const page = await pageWith([name]);
    await opened(page, part);
    const close = () =>
      page.locator(part.popup).evaluate((el) => (el.open ? el.close() : el.hidePopover()));
    assert.deepEqual(await atOnceProblems(page, name, close), []);
    await page.context().close();
  });
  const anchored = ENGINE === 'webkit' && name !== 'Dialog';
  const todo =
    anchored && 'WebKit drops the entrance of an anchored popover painted the frame before';
  test(
    'plain HTML: ' + name + ' reopened during its exit runs its entrance',
    { todo },
    async () => {
      const page = await pageWith([name]);
      await opened(page, part);
      const tokens = await tokensOf(page, part.popup, [
        name === 'Dialog' ? '--os-dur-modal' : '--os-dur-pop',
        '--os-ease-out',
      ]);
      const [cause] = Object.values(causes);
      const run = await layoutFrames(page, {
        selector: part.popup,
        read: READ,
        state: STATE,
        act: async () => {
          await cause(page)();
          await press(page, part.trigger)();
        },
        plan: { popup: part.popup },
        step: true,
      });
      const problems = timingProblems(run.plan, 'popup', 'opacity', {
        end: Object.values(tokens)[0],
      });
      const [first] = stepped(run);
      if (!first?.value || first.value[4] > 0.01)
        problems.push(
          'the entrance starts at ' +
            (first?.value ? fmt(first.value) : 'nothing') +
            ', not at opacity 0',
        );
      const rest = await page.locator(part.popup).evaluate(STATE);
      if (!rest.startsWith('open')) problems.push('it rests ' + rest + ', not open');
      assert.deepEqual(problems, []);
      await page.context().close();
    },
  );
}

test('plain HTML: a Popover opened during a Menu exit shows above the fading Menu', async () => {
  const page = await pageWith(['Menu', 'Popover'], {
    places: {
      '#os-menu-demo-trigger': { left: '40px', top: '40px' },
      '#os-popover-demo-trigger': { left: '320px', top: '40px' },
    },
  });
  await opened(page, { ...PARTS.Menu, name: 'Menu' });
  const run = await layoutFrames(page, {
    selector: '#os-menu-demo',
    read: (el) => {
      if (globalThis.getComputedStyle(el).display === 'none') return null;
      const other = globalThis.document.querySelector('#os-popover-demo');
      return [
        Number(globalThis.getComputedStyle(el).opacity),
        el.matches(':popover-open') ? 1 : 0,
        other.matches(':popover-open') ? 1 : 0,
      ];
    },
    act: press(page, '#os-popover-demo-trigger'),
    step: true,
  });
  const shown = stepped(run).filter((f) => f.value);
  const problems = [];
  if (shown.length < 10) problems.push('only ' + shown.length + ' samples show the fading menu');
  const below = shown.find((f) => f.value[1] !== 0 || f.value[2] !== 1);
  if (below)
    problems.push(
      'a sample has the menu in the top layer ' +
        below.value[1] +
        ' and the popover ' +
        below.value[2],
    );
  assert.deepEqual(problems, []);
  await page.context().close();
});

const INSIDE = {
  Menu: '#os-menu-demo > [role="separator"]',
  Popover: '#os-popover-demo',
};

for (const name of ['Menu', 'Popover']) {
  const part = { ...PARTS[name], name };
  test(
    'plain HTML: ' + name + ' pressed inside, then hidden by product code, leaves at once',
    async () => {
      const page = await pageWith([name]);
      await opened(page, part);
      const inside = await page.locator(INSIDE[name]).first().boundingBox();
      await page.mouse.click(inside.x + 4, inside.y + inside.height / 2);
      const shown = await page.locator(part.popup).evaluate((el) => el.matches(':popover-open'));
      assert.equal(shown, true, 'the press inside closed it');
      const close = () => page.locator(part.popup).evaluate((el) => el.hidePopover());
      assert.deepEqual(await atOnceProblems(page, name, close), []);
      await page.context().close();
    },
  );
  test('plain HTML: ' + name + ' closed during its entrance holds its resting place', async () => {
    const page = await pageWith([name]);
    await press(page, part.trigger)();
    await page.locator(part.popup).waitFor();
    const held = await page.locator(part.popup).evaluate((el) =>
      el.getAnimations().map((run) => {
        run.pause();
        // Early, where an ease-out entrance still sits most of its slide away.
        run.currentTime = run.effect.getComputedTiming().duration / 10;
        return run.currentTime;
      }),
    );
    assert.ok(held.length > 0, 'no entrance runs to hold');
    const run = await layoutFrames(page, {
      selector: part.popup,
      read: READ,
      state: STATE,
      act: pressAt(page, OUTSIDE),
      plan: { popup: part.popup },
      step: true,
    });
    const problems = placeProblems(run).filter((p) => !p.startsWith('the opacity runs'));
    assert.deepEqual(problems, []);
    await page.context().close();
  });
}
