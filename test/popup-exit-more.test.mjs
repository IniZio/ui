import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launchEngine } from './support/layout-frames.mjs';
import {
  OUTSIDE,
  atOnceProblems,
  exitProblems,
  opened,
  pageWith,
  poseProblems,
  press,
  pressAt,
} from './support/popup-exit.mjs';

// The other plain HTML popups leave as Menu, Popover and Dialog do in popup-exit.test.mjs: closed by a
// pointer press they fade where they sat, with their scrim; a key, reduced motion or a script closes them
// at once. Read by time from paused animations. ENGINE=firefox or webkit runs it in that engine.

const PHONE = 390;

const PARTS = {
  Sheet: {
    fades: false,
    pose: 'slides off its edge',
    fixture: 'Sheet',
    popup: '#os-sheet-demo',
    trigger: '[command="show-modal"]',
    exit: '--os-dur-modal-exit',
    scrim: true,
    causes: {
      Close: (page) => press(page, '#os-sheet-demo [command="close"]'),
      'a press on its backdrop': (page) => pressAt(page, [5, 450]),
    },
    script: (el) => el.close(),
  },
  'Sheet on a phone': {
    fades: false,
    pose: 'slides off its edge',
    fixture: 'Sheet',
    width: PHONE,
    popup: '#os-sheet-demo',
    trigger: '[command="show-modal"]',
    exit: '--os-dur-modal-exit',
    scrim: true,
    causes: { Close: (page) => press(page, '#os-sheet-demo [command="close"]') },
    script: (el) => el.close(),
  },
  'Dialog on a phone': {
    pose: 'rises the sheet distance',
    fixture: 'Dialog',
    width: PHONE,
    popup: '#os-dialog-demo',
    trigger: '[command="show-modal"]',
    exit: '--os-dur-modal-exit',
    scrim: true,
    causes: {
      Cancel: (page) => press(page, '#os-dialog-demo [command="close"]'),
      'a press on its backdrop': (page) => pressAt(page, [195, 10]),
    },
    script: (el) => el.close(),
  },
  'Menu on a phone': {
    pose: 'rises the sheet distance',
    fixture: 'Menu',
    width: PHONE,
    popup: '#os-menu-demo',
    trigger: '#os-menu-demo-trigger',
    exit: '--os-dur-pop-exit',
    scrim: true,
    causes: {
      'a press on its scrim': (page) => pressAt(page, [195, 10]),
      'an item picked': (page) =>
        press(page, '#os-menu-demo > [role="menuitem"]:not([aria-haspopup])'),
    },
    script: (el) => el.hidePopover(),
  },
  'Popover on a phone': {
    pose: 'rises the sheet distance',
    fixture: 'Popover',
    width: PHONE,
    popup: '#os-popover-demo',
    trigger: '#os-popover-demo-trigger',
    exit: '--os-dur-pop-exit',
    scrim: true,
    causes: { 'a press on its scrim': (page) => pressAt(page, [195, 10]) },
    script: (el) => el.hidePopover(),
  },
  Submenu: {
    pose: 'slides 4px off its trigger',
    fixture: 'Menu',
    popup: '#os-menu-demo-assign-menu',
    open: openSubmenu,
    exit: '--os-dur-pop-exit',
    causes: {
      'the pointer moving onto another item': (page) => () => hover(page, RERUN),
      'a press outside': (page) => pressAt(page, OUTSIDE),
    },
    script: (el) => el.hidePopover(),
  },
  'Submenu on a phone': {
    pose: 'rises the sheet distance',
    fixture: 'Menu',
    width: PHONE,
    popup: '#os-menu-demo-assign-menu',
    open: openSubmenu,
    exit: '--os-dur-pop-exit',
    causes: { 'a press on the scrim': (page) => pressAt(page, [195, 10]) },
    script: (el) => el.hidePopover(),
  },
  SearchSelect: {
    pose: 'slides 4px off its trigger',
    fixture: 'SearchSelect',
    popup: '#repo-popup',
    trigger: '#repo-trigger',
    exit: '--os-dur-pop-exit',
    causes: {
      'a press outside': (page) => pressAt(page, OUTSIDE),
      'a row picked': (page) =>
        press(page, '#repo-popup [role="option"]:not([aria-selected="true"])'),
    },
    script: (el) => el.hidePopover(),
  },
  'SearchSelect on a phone': {
    pose: 'rises the sheet distance',
    fixture: 'SearchSelect',
    width: PHONE,
    popup: '#repo-popup',
    trigger: '#repo-trigger',
    exit: '--os-dur-pop-exit',
    scrim: true,
    causes: {
      'a press on its scrim': (page) => pressAt(page, [195, 10]),
      'a row picked': (page) =>
        press(page, '#repo-popup [role="option"]:not([aria-selected="true"])'),
    },
    script: (el) => el.hidePopover(),
  },
  Tooltip: {
    pose: 'shrinks to 0.97',
    fixture: 'Tooltip',
    popup: '#os-tooltip-rerun',
    open: openTip,
    exit: '--os-dur-tip-exit',
    causes: { 'the pointer leaving its control': (page) => () => page.mouse.move(600, 600) },
    script: (el) => el.hidePopover(),
  },
  'Context menu': {
    pose: 'slides 4px off its trigger',
    fixture: 'Menu',
    popup: '#os-menu-context',
    open: openContext,
    exit: '--os-dur-pop-exit',
    causes: {
      'a press outside': (page) => pressAt(page, OUTSIDE),
      'an item picked': (page) => press(page, '#os-menu-context > [role="menuitem"]'),
    },
    script: (el) => el.hidePopover(),
  },
};

/** Opens the context menu at the middle of its area, and lets its entrance finish. Not with a right press:
    on Linux, Firefox and WebKit light-dismiss it on the press's own pointerup. */
async function openContext(page) {
  const area = page.locator('[data-context-menu="os-menu-context"]');
  const box = await area.boundingBox();
  const at = { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
  await area.dispatchEvent('contextmenu', { bubbles: true, cancelable: true, ...at });
  await page.locator('#os-menu-context').waitFor();
  await page.waitForFunction(
    () => globalThis.document.querySelector('#os-menu-context').getAnimations().length === 0,
  );
}

test('plain HTML: Tooltip shown by focus leaves at once as Tab moves on', async () => {
  const part = PARTS.Tooltip;
  const page = await pageWith(browser, [part.fixture]);
  await page.keyboard.press('Tab');
  await page.locator(part.popup).waitFor();
  assert.deepEqual(await atOnceProblems(page, part, () => page.keyboard.press('Tab')), []);
  await page.context().close();
});

/** Shows the Rerun tooltip by hovering its control, and lets its entrance finish. */
async function openTip(page) {
  await hover(page, '[aria-describedby="os-tooltip-rerun"]');
  await page.locator('#os-tooltip-rerun').waitFor();
  await page.waitForFunction(
    () => globalThis.document.querySelector('#os-tooltip-rerun').getAnimations().length === 0,
  );
}

/** Causes with no press or key: the pointer leaving an element is their input. */
const HOVERS = new Set(['the pointer moving onto another item', 'the pointer leaving its control']);
const inputsOf = (cause) => (HOVERS.has(cause) ? ['pointerout'] : undefined);

const RERUN = '#os-menu-demo > [role="menuitem"]:not([aria-haspopup])';

const hover = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
};

/** Opens the demo menu, then its Assign to submenu, each with a press. */
async function openSubmenu(page) {
  await opened(page, { trigger: '#os-menu-demo-trigger', popup: '#os-menu-demo' });
  await opened(page, { trigger: '#os-menu-demo-assign', popup: '#os-menu-demo-assign-menu' });
}

let browser;
before(async () => {
  browser = await launchEngine();
});
after(() => browser?.close());

for (const [name, part] of Object.entries(PARTS)) {
  const pageFor = (options = {}) =>
    pageWith(browser, [part.fixture], { width: part.width, ...options });
  for (const [cause, act] of Object.entries(part.causes)) {
    test('plain HTML: ' + name + ' closed by ' + cause + ' fades where it sat', async () => {
      const page = await pageFor();
      await (part.open ?? opened)(page, part);
      const inputs = inputsOf(cause);
      assert.deepEqual(await exitProblems(page, part, act(page), { inputs }), []);
      await page.context().close();
    });
  }
  test('plain HTML: ' + name + ' ends its exit at the pose the CSS exit had', async () => {
    const page = await pageFor();
    await (part.open ?? opened)(page, part);
    assert.deepEqual(await poseProblems(page, part, Object.values(part.causes)[0](page)), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' closed with Escape leaves at once', async () => {
    const page = await pageFor();
    await (part.open ?? opened)(page, part);
    assert.deepEqual(await atOnceProblems(page, part, () => page.keyboard.press('Escape')), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' under reduced motion fades where it sat, not moving', async () => {
    const page = await pageFor({ reducedMotion: 'reduce' });
    await (part.open ?? opened)(page, part);
    const [[cause, act]] = Object.entries(part.causes);
    const options = { inputs: inputsOf(cause), reduced: true };
    assert.deepEqual(await exitProblems(page, part, act(page), options), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' closed by its own script leaves at once', async () => {
    const page = await pageFor();
    await (part.open ?? opened)(page, part);
    const close = () => page.locator(part.popup).evaluate(part.script);
    assert.deepEqual(await atOnceProblems(page, part, close), []);
    await page.context().close();
  });
}
