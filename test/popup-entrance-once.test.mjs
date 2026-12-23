import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launchEngine } from './support/layout-frames.mjs';
import { OUTSIDE, pageWith, press, pressAt } from './support/popup-exit.mjs';

// A plain HTML popup placed by CSS anchor positioning fades in once each time a press opens it: never a
// second time as the first entrance ends, as WebKit replayed a @starting-style transition on a popover
// with position-try-fallbacks, and never not at all, as it skipped one on every later open. Counted from
// the popup's own transition and animation events and its animations, never from wall time.

const PARTS = {
  Menu: { popup: '#os-menu-demo', open: (page) => press(page, '#os-menu-demo-trigger')() },
  Popover: { popup: '#os-popover-demo', open: (page) => press(page, '#os-popover-demo-trigger')() },
  SearchSelect: { popup: '#repo-popup', open: (page) => press(page, '#repo-trigger')() },
  Tooltip: {
    popup: '#os-tooltip-rerun',
    open: (page) => page.hover('[aria-describedby~="os-tooltip-rerun"]'),
    showsAtOnceWhenWarm: true,
  },
};

let browser;
before(async () => {
  browser = await launchEngine();
});
after(() => browser?.close());

/** Counts the entrances of the next open: CSS ones by their start events, a script one by its animation. */
const watchNextOpen = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    let started = 0;
    const own = (event) => event.target === el;
    el.addEventListener(
      'transitionrun',
      (e) => own(e) && e.propertyName === 'opacity' && started++,
    );
    el.addEventListener('animationstart', (e) => own(e) && started++);
    const frame = () => new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
    globalThis.__entrance = new Promise((resolve) => {
      const onToggle = async (event) => {
        if (event.newState !== 'open') return;
        el.removeEventListener('beforetoggle', onToggle);
        await Promise.resolve();
        await frame();
        const running = el.getAnimations();
        const scripted = running.filter((a) => a.constructor.name === 'Animation').length;
        await Promise.all(running.map((a) => a.finished.catch(() => {})));
        await frame();
        await frame();
        resolve({
          entrances: started + scripted,
          runningAfter: el.getAnimations().length,
          opacity: globalThis.getComputedStyle(el).opacity,
        });
      };
      el.addEventListener('beforetoggle', onToggle);
    });
  });

async function entranceOf(page, part) {
  await watchNextOpen(page, part.popup);
  await part.open(page);
  return page.evaluate(() => globalThis.__entrance);
}

const ONCE = { entrances: 1, runningAfter: 0, opacity: '1' };

for (const [name, part] of Object.entries(PARTS)) {
  const title = part.showsAtOnceWhenWarm
    ? ' on the first open'
    : ' on the first open and once on the next';
  test('plain HTML: ' + name + ' fades in once' + title, async () => {
    const page = await pageWith(browser, [name]);
    assert.deepEqual(await entranceOf(page, part), ONCE, 'first open');
    if (part.showsAtOnceWhenWarm) return page.close();
    await page.mouse.move(...OUTSIDE);
    await pressAt(page, OUTSIDE)();
    await page.waitForFunction((sel) => {
      const el = globalThis.document.querySelector(sel);
      return !el.matches(':popover-open') && el.getAnimations().length === 0;
    }, part.popup);
    assert.deepEqual(await entranceOf(page, part), ONCE, 'next open');
    await page.close();
  });
}
