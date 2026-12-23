import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ENGINE, layoutFrames, launchEngine, timingProblems } from './support/layout-frames.mjs';
import {
  OUTSIDE,
  READ,
  STATE,
  atOnceProblems as atOnceOf,
  exitProblems as exitOf,
  fmt,
  opened,
  pageWith as pageOf,
  placeProblems,
  poseProblems,
  press,
  pressAt,
  stepped,
  tokensOf,
} from './support/popup-exit.mjs';

// Plain HTML Menu, Popover panel and Dialog leave the same way in every engine: closed by a pointer press
// the popup fades where it sat, with its scrim; a key, reduced motion or a script closes it at once. Read
// by time from paused animations, never from wall time. ENGINE=firefox or webkit runs it in that engine.

const PARTS = {
  Menu: {
    popup: '#os-menu-demo',
    trigger: '#os-menu-demo-trigger',
    exit: '--os-dur-pop-exit',
    pose: 'slides 4px off its trigger',
  },
  Popover: {
    pose: 'slides 4px off its trigger',
    popup: '#os-popover-demo',
    trigger: '#os-popover-demo-trigger',
    exit: '--os-dur-pop-exit',
  },
  Dialog: {
    pose: 'shrinks to 0.96',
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

const pageWith = (names, options) => pageOf(browser, names, options);
const exitProblems = (page, name, act, options) =>
  exitOf(page, { ...PARTS[name], scrim: name === 'Dialog' }, act, options);
const atOnceProblems = (page, name, act) => atOnceOf(page, PARTS[name], act);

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
  for (const [cause, act] of Object.entries(causes).slice(0, 1)) {
    test('plain HTML: ' + name + ' closed by ' + cause + ' fades where it sat', async () => {
      const page = await pageWith([name]);
      await opened(page, part);
      assert.deepEqual(await exitProblems(page, name, act(page)), []);
      await page.context().close();
    });
  }
  test('plain HTML: ' + name + ' ends its exit at the pose the CSS exit had', async () => {
    const page = await pageWith([name]);
    await opened(page, part);
    const [cause] = Object.values(causes);
    assert.deepEqual(await poseProblems(page, part, cause(page)), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' closed with Escape leaves at once', async () => {
    const page = await pageWith([name]);
    await opened(page, part);
    assert.deepEqual(await atOnceProblems(page, name, () => page.keyboard.press('Escape')), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' under reduced motion fades where it sat, not moving', async () => {
    const page = await pageWith([name], { reducedMotion: 'reduce' });
    await opened(page, part);
    const [cause] = Object.values(causes);
    assert.deepEqual(await exitProblems(page, name, cause(page), { reduced: true }), []);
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
