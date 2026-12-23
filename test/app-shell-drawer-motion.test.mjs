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

/** Every attribute on the shell and in its sidebar but its tooltips, as text, to compare one moment at rest with another. */
const attributes = (page) =>
  page.evaluate((sel) => {
    const shell = globalThis.document.querySelector(sel);
    const side = shell.querySelector('[class~="os-app-shell-side"]');
    const own = [shell, ...side.querySelectorAll('*:not([role="tooltip"])')];
    return own.flatMap((el, i) =>
      [...el.attributes].map((a) => `${i} ${el.localName} ${a.name}=${a.value}`),
    );
  }, SHELL);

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
  const before = await attributes(page);
  await toggle.focus();
  await page.keyboard.press('Enter');
  await untilRest(page, SHELL);
  const exit = await page.evaluate((sel) => {
    const v = globalThis.getComputedStyle(globalThis.document.querySelector(sel));
    const time = v.getPropertyValue('--os-dur-modal-exit').trim();
    return parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  }, SHELL);
  return { context, page, toggle, exit, before };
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

// The rail's fade. A pointer close slides the drawer out, and then everything the rail draws in its column
// fades in from 0 over --os-dur-rail-label on --os-ease, starting when the slide ends. Nothing else fades it.

const RAIL = '--os-rail-in';

/**
 * Over the elements the shell's side column draws (a glyph, text, a fill or a shadow, with a box over 2px):
 * the highest and lowest opacity they show with their ancestors', how many there are, and how many of
 * each kind the rail has.
 */
const readRail = (shell) => {
  const win = globalThis;
  const side = shell.querySelector('[class~="os-app-shell-side"]');
  const shown = (el) => {
    let opacity = 1;
    for (let n = el; n && n !== shell; n = n.parentElement)
      opacity *= Number(win.getComputedStyle(n).opacity);
    return opacity;
  };
  const drawn = [...side.querySelectorAll('*')].filter((el) => {
    const cs = win.getComputedStyle(el);
    const box = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || box.width <= 2 || box.height <= 2)
      return false;
    return (
      el instanceof win.SVGSVGElement ||
      [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ||
      cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
      cs.boxShadow !== 'none'
    );
  });
  const kind = (sel) => drawn.filter((el) => el.matches(sel)).length;
  const opacities = drawn.map(shown);
  return [
    Math.max(...opacities),
    Math.min(...opacities),
    drawn.length,
    kind('svg'),
    kind('[class~="os-avatar"]'),
    kind('[class~="os-workspace-switcher-mark"]'),
    kind('[class~="os-sidebar-count"]'),
    kind('[class~="os-sidebar-rail-search"]'),
    kind('[aria-current]'),
  ];
};
const KINDS = ['glyphs', 'avatar', 'workspace mark', 'counts', 'rail search', 'current link'];

/** The frames of an act, stepped, with the rail's opacities and the drawer's state on each. */
const railFrames = (page, act) =>
  layoutFrames(page, {
    selector: SHELL,
    read: readRail,
    state: closeState,
    step: true,
    plan: { shell: SHELL, side: SIDE },
    act,
  });

/** The rail fades the plan holds on the shell: motions of --os-rail-in. */
const fadesIn = (plan) => (plan?.at.shell ?? []).filter((m) => m.props.includes(RAIL));

/** What a rest after a close leaves: the drawer's leftovers, any change to the shell's attributes, a rail not at full strength. */
async function railLeft(page, before) {
  const left = await leftBehind(page);
  const now = await attributes(page);
  const rail = await page.evaluate(readRail, await page.$(SHELL));
  return [
    ...left,
    ...(before ? before.filter((a) => !now.includes(a)).map((a) => 'lost ' + a) : []),
    ...(before ? now.filter((a) => !before.includes(a)).map((a) => 'gained ' + a) : []),
    ...(rail[0] === 1 && rail[1] === 1 ? [] : ['the rail is at ' + rail.slice(0, 2)]),
  ];
}

/** A sidebar with a head, a foot and counts, as a product's rail has them. */
const reactRich = (railCount) =>
  bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, SidebarPerson, TopBar, WorkspaceSwitcher } from ${JSON.stringify(entry)};
const sidebar = h(Sidebar, {
  railCount: ${JSON.stringify(railCount)},
  head: h(WorkspaceSwitcher, { name: 'Northwind' }),
  railSearch: { label: 'Search tasks', onClick: () => {} },
  foot: h(SidebarPerson, { name: 'Sam Kade' }),
  groups: [
    { links: [
      { label: 'Inbox', href: '#inbox', icon: 'inbox', count: 3, unread: true },
      { label: 'Runs', href: '#runs', icon: 'play', current: true, count: 12, unread: true },
      { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
    ] },
  ],
});
createRoot(document.getElementById('root')).render(
  h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`);

const richPages = {};
for (const railCount of ['dot', 'number']) {
  const source = await reactRich(railCount);
  richPages[`React, rail count ${railCount}`] = async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
    );
    await page.addScriptTag({ content: source });
    await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
  };
  richPages[`plain HTML, rail count ${railCount}`] = async (page) => {
    await pages['plain HTML'](page);
    await page.evaluate((count) => {
      const nav = globalThis.document.querySelector('[class~="os-sidebar"]');
      if (count === 'number') nav.setAttribute('data-rail-count', 'number');
      nav.insertAdjacentHTML(
        'afterbegin',
        '<div class="os-sidebar-head"><button type="button" class="os-workspace-switcher"><span class="os-workspace-switcher-mark" aria-hidden="true">N</span><span class="os-workspace-switcher-name">Northwind</span></button><button class="os-sidebar-rail-search" aria-label="Search tasks" type="button"><svg class="os-icon" aria-hidden="true"></svg></button></div>',
      );
      nav.insertAdjacentHTML(
        'beforeend',
        '<div class="os-sidebar-foot"><div class="os-sidebar-person"><span class="os-avatar" data-size="sm" aria-hidden="true"><span class="os-avatar-letters">SK</span></span><span class="os-sidebar-person-name">Sam Kade</span></div></div>',
      );
      for (const link of nav.querySelectorAll('.os-sidebar-link'))
        link.insertAdjacentHTML(
          'beforeend',
          '<span class="os-sidebar-count" data-unread="">3</span>',
        );
    }, railCount);
  };
}

/** Frames of a close, stepped, from a page opened and at rest. */
const closeWith = async (load, { width = 800, rtl = false, reduced = false }, act) => {
  const opened_ = await opened(load, { width, rtl, reduced });
  return { ...opened_, run: await railFrames(opened_.page, () => act(opened_.page, opened_)) };
};

const FADE_AT = 240;

/**
 * Holds the next click's animations where they would be at ms: those that end by then are finished, the
 * rest paused there, so a check runs mid-motion as long as it takes. releaseMotion plays them on.
 */
const holdAt = (page, ms) =>
  page.evaluate((at) => {
    globalThis.addEventListener(
      'click',
      () => {
        const held = [];
        for (const a of globalThis.document.getAnimations()) {
          if (a.timeline !== globalThis.document.timeline) continue;
          if (a.effect.getComputedTiming().endTime <= at) a.finish();
          else {
            a.pause();
            a.currentTime = at;
            held.push(a);
          }
        }
        globalThis.__heldMotion = held;
      },
      { once: true },
    );
  }, ms);

const exitRuns = (page) =>
  page.evaluate(
    (sel) =>
      globalThis.document
        .querySelector(sel)
        .getAnimations({ subtree: true })
        .filter((a) => a.id === 'os-drawer-exit')
        .map((a) => (a.effect.getKeyframes().some((f) => '--os-rail-in' in f) ? 'fade' : 'slide'))
        .sort(),
    SHELL,
  );

for (const [kind, load] of Object.entries(pages)) {
  describe(`${kind} rail fade`, () => {
    for (const rtl of [false, true]) {
      test(`at 800px${rtl ? ' right to left' : ''} a pointer close fades the rail in once the slide ends`, async () => {
        const { context, page, exit, before, run } = await closeWith(load, { rtl }, (p) =>
          p.mouse.click(rtl ? 10 : 790, 400),
        );
        try {
          const { plan } = run;
          const label = plan.tokens['--os-dur-rail-label'];
          assert.equal(label, 120, '--os-dur-rail-label is not 120ms');
          assert.deepEqual(
            timingProblems(plan, 'shell', RAIL, {
              start: exit,
              end: exit + label,
              easing: plan.tokens['--os-ease'],
            }),
            [],
          );
          const [fade] = fadesIn(plan);
          assert.equal(fade.first[RAIL], '0');
          assert.equal(fade.last[RAIL], '1');
          const rest = run.frames.at(-1);
          const since = (f) => f.t - run.inputAt;
          const later = run.frames.filter((f) => f.t > run.inputAt && f !== rest);
          const sliding = later.filter((f) => since(f) < exit);
          const fading = later.filter((f) => since(f) >= exit && since(f) < exit + label);
          assert.ok(sliding.length > 10, `only ${sliding.length} samples in the slide`);
          assert.deepEqual(
            sliding.filter((f) => f.value[0] !== 1 || f.value[1] !== 1).map((f) => f.value[0]),
            [],
            'the rail was faded while the drawer slid',
          );
          const faded = fading.filter((f) => since(f) >= exit + 1);
          assert.ok(faded.length > 10, `only ${faded.length} samples in the fade`);
          assert.ok(
            faded.every((f) => f.value[0] < 1),
            'the rail was at full strength mid-fade',
          );
          assert.ok(
            faded[0].value[0] < 0.02,
            `the rail starts at ${faded[0].value[0]}, not near 0`,
          );
          const rising = faded.map((f) => f.value[0]);
          assert.deepEqual(
            rising,
            [...rising].sort((a, b) => a - b),
            'the rail does not rise steadily',
          );
          assert.ok(
            rising.some((n) => n > 0 && n < 1),
            'the rail never showed an opacity between 0 and 1',
          );
          assert.equal(rest.value[0], 1);
          assert.equal(rest.value[1], 1);
          assert.equal(rest.state, 'closed false focus');
          assert.ok(
            run.painted.every((s) => s === rest.state),
            `a painted frame showed ${run.painted}`,
          );
          assert.ok(
            later.every((f) => f.state === rest.state),
            'a sample showed the open state',
          );
          assert.deepEqual(await railLeft(page, before), []);
        } finally {
          await context.close();
        }
      });
    }

    for (const key of ['Escape', 'Enter']) {
      test(`at 800px ${key === 'Escape' ? 'Escape' : 'Enter on a link'} closes the drawer with no fade`, async () => {
        const { context, run } = await closeWith(load, {}, async (page) => {
          await page.evaluate(
            (sel) => globalThis.document.querySelector(sel + ' a')?.focus(),
            SIDE,
          );
          await page.keyboard.press(key);
        });
        try {
          assert.deepEqual(fadesIn(run.plan), []);
          const later = run.frames.filter((f) => f.t > run.inputAt);
          assert.ok(later.length > 0 && later.every((f) => f.value[2] > 0));
          assert.deepEqual(
            later.filter((f) => f.value[0] !== 1 || f.value[1] !== 1).map((f) => f.value[0]),
            [],
            'the rail was faded',
          );
        } finally {
          await context.close();
        }
      });
    }

    test('under reduced motion a pointer close shows the rail at once', async () => {
      const { context, run } = await closeWith(load, { reduced: true }, (p) =>
        p.mouse.click(790, 400),
      );
      try {
        assert.deepEqual(fadesIn(run.plan), []);
        const later = run.frames.filter((f) => f.t > run.inputAt);
        assert.ok(later.length > 0 && later.every((f) => f.value[2] > 0));
        assert.deepEqual(
          later.filter((f) => f.value[0] !== 1 || f.value[1] !== 1).map((f) => f.value[0]),
          [],
          'the rail was faded',
        );
      } finally {
        await context.close();
      }
    });

    test('at 400px a pointer close does not fade a rail in', async () => {
      const { context, run } = await closeWith(load, { width: 400 }, (p) =>
        p.mouse.click(390, 400),
      );
      try {
        assert.deepEqual(fadesIn(run.plan), []);
      } finally {
        await context.close();
      }
    });

    test('a page loaded at 800px shows the rail at once', async () => {
      const context = await browser.newContext({ viewport: { width: 800, height: 700 } });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      try {
        await page.setContent(
          withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
        );
        const run = await railFrames(page, async () => {
          await page.evaluate(
            (html) => {
              if (html) globalThis.document.body.innerHTML = html;
            },
            kind === 'plain HTML' ? fixture : '',
          );
          await page.addScriptTag({ content: kind === 'plain HTML' ? script : react });
          await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
        });
        assert.deepEqual(fadesIn(run.plan), []);
        assert.ok(run.frames.length > 0 && run.frames.every((f) => f.value[2] > 0));
        assert.deepEqual(
          run.frames.filter((f) => f.value[0] !== 1 || f.value[1] !== 1).map((f) => f.value[0]),
          [],
          'the rail was faded',
        );
      } finally {
        await context.close();
      }
    });

    test('the window narrowing into the rail shows it at once', async () => {
      const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      try {
        await load(page);
        const run = await railFrames(page, () => page.setViewportSize({ width: 800, height: 700 }));
        assert.deepEqual(fadesIn(run.plan), []);
        assert.ok(run.frames.at(-1).value[2] > 0, 'the rail drew nothing');
        assert.deepEqual(
          run.frames.filter((f) => f.value[0] !== 1 || f.value[1] !== 1).map((f) => f.value[0]),
          [],
          'the rail was faded',
        );
      } finally {
        await context.close();
      }
    });

    for (const [phase, at] of [
      ['slide', 90],
      ['fade', FADE_AT],
    ]) {
      test(`a press on the toggle during the ${phase} opens the drawer and leaves no fade`, async () => {
        const { context, page, toggle } = await opened(load, { width: 800 });
        try {
          await holdAt(page, at);
          await page.mouse.click(790, 400);
          assert.deepEqual(
            await exitRuns(page),
            phase === 'fade' ? ['fade'] : ['fade', 'slide', 'slide'],
            'the exit is not where the press finds it',
          );
          const box = await toggle.boundingBox();
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          assert.deepEqual(await exitRuns(page), [], 'the exit ran on after the second press');
          await releaseMotion(page);
          await untilRest(page, SHELL);
          const state = await page.evaluate(closeState, await page.$(SHELL));
          assert.equal(state.split(' ')[0], 'open', 'the second press was lost');
          const rail = await page.evaluate(readRail, await page.$(SHELL));
          assert.deepEqual(rail.slice(0, 2), [1, 1], 'the open drawer is faded');
          assert.deepEqual(await leftBehind(page), []);
        } finally {
          await context.close();
        }
      });
    }

    for (const width of [1100, 400]) {
      test(`the window going to ${width}px during the fade ends it`, async () => {
        const { context, page } = await opened(load, { width: 800 });
        try {
          await holdAt(page, FADE_AT);
          await page.mouse.click(790, 400);
          assert.deepEqual(await exitRuns(page), ['fade'], 'the fade was not running');
          await page.setViewportSize({ width, height: 700 });
          await page.evaluate(() => new Promise((done) => globalThis.requestAnimationFrame(done)));
          const left = await exitRuns(page);
          await releaseMotion(page);
          assert.deepEqual(left, [], 'the fade ran on past the width change');
          await untilRest(page, SHELL);
          assert.deepEqual(await leftBehind(page), []);
        } finally {
          await context.close();
        }
      });
    }

    test('the rail takes presses while it fades', async () => {
      const { context, page } = await opened(load, { width: 800 });
      try {
        await holdAt(page, FADE_AT);
        await page.mouse.click(790, 400);
        assert.deepEqual(await exitRuns(page), ['fade'], 'the fade was not running');
        const hit = await page.evaluate((sel) => {
          const link = globalThis.document.querySelector(sel + ' a');
          const box = link.getBoundingClientRect();
          const at = globalThis.document.elementFromPoint(
            box.x + box.width / 2,
            box.y + box.height / 2,
          );
          return at?.closest('a') === link;
        }, SIDE);
        await releaseMotion(page);
        assert.ok(hit, 'a press on the rail does not reach its link');
      } finally {
        await context.close();
      }
    });
  });
}

for (const [kind, load] of Object.entries(richPages)) {
  describe(`${kind} rail fade`, () => {
    test('at 800px everything the rail draws is at 0 when the slide ends and 1 when the fade ends', async () => {
      const { context, page, exit } = await opened(load, { width: 800 });
      try {
        const label = await page.evaluate(
          (sel) =>
            parseFloat(
              globalThis
                .getComputedStyle(globalThis.document.querySelector(sel))
                .getPropertyValue('--os-dur-rail-label'),
            ),
          SHELL,
        );
        await holdAt(page, 0);
        await page.mouse.click(790, 400);
        const at = async (ms) => {
          await page.evaluate((t) => {
            for (const a of globalThis.__heldMotion) a.currentTime = t;
          }, ms);
          return page.evaluate(readRail, await page.$(SHELL));
        };
        const seen = await at(exit);
        assert.equal(seen[0], 0, 'the rail draws at ' + seen[0] + ' when the slide ends');
        assert.deepEqual(
          KINDS.filter((_, i) => seen[i + 3] === 0),
          [],
          'the rail does not draw these',
        );
        const before = await at(exit - 1);
        assert.deepEqual(before.slice(0, 2), [1, 1], 'the rail is faded in the slide');
        const during = await at(exit + label / 2);
        assert.ok(during[0] > 0 && during[0] < 1, 'the rail is not between 0 and 1 mid-fade');
        const end = await at(exit + label);
        assert.deepEqual(end.slice(0, 2), [1, 1], 'the rail is not at 1 when the fade ends');
        await releaseMotion(page);
      } finally {
        await context.close();
      }
    });
  });
}
