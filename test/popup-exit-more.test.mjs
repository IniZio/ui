import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launchEngine } from './support/layout-frames.mjs';
import {
  atOnceProblems,
  exitProblems,
  opened,
  pageWith,
  press,
  pressAt,
} from './support/popup-exit.mjs';

// The other plain HTML popups leave as Menu, Popover and Dialog do in popup-exit.test.mjs: closed by a
// pointer press they fade where they sat, with their scrim; a key, reduced motion or a script closes them
// at once. Read by time from paused animations. ENGINE=firefox or webkit runs it in that engine.

const PHONE = 390;

const PARTS = {
  Sheet: {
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
    fixture: 'Popover',
    width: PHONE,
    popup: '#os-popover-demo',
    trigger: '#os-popover-demo-trigger',
    exit: '--os-dur-pop-exit',
    scrim: true,
    causes: { 'a press on its scrim': (page) => pressAt(page, [195, 10]) },
    script: (el) => el.hidePopover(),
  },
};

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
      await opened(page, part);
      assert.deepEqual(await exitProblems(page, part, act(page)), []);
      await page.context().close();
    });
  }
  test('plain HTML: ' + name + ' closed with Escape leaves at once', async () => {
    const page = await pageFor();
    await opened(page, part);
    assert.deepEqual(await atOnceProblems(page, part, () => page.keyboard.press('Escape')), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' under reduced motion leaves at once', async () => {
    const page = await pageFor({ reducedMotion: 'reduce' });
    await opened(page, part);
    const [cause] = Object.values(part.causes);
    assert.deepEqual(await atOnceProblems(page, part, cause(page)), []);
    await page.context().close();
  });
  test('plain HTML: ' + name + ' closed by its own script leaves at once', async () => {
    const page = await pageFor();
    await opened(page, part);
    const close = () => page.locator(part.popup).evaluate(part.script);
    assert.deepEqual(await atOnceProblems(page, part, close), []);
    await page.context().close();
  });
}
