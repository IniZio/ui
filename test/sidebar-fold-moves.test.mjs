import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { env } from 'node:process';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import {
  atOnceProblems,
  firstFrameProblems,
  layoutFrames,
  launchEngine,
  movesProblems,
  slowLayout,
} from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { open } from './support/styled-page.mjs';

// Law 11 for the Sidebar's own folds: a collapsible group under its heading and a branch row with a
// nested list. After a pointer press on the heading or the chevron the list's height tweens, 180ms
// opening and 120ms closing on --os-ease-out, and the next row keeps its distance from the fold on
// every frame. aria-expanded and hidden are final on the first frame. From the keyboard, on first paint,
// on a change a script makes and under reduced motion the fold lands at once. While a list closes its
// rows are out of the key order and the accessibility tree. Held in React and in plain HTML.
// LAYOUT_ENGINE=firefox or webkit runs it in that engine.

const ENGINE = env.LAYOUT_ENGINE ?? 'chrome';
const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

const LINES = ['One', 'Two', 'Three', 'Four'];
const source = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Sidebar } from ${entry};
const { kind, start } = globalThis.scenario;
const lines = ${JSON.stringify(LINES)}.map((label) => ({ label, href: '#' + label, icon: 'folder' }));
const next = { label: 'Next', href: '#next', icon: 'folder' };
function App() {
  const [expanded, setExpanded] = useState(start === 'open');
  globalThis.setExpanded = setExpanded;
  const groups = kind === 'group'
    ? [{ label: 'Pinned', collapsible: true, expanded, onExpandedChange: setExpanded, links: lines },
       { label: 'More', links: [next] }]
    : [{ label: 'Projects', links: [
        { label: 'Branch', href: '#branch', icon: 'folder', expanded, onExpandedChange: setExpanded, links: lines },
        next] }];
  return h(Sidebar, { id: 'fold-root', groups, rail: false });
}
createRoot(globalThis.document.getElementById('root')).render(h(App));`;

const link = (label, href = '#' + label) =>
  `<li><a class="os-sidebar-link" href="${href}"><svg class="os-icon" aria-hidden="true" data-glyph="folder"></svg><span class="os-sidebar-text">${label}</span></a></li>`;
const chevron = '<svg class="os-icon" aria-hidden="true" data-glyph="chevron-down"></svg>';
const list = (cls, open, label) =>
  `<ul class="${cls}" id="fold-list"${label ? ` aria-label="${label}"` : ''}${open ? '' : ' hidden'}>${LINES.map((l) => link(l)).join('')}</ul>`;
const nav = (inner) =>
  `<nav class="os-sidebar" id="fold-root" aria-label="Sections" data-full=""><div class="os-sidebar-groups">${inner}</div></nav>`;
const MARKUP = {
  group: (open) =>
    nav(
      `<div class="os-sidebar-group" data-collapsible=""><button type="button" class="os-sidebar-toggle" aria-expanded="${open}" aria-controls="fold-list">${chevron}<span class="os-sidebar-text">Pinned</span></button>${list('os-sidebar-list', open, 'Pinned')}</div><div class="os-sidebar-group"><p class="os-sidebar-label" aria-hidden="true">More</p><ul class="os-sidebar-list" aria-label="More">${link('Next', '#next')}</ul></div>`,
    ),
  branch: (open) =>
    nav(
      `<div class="os-sidebar-group"><p class="os-sidebar-label" aria-hidden="true">Projects</p><ul class="os-sidebar-list" aria-label="Projects"><li class="os-sidebar-branch"><a class="os-sidebar-link" href="#branch"><svg class="os-icon" aria-hidden="true" data-glyph="folder"></svg><span class="os-sidebar-text">Branch</span></a><button type="button" class="os-sidebar-disclosure" aria-label="Links under Branch" aria-expanded="${open}" aria-controls="fold-list">${chevron}</button>${list('os-sidebar-nest', open)}</li>${link('Next', '#next')}</ul></div>`,
    ),
};

const REGION = {
  group: '[data-collapsible] > .os-sidebar-list',
  branch: '.os-sidebar-branch > .os-sidebar-nest',
};
const CONTROL = {
  group: '.os-sidebar-toggle',
  branch: '.os-sidebar-branch > .os-sidebar-disclosure',
};

/** The fold's height, the next row's top and the gap between them. A hidden fold ends at its head. */
const READ = {
  group: (root) => {
    const fold = root.querySelector('[data-collapsible] > .os-sidebar-list');
    const shown = fold.getClientRects().length > 0;
    const top = root.querySelector('a[href="#next"]').getBoundingClientRect().top;
    const box = (shown ? fold : root.querySelector('.os-sidebar-toggle')).getBoundingClientRect();
    return [shown ? box.height : 0, top, top - box.bottom];
  },
  branch: (root) => {
    const fold = root.querySelector('.os-sidebar-branch > .os-sidebar-nest');
    const shown = fold.getClientRects().length > 0;
    const top = root.querySelector('a[href="#next"]').getBoundingClientRect().top;
    const head = root.querySelector('.os-sidebar-branch > .os-sidebar-link');
    const box = (shown ? fold : head).getBoundingClientRect();
    return [shown ? box.height : 0, top, top - box.bottom];
  },
};
const STATE = {
  group: (root) =>
    root.querySelector('.os-sidebar-toggle').getAttribute('aria-expanded') +
    ' ' +
    root.querySelector('[data-collapsible] > .os-sidebar-list').hidden,
  branch: (root) =>
    root.querySelector('.os-sidebar-disclosure').getAttribute('aria-expanded') +
    ' ' +
    root.querySelector('.os-sidebar-nest').hidden,
};

const FORMS = ['group', 'branch'].flatMap((kind) => [
  { kind, react: true, name: `React ${kind}` },
  { kind, react: false, name: `plain HTML ${kind}` },
]);

const shellFixture = await readFile(
  new URL('../src/components/AppShell/AppShell.html', import.meta.url),
  'utf8',
);
const railSource = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar } from ${entry};
const lines = ${JSON.stringify(LINES)}.map((label) => ({ label, href: '#' + label, icon: 'folder' }));
const groups = [{ links: [
  { label: 'Runs', href: '#runs', icon: 'play', current: true },
  { label: 'Branch', href: '#branch', icon: 'folder', defaultExpanded: true, links: lines },
  { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
] }];
createRoot(globalThis.document.getElementById('root')).render(
  h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar: h(Sidebar, { groups }) },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }), h('p', null, 'The page.')),
);`;
const BRANCH = `<li class="os-sidebar-branch"><a class="os-sidebar-link" href="#branch"><svg class="os-icon" aria-hidden="true" data-glyph="folder"></svg><span class="os-sidebar-text">Branch</span></a><button type="button" class="os-sidebar-disclosure" aria-label="Links under Branch" aria-expanded="true" aria-controls="rail-nest">${chevron}</button><ul class="os-sidebar-nest" id="rail-nest">${LINES.map((l) => link(l)).join('')}</ul></li>`;
const railMarkup = shellFixture.replace(
  '<li><a href="#dashboard"',
  () => BRANCH + '<li><a href="#dashboard"',
);

/** Whether the nested list shows, its opacity, and the opacity of a top-level label. */
const readRail = (shell) => {
  const nest = shell.querySelector('.os-sidebar-branch > .os-sidebar-nest');
  const label = shell.querySelector('a[href="#dashboard"] .os-sidebar-text');
  const shown = nest.getClientRects().length > 0;
  return [
    shown ? 1 : 0,
    shown ? Number(globalThis.getComputedStyle(nest).opacity) : 0,
    Number(globalThis.getComputedStyle(label).opacity),
  ];
};
const railState = (shell) =>
  String(shell.querySelector('.os-sidebar').hasAttribute('data-rail')) +
  ' ' +
  shell.querySelector('[aria-label="Toggle sidebar"]').getAttribute('aria-pressed');

/** The product's own fold for plain HTML at 1024px and wider, as rail-moves.test.mjs has it. */
const product = `
const shell = document.querySelector('.os-app-shell');
const nav = shell.querySelector('.os-sidebar');
const toggle = shell.querySelector('[aria-controls="os-app-shell-side"]');
toggle.addEventListener('click', () => {
  nav.toggleAttribute('data-rail');
  toggle.setAttribute('aria-pressed', String(!nav.hasAttribute('data-rail')));
});
`;

let browser;
let code;
let railCode;
before(async () => {
  browser = await launchEngine(ENGINE);
  code = await bundle(source);
  railCode = await bundle(railSource);
});
after(() => browser?.close());

const load = (page, form, start) =>
  form.react
    ? page
        .addScriptTag({
          content: `globalThis.scenario = ${JSON.stringify({ kind: form.kind, start })};`,
        })
        .then(() => page.addScriptTag({ content: code }))
    : page.addScriptTag({ content: script });

async function pageFor(form, start, options = {}) {
  const page = await open(
    browser,
    form.react ? '<div id="root"></div>' : MARKUP[form.kind](start === 'open'),
    options,
  );
  await slowLayout(page);
  await load(page, form, start);
  await page.locator('#fold-root').waitFor();
  await page.waitForTimeout(400);
  return page;
}

const frames = (page, form, act) =>
  layoutFrames(page, {
    selector: '#fold-root',
    read: READ[form.kind],
    state: STATE[form.kind],
    act,
  });

const press = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

/** How many values the i-th measure took after the input, other than where it started and rests. */
function stepsOf(run, i) {
  const rest = run.frames.at(-1).value[i];
  const start = run.frames.filter((f) => f.t <= run.inputAt).at(-1).value[i];
  const later = run.frames.flatMap((f) => (f.t > run.inputAt ? [f.value[i]] : []));
  const away = later.filter((v) => Math.abs(v - rest) > 0.01 && Math.abs(v - start) > 0.01);
  return new Set(away.map((v) => v.toFixed(2))).size;
}

/** The next row keeps the distance it has at rest from the fold's bottom on every frame. */
const gapProblems = (run) => {
  const rest = run.frames.at(-1).value[2];
  return run.frames
    .flatMap((f) =>
      Math.abs(f.value[2] - rest) > 0.5
        ? [
            `at ${Math.round(f.t)}ms the next row is ${f.value[2].toFixed(2)}px from the fold, not ${rest.toFixed(2)}`,
          ]
        : [],
    )
    .slice(0, 3);
};

/**
 * On the first frame after a press: each running animation on the fold, as its duration, its easing,
 * what the page's tokens compute to, and the properties its keyframes animate.
 */
const runningOnFold = (page, form) =>
  page.locator(REGION[form.kind]).evaluate(
    (fold) =>
      new Promise((done) =>
        globalThis.requestAnimationFrame(() => {
          const css = globalThis.getComputedStyle(fold);
          const ms = (v) => parseFloat(v) * (v.trim().endsWith('ms') ? 1 : 1000);
          const skip = new Set(['offset', 'computedOffset', 'easing', 'composite']);
          done({
            tokens: {
              open: ms(css.getPropertyValue('--os-dur-fold')),
              close: ms(css.getPropertyValue('--os-dur-fold-exit')),
              ease: css.getPropertyValue('--os-ease-out').trim(),
            },
            runs: fold.getAnimations().map((run) => {
              const frames = run.effect.getKeyframes();
              return {
                duration: run.effect.getComputedTiming().duration,
                easing: frames[0].easing,
                props: [...new Set(frames.flatMap((f) => Object.keys(f)))]
                  .filter((p) => !skip.has(p))
                  .sort(),
              };
            }),
          });
        }),
      ),
  );

/** At rest: no style attribute in the part, no animation on its fold, and the fold clips nothing. */
const restProblems = (page, form) =>
  page.locator('#fold-root').evaluate((root, region) => {
    const fold = root.querySelector(region);
    const problems = [root, ...root.querySelectorAll('*')].flatMap((el) =>
      el.hasAttribute('style') ? [`${el.tagName} keeps style="${el.getAttribute('style')}"`] : [],
    );
    if (fold.getAnimations().length) problems.push('the fold still runs an animation');
    if (!fold.hidden && globalThis.getComputedStyle(fold).overflow !== 'visible')
      problems.push(`the fold has overflow ${globalThis.getComputedStyle(fold).overflow}`);
    return problems;
  }, REGION[form.kind]);

const space = (s) => s.replace(/\s+/g, '');

for (const form of FORMS) {
  for (const [start, verb, token] of [
    ['closed', 'opens', 'open'],
    ['open', 'closes', 'close'],
  ]) {
    test(`${form.name}: a pointer press ${verb} it on the fold tokens and what follows slides with it`, async () => {
      const page = await pageFor(form, start);
      let timing;
      const run = await frames(page, form, async () => {
        await press(page, CONTROL[form.kind]);
        timing = await runningOnFold(page, form);
      });
      assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the press did not fold it');
      assert.equal(
        timing.runs.length,
        1,
        `${timing.runs.length} animations ran on the fold, not 1`,
      );
      const [motion] = timing.runs;
      assert.equal(motion.duration, timing.tokens[token], 'the duration is not the fold token');
      assert.equal(
        space(motion.easing),
        space(timing.tokens.ease),
        'the easing is not --os-ease-out',
      );
      assert.deepEqual(motion.props, ['--os-fold', 'boxSizing', 'height', 'minHeight', 'overflow']);
      assert.deepEqual(movesProblems(run), []);
      assert.ok(stepsOf(run, 0) >= 3, `the height took ${stepsOf(run, 0)} values between, not 3`);
      assert.ok(stepsOf(run, 1) >= 3, `the next top took ${stepsOf(run, 1)} values between, not 3`);
      assert.deepEqual(gapProblems(run), []);
      assert.deepEqual(await restProblems(page, form), []);
      await page.context().close();
    });
  }

  test(`${form.name}: from the keyboard it folds at once`, async () => {
    const page = await pageFor(form, 'closed');
    const run = await frames(page, form, async () => {
      await page.locator(CONTROL[form.kind]).focus();
      await page.keyboard.press('Enter');
    });
    assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the key did not fold it');
    assert.deepEqual(atOnceProblems(run), []);
    await page.context().close();
  });

  test(`${form.name}: under reduced motion it is folded on the first frame`, async () => {
    const page = await pageFor(form, 'open', { reducedMotion: 'reduce' });
    const run = await frames(page, form, () => press(page, CONTROL[form.kind]));
    assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the press did not fold it');
    assert.deepEqual(firstFrameProblems(run), []);
    await page.context().close();
  });

  test(`${form.name}: an open fold does not move on first paint`, async () => {
    const page = await open(
      browser,
      form.react ? '<div id="root"></div>' : MARKUP[form.kind](true),
    );
    await slowLayout(page);
    const run = await frames(page, form, () => load(page, form, 'open'));
    assert.ok(run.frames.length > 0, 'the fold never painted');
    assert.deepEqual(atOnceProblems(run), []);
    await page.context().close();
  });

  test(`${form.name}: a change a script makes lands at once`, async () => {
    const page = await pageFor(form, 'open');
    const run = await frames(page, form, () =>
      page.evaluate(
        ([react, region, control]) => {
          globalThis.__layoutFrames.inputAt = globalThis.performance.now();
          if (react) return globalThis.setExpanded(false);
          globalThis.document.querySelector(control).setAttribute('aria-expanded', 'false');
          globalThis.document.querySelector(region).hidden = true;
        },
        [form.react, REGION[form.kind], CONTROL[form.kind]],
      ),
    );
    assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the script did not fold it');
    assert.deepEqual(atOnceProblems(run), []);
    await page.context().close();
  });
}

/** The names Chromium's own accessibility tree lists. */
async function listed(page) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  return nodes
    .filter((node) => !node.ignored)
    .map((node) => node.name?.value)
    .join('\n');
}

const focusedHref = (page) =>
  page.evaluate(() => globalThis.document.activeElement.getAttribute('href'));

for (const form of FORMS) {
  test(`${form.name}: while it closes, its rows are out of the keys and the accessibility tree`, async () => {
    const page = await pageFor(form, 'open');
    if (ENGINE === 'chrome')
      assert.match(await listed(page), /Three/, 'an open fold lists its rows');
    await press(page, CONTROL[form.kind]);
    const fold = page.locator(REGION[form.kind]);
    assert.equal(await fold.evaluate((el) => el.hidden), true);
    assert.equal(
      await fold.evaluate((el) => el.getAnimations().length > 0 && el.getClientRects().length > 0),
      true,
      'the fold is not painted mid-fold',
    );
    if (ENGINE === 'chrome') assert.doesNotMatch(await listed(page), /One|Two|Three|Four/);
    await page.locator(CONTROL[form.kind]).focus();
    await page.keyboard.press('Tab');
    assert.equal(await focusedHref(page), '#next', 'Tab did not skip the closing rows');
    if (form.kind === 'branch') {
      await page.locator('a[href="#branch"]').focus();
      await page.keyboard.press('ArrowDown');
      assert.equal(await focusedHref(page), '#next', 'Down did not skip the closing rows');
    }
    await page.context().close();
  });
}

for (const react of [true, false]) {
  const name = react ? 'React' : 'plain HTML';
  const railPage = async (folded) => {
    const page = await open(browser, react ? '<div id="root"></div>' : railMarkup, { width: 1440 });
    await slowLayout(page);
    await page.addScriptTag({ content: react ? railCode : script });
    if (!react) await page.addScriptTag({ content: product });
    await page.locator('.os-sidebar-nest').waitFor({ state: 'attached' });
    await page.waitForTimeout(400);
    if (folded) {
      await page.getByRole('button', { name: 'Toggle sidebar' }).focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(400);
    }
    return page;
  };
  const toggleRail = (page) => press(page, '[aria-label="Toggle sidebar"]');
  const railFrames = (page) =>
    layoutFrames(page, {
      selector: '.os-app-shell',
      read: readRail,
      state: railState,
      act: () => toggleRail(page),
    });

  test(`${name}: folding to the rail cuts an open branch's nested list on the first frame`, async () => {
    const page = await railPage(false);
    const run = await railFrames(page);
    const later = run.frames.filter((f) => f.t > run.inputAt);
    assert.notEqual(
      run.frames.at(-1).state,
      run.frames[0].state,
      'the press did not fold the sidebar',
    );
    assert.equal(
      run.frames.filter((f) => f.t <= run.inputAt).at(-1).value[0],
      1,
      'the list was not open',
    );
    assert.deepEqual(
      later.filter((f) => f.value[0] !== 0).map((f) => Math.round(f.t - run.inputAt)),
      [],
      'the nested list showed after the press',
    );
    await page.context().close();
  });

  test(`${name}: unfolding from the rail fades an open branch's nested list in with the labels`, async () => {
    const page = await railPage(true);
    let timing;
    const run = await layoutFrames(page, {
      selector: '.os-app-shell',
      read: readRail,
      state: railState,
      act: async () => {
        await toggleRail(page);
        timing = await page.locator('.os-sidebar-nest').evaluate(
          (nest) =>
            new Promise((done) =>
              globalThis.requestAnimationFrame(() => {
                const css = globalThis.getComputedStyle(nest);
                const ms = (v) => parseFloat(v) * (v.trim().endsWith('ms') ? 1 : 1000);
                done({
                  label: ms(css.getPropertyValue('--os-dur-rail-label')),
                  rail: ms(css.getPropertyValue('--os-dur-rail')),
                  runs: nest.getAnimations().map((a) => ({
                    property: a.transitionProperty,
                    duration: a.effect.getComputedTiming().duration,
                    delay: a.effect.getComputedTiming().delay,
                  })),
                });
              }),
            ),
        );
      },
    });
    const later = run.frames.filter((f) => f.t > run.inputAt);
    assert.equal(
      later[0].state,
      run.frames.at(-1).state,
      'the state was not final on the first frame',
    );
    assert.equal(later[0].value[0], 1, 'the nested list did not take its room on the first frame');
    const round = (n) => Math.round(n * 100) / 100;
    assert.deepEqual(
      timing.runs.map((r) => ({ ...r, delay: round(r.delay) })),
      [{ property: 'opacity', duration: timing.label, delay: round(timing.rail - timing.label) }],
    );
    const apart = later.filter((f) => Math.abs(f.value[1] - f.value[2]) > 0.02);
    assert.deepEqual(
      apart.map((f) => f.value.map((v) => v.toFixed(2)).join(' ')).slice(0, 3),
      [],
      'the nested list and the labels did not fade together',
    );
    assert.ok(
      stepsOf(run, 1) >= 3,
      `the list's opacity took ${stepsOf(run, 1)} values between, not 3`,
    );
    await page.context().close();
  });
}
