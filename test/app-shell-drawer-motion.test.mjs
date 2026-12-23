import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import {
  COUNTS_FRAMES,
  holdNextMotion,
  launchEngine,
  layoutFrames,
  releaseMotion,
  stillProblems,
  timingProblems,
  untilRest,
} from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// The Modal row of the Motion table in docs/design-language.md, for the drawer below 1024px wide. A pointer
// open slides the drawer in from the start edge on a tablet and on a phone. From the keyboard it shows at
// once. Under reduced motion it does not move and its scrim still fades (law 7). ENGINE=firefox or webkit
// runs it in that engine.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/AppShell/AppShell.html', import.meta.url),
  'utf8',
);
const react = await bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar } from ${JSON.stringify(entry)};
const sidebar = h(Sidebar, { groups: [
  { links: [
    { label: 'Runs', href: '#runs', icon: 'play', current: true },
    { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
  ] },
] });
createRoot(document.getElementById('root')).render(
  h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`);

const pages = {
  'plain HTML': async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0">' + fixture + '</body></html>', css),
    );
    await page.addScriptTag({ content: script });
  },
  React: async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
    );
    await page.addScriptTag({ content: react });
    await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
  },
};

let browser;
before(async () => {
  browser = await launchEngine();
});
after(() => browser?.close());

/** On each painted frame: whether the drawer shows, its offset, and the scrim's opacity. */
const read = (shell) => {
  const side = shell.querySelector('[class~="os-app-shell-side"]');
  const cs = globalThis.getComputedStyle(side);
  const m = cs.transform === 'none' ? [1, 0, 0, 1, 0, 0] : cs.transform.match(/-?[\d.e]+/g);
  return [
    cs.position === 'fixed' && cs.visibility === 'visible' ? 1 : 0,
    Number(m[4]),
    Number(globalThis.getComputedStyle(shell, '::after').opacity),
  ];
};

/** The frames the drawer showed on after the toggle, and the plan on the first frame after it. */
async function open(load, { width, reduced = false, keyboard = false }) {
  const context = await browser.newContext({
    viewport: { width, height: 700 },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  try {
    await load(page);
    const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
    const run = await layoutFrames(page, {
      selector: '.os-app-shell, [class~="os-app-shell"]',
      read,
      step: true,
      plan: { shell: '[class~="os-app-shell"]', side: '[class~="os-app-shell-side"]' },
      act: async () => {
        if (!keyboard) return toggle.click();
        await toggle.focus();
        await page.keyboard.press('Enter');
      },
    });
    const frames = run.frames
      .filter((f) => f.value[0])
      .map((f) => ({ offset: f.value[1], scrim: f.value[2] }));
    return { frames, plan: run.plan };
  } finally {
    await context.close();
  }
}

/** The drawer's or the scrim's motion over --os-dur-modal on --os-ease-out. */
function modalProblems(plan, target, property, pseudo = null) {
  const { tokens } = plan;
  return [
    ...(tokens['--os-dur-modal'] === 260
      ? []
      : [`--os-dur-modal computes to ${tokens['--os-dur-modal']}, not 260ms`]),
    ...timingProblems(plan, target, property, {
      end: tokens['--os-dur-modal'],
      easing: tokens['--os-ease-out'],
      pseudo,
    }),
  ];
}

const offsets = (frames) => frames.map((f) => Math.round(f.offset));

for (const [kind, load] of Object.entries(pages)) {
  describe(kind, () => {
    for (const width of [800, 400]) {
      test(`at ${width}px a pointer open slides the drawer in from the start edge`, async () => {
        const { frames, plan } = await open(load, { width });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.equal(frames.at(-1).offset, 0, 'the drawer did not come to rest');
        if (COUNTS_FRAMES)
          assert.ok(
            frames.some((f) => f.offset < -1),
            `the drawer showed at once: offsets ${offsets(frames)}`,
          );
        assert.deepEqual(modalProblems(plan, 'side', 'transform'), []);
        const [slide] = plan.at.side.filter((m) => m.spans.transform);
        assert.equal(
          slide.first.transform,
          'translateX(-100%)',
          'the drawer does not start off its edge',
        );
      });

      test(`at ${width}px a keyboard open shows the drawer at once`, async () => {
        const { frames, plan } = await open(load, { width, keyboard: true });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.deepEqual(offsets(frames).filter(Boolean), [], 'the drawer moved');
        assert.deepEqual(stillProblems(plan), []);
      });

      test(`law 7 reduced: at ${width}px the drawer does not move and the scrim fades`, async () => {
        const { frames, plan } = await open(load, { width, reduced: true });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.deepEqual(offsets(frames).filter(Boolean), [], 'the drawer moved');
        assert.deepEqual(stillProblems(plan, { fades: true }), []);
        assert.deepEqual(modalProblems(plan, 'shell', 'opacity', '::after'), []);
        if (COUNTS_FRAMES)
          assert.ok(
            frames.some((f) => f.scrim > 0 && f.scrim < 1),
            `the scrim never showed an opacity between 0 and 1: ${frames.map((f) => f.scrim.toFixed(2))}`,
          );
      });
    }
  });
}

const SHELL = '[class~="os-app-shell"]';
const SIDE = '[class~="os-app-shell-side"]';

/** On each frame: the drawer's left and right edges and width, its first label's width, and the scrim's opacity. */
const readClose = (shell) => {
  const side = shell.querySelector('[class~="os-app-shell-side"]');
  const box = side.getBoundingClientRect();
  const label = side.querySelector('[class~="os-sidebar-text"]');
  return [
    box.left,
    box.right,
    box.width,
    label ? label.getBoundingClientRect().width : -1,
    Number(globalThis.getComputedStyle(shell, '::after').opacity),
  ];
};

/** Whether the drawer is open, what the toggle states, and whether it has focus. */
const closeState = (shell) => {
  const toggle = shell.querySelector('[aria-controls]');
  return [
    shell.hasAttribute('data-drawer') ? 'open' : 'closed',
    toggle?.getAttribute('aria-expanded'),
    globalThis.document.activeElement === toggle ? 'focus' : 'nofocus',
  ].join(' ');
};

/** A page with the drawer opened from the keyboard and at rest, and the exit token as it computes. */
async function opened(load, { width, reduced = false, rtl = false }) {
  const context = await browser.newContext({
    viewport: { width, height: 700 },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await load(page);
  if (rtl)
    await page.evaluate(() => globalThis.document.documentElement.setAttribute('dir', 'rtl'));
  const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await untilRest(page, SHELL);
  const exit = await page.evaluate((sel) => {
    const v = globalThis.getComputedStyle(globalThis.document.querySelector(sel));
    const time = v.getPropertyValue('--os-dur-modal-exit').trim();
    return parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  }, SHELL);
  return { context, page, toggle, exit };
}

/** The frames of a close: stepped by the page's clock, with the plan of the first frame after the input. */
const closing = (page, act) =>
  layoutFrames(page, {
    selector: SHELL,
    read: readClose,
    state: closeState,
    step: true,
    plan: { shell: SHELL, side: SIDE },
    act,
  });

/** What a close leaves behind once at rest: inline styles, a drawer animation, a held property. */
const leftBehind = (page) =>
  page.evaluate(
    ([shellSel, sideSel]) => {
      const shell = globalThis.document.querySelector(shellSel);
      const side = shell.querySelector(sideSel);
      return [
        ...[shell, ...shell.querySelectorAll('*')].flatMap((el) =>
          el.hasAttribute('style') ? ['style on ' + el.className] : [],
        ),
        ...shell
          .getAnimations({ subtree: true })
          .flatMap((a) =>
            a.timeline === globalThis.document.timeline
              ? ['animation ' + (a.id || a.animationName || a.transitionProperty)]
              : [],
          ),
        ...(globalThis.getComputedStyle(side).getPropertyValue('--os-drawer-held')
          ? ['--os-drawer-held still set']
          : []),
      ];
    },
    [SHELL, SIDE],
  );

const scrim = (width) => ({ x: width - 10, y: 400 });

for (const [kind, load] of Object.entries(pages)) {
  describe(`${kind} close`, () => {
    for (const rtl of [false, true]) {
      test(`at 800px${rtl ? ' right to left' : ''} a pointer close slides the drawer out in its open form`, async () => {
        const { context, page, exit } = await opened(load, { width: 800, rtl });
        try {
          const run = await closing(page, () => page.mouse.click(rtl ? 10 : 790, 400));
          const { plan } = run;
          assert.deepEqual(
            timingProblems(plan, 'side', 'transform', {
              end: exit,
              easing: plan.tokens['--os-ease-out'],
            }),
            [],
          );
          const [slide] = plan.at.side.filter((m) => m.spans.transform);
          assert.equal(slide.first.transform, 'none', 'the drawer does not start where it was');
          assert.equal(slide.last.transform, rtl ? 'translateX(100%)' : 'translateX(-100%)');
          assert.deepEqual(
            timingProblems(plan, 'shell', 'opacity', {
              end: exit,
              easing: plan.tokens['--os-ease-out'],
              pseudo: '::after',
            }),
            [],
          );
          const rest = run.frames.at(-1);
          const moving = run.frames.filter(
            (f) => f.t > run.inputAt && f.t - run.inputAt < exit && f !== rest,
          );
          assert.ok(moving.length > 10, `only ${moving.length} stepped samples`);
          const edge = (f) => (rtl ? 800 - f.value[1] : f.value[0]);
          assert.equal(
            Math.round(edge(moving[0])),
            0,
            'the first sample is not where the drawer was',
          );
          assert.ok(
            moving.some((f) => edge(f) <= -279),
            `it never left: ${moving.map((f) => Math.round(edge(f)))}`,
          );
          const lost = moving.filter((f) => Math.round(f.value[2]) !== 280 || f.value[3] < 10);
          assert.deepEqual(
            lost.map((f) => f.value.map(Math.round)),
            [],
            'the open form was lost mid-exit',
          );
          assert.ok(
            moving.some((f) => f.value[4] > 0 && f.value[4] < 1),
            'the scrim did not fade',
          );
          assert.equal(rest.state, 'closed false focus');
          assert.ok(
            run.painted.every((s) => s === rest.state),
            `a painted frame showed ${run.painted}`,
          );
          assert.ok(
            moving.every((f) => f.state === rest.state),
            'a sample showed the open state',
          );
          assert.equal(Math.round(rest.value[2]), 56, 'the rail did not come back');
          assert.deepEqual(await leftBehind(page), []);
        } finally {
          await context.close();
        }
      });
    }

    test('law 7: at 800px Escape closes the drawer and nothing moves', async () => {
      const { context, page } = await opened(load, { width: 800 });
      try {
        await page.evaluate((sel) => globalThis.document.querySelector(sel + ' a')?.focus(), SIDE);
        const run = await closing(page, () => page.keyboard.press('Escape'));
        assert.deepEqual(stillProblems(run.plan), []);
        const later = run.frames.filter((f) => f.t > run.inputAt);
        assert.equal(later[0].state, 'closed false focus');
        assert.equal(
          Math.round(later[0].value[2]),
          56,
          'the rail was not there on the first frame',
        );
      } finally {
        await context.close();
      }
    });

    test('law 7 reduced: at 800px a pointer close moves nothing and the scrim fades', async () => {
      const { context, page, exit } = await opened(load, { width: 800, reduced: true });
      try {
        const run = await closing(page, () => page.mouse.click(790, 400));
        assert.deepEqual(stillProblems(run.plan, { fades: true }), []);
        assert.deepEqual(
          timingProblems(run.plan, 'shell', 'opacity', {
            end: exit,
            easing: run.plan.tokens['--os-ease-out'],
            pseudo: '::after',
          }),
          [],
        );
        const later = run.frames.filter((f) => f.t > run.inputAt);
        assert.equal(
          Math.round(later[0].value[2]),
          56,
          'the rail was not there on the first frame',
        );
      } finally {
        await context.close();
      }
    });

    for (const width of [800, 400]) {
      test(`at ${width}px a press on the toggle during the exit opens the drawer`, async () => {
        const { context, page, toggle } = await opened(load, { width });
        try {
          await holdNextMotion(page);
          await page.mouse.click(scrim(width).x, scrim(width).y);
          const box = await toggle.boundingBox();
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await releaseMotion(page);
          await untilRest(page, SHELL);
          const state = await page.evaluate(
            (sel) =>
              globalThis.document.querySelector(sel).hasAttribute('data-drawer')
                ? 'open'
                : 'closed',
            SHELL,
          );
          assert.equal(state, 'open', 'the second press was lost');
        } finally {
          await context.close();
        }
      });
    }

    test('at 400px a pointer close slides the drawer out over the exit token', async () => {
      const { context, page, exit } = await opened(load, { width: 400 });
      try {
        const run = await closing(page, () => page.mouse.click(390, 400));
        assert.deepEqual(
          timingProblems(run.plan, 'side', 'transform', {
            end: exit,
            easing: run.plan.tokens['--os-ease-out'],
          }),
          [],
        );
        assert.equal(run.frames.at(-1).state, 'closed false focus');
        assert.deepEqual(await leftBehind(page), []);
      } finally {
        await context.close();
      }
    });

    test('the window widening past 1024px during the exit ends it', async () => {
      const { context, page } = await opened(load, { width: 800 });
      try {
        await holdNextMotion(page);
        await page.mouse.click(790, 400);
        await page.setViewportSize({ width: 1100, height: 700 });
        await page.evaluate(() => new Promise((done) => globalThis.requestAnimationFrame(done)));
        const left = await page.evaluate(
          (sel) =>
            globalThis.document
              .querySelector(sel)
              .getAnimations({ subtree: true })
              .filter((a) => a.id === 'os-drawer-exit').length,
          SHELL,
        );
        await releaseMotion(page);
        assert.equal(left, 0, 'the exit ran on past the width change');
        await untilRest(page, SHELL);
        assert.deepEqual(await leftBehind(page), []);
      } finally {
        await context.close();
      }
    });
  });
}
