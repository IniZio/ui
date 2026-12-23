import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  atOnceProblems,
  COUNTS_FRAMES,
  ENGINE,
  firstFrameProblems,
  layoutFrames,
  launchEngine,
  movesProblems,
  slowLayout,
  stillProblems,
  timingProblems,
} from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { open } from './support/styled-page.mjs';

// Law 11: what follows a fold slides with it. After a pointer press on its own control a Tree branch
// and a Disclosure tween their height, 180ms opening and 120ms closing, and the next block touches the
// fold's bottom on every frame. A grouped Table opens the space of its rows at once and fades them in,
// settling 4px, and closes at once. The state is final on the first frame. From the keyboard, on first
// paint and under reduced motion the fold lands at once. At rest no style attribute stays and the fold
// clips nothing. Held in React and in plain HTML. ENGINE=firefox or webkit runs it in that engine. Times
// and curves are read from the fold's running animation, places from painted frames.

const OPEN = 180;
const CLOSE = 120;
/** The rate the pages run at: a fifth of full speed in Chromium, full speed where it cannot be slowed. */
let rate = 1;
const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

const LINES = ['One', 'Two', 'Three', 'Four'];
const source = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Disclosure, GroupHeader, Table, Tree } from ${entry};
const { kind, start } = globalThis.scenario;
const open = start === 'open';
const lines = ${JSON.stringify(LINES)};
function Grouped() {
  const [expanded, setExpanded] = useState(open);
  return h(Table, { id: 'fold-root', 'aria-label': 'Runs' },
    h('tbody', null,
      h(GroupHeader, { as: 'row', colSpan: 2, name: 'Failed', count: 2, expanded, onExpandedChange: setExpanded, controls: 'r1 r2' }),
      ['r1', 'r2'].map((id) => h('tr', { key: id, id, hidden: !expanded }, h('td', null, id), h('td', null, 'Ledger')))),
    h('tbody', null, h('tr', { id: 'next' }, h('td', null, 'r3'), h('td', null, 'Payments'))));
}
const pages = {
  tree: () => h(Tree, { id: 'fold-root', 'aria-label': 'Files', defaultExpanded: open ? ['a'] : [],
    nodes: [{ value: 'a', label: 'Branch', children: lines.map((l) => ({ value: 'a/' + l, label: l })) }, { value: 'b', label: 'Next' }] }),
  disclosure: () => h('div', { id: 'fold-root' },
    h(Disclosure, { label: 'Notes' , defaultOpen: open }, lines.map((l) => h('div', { key: l }, l))),
    h('div', { id: 'next' }, 'After')),
  table: () => h(Grouped),
};
createRoot(globalThis.document.getElementById('root')).render(pages[kind]());`;

const leaf = (value) =>
  `<li role="treeitem" class="os-tree-item" aria-level="2" aria-setsize="4" aria-selected="false" tabindex="-1" data-value="a/${value}"><div class="os-tree-row"><span class="os-tree-chevron" aria-hidden="true"></span><span class="os-tree-text">${value}</span></div></li>`;
const MARKUP = {
  tree: (open) =>
    `<ul id="fold-root" role="tree" aria-label="Files" class="os-tree"><li role="treeitem" class="os-tree-item" aria-level="1" aria-setsize="2" aria-posinset="1" aria-expanded="${open}" aria-selected="false" tabindex="0" data-value="a"><div class="os-tree-row"><span class="os-tree-chevron" aria-hidden="true"><svg class="os-icon" aria-hidden="true" data-glyph="chevron-down"></svg></span><span class="os-tree-text">Branch</span></div><ul role="group" class="os-tree-group"${open ? '' : ' hidden'}>${LINES.map(leaf).join('')}</ul></li><li role="treeitem" class="os-tree-item" aria-level="1" aria-setsize="2" aria-posinset="2" aria-selected="false" tabindex="-1" data-value="b"><div class="os-tree-row"><span class="os-tree-chevron" aria-hidden="true"></span><span class="os-tree-text">Next</span></div></li></ul>`,
  disclosure: (open) =>
    `<div id="fold-root"><details class="os-disclosure" data-size="md"${open ? ' open' : ''}><summary class="os-disclosure-head"><svg class="os-icon os-disclosure-marker" aria-hidden="true" data-glyph="chevron-right"></svg><span class="os-disclosure-label" title="Notes">Notes</span></summary>${LINES.map((l) => `<div>${l}</div>`).join('')}</details><div id="next">After</div></div>`,
  table: (open) =>
    `<table id="fold-root" class="os-table" aria-label="Runs"><tbody><tr class="os-group-header-row"><th class="os-group-header-cell" scope="rowgroup" colspan="2"><div class="os-group-header"><span class="os-group-header-label"><span class="os-group-header-name">Failed</span><span class="os-group-header-count">2</span></span><span class="os-group-header-end"><button type="button" class="os-group-header-toggle" aria-label="Collapse Failed" aria-expanded="${open}" aria-controls="r1 r2"><svg class="os-icon" aria-hidden="true" data-glyph="chevron-down"></svg></button></span></div></th></tr>${['r1', 'r2'].map((id) => `<tr id="${id}"${open ? '' : ' hidden'}><td>${id}</td><td>Ledger</td></tr>`).join('')}</tbody><tbody><tr id="next"><td>r3</td><td>Payments</td></tr></tbody></table>`,
};

/** The fold's height, the next block's top and the gap between them. A hidden fold ends at its head. */
const READ = {
  tree: (root) => {
    const item = root.querySelector('[data-value="a"]');
    const group = item.querySelector(':scope > [role="group"]');
    const shown = group.getClientRects().length > 0;
    const top = root.querySelector('[data-value="b"]').getBoundingClientRect().top;
    const box = (shown ? group : item.firstElementChild).getBoundingClientRect();
    return [shown ? box.height : 0, top, top - box.bottom];
  },
  disclosure: (root) => {
    const box = root.querySelector('details').getBoundingClientRect();
    const top = root.querySelector('#next').getBoundingClientRect().top;
    return [box.height, top, top - box.bottom];
  },
  table: (root) => {
    const row = root.querySelector('#r1');
    const shown = row.getClientRects().length > 0;
    return [
      root.querySelector('#next').getBoundingClientRect().top,
      shown ? Number(globalThis.getComputedStyle(row).opacity) : 0,
      shown ? row.getBoundingClientRect().top : 0,
    ];
  },
};
const STATE = {
  tree: (root) => root.querySelector('[data-value="a"]').getAttribute('aria-expanded'),
  disclosure: (root) => String(root.querySelector('details').open),
  table: (root) =>
    root.querySelector('.os-group-header-toggle').getAttribute('aria-expanded') +
    ' ' +
    root.querySelector('#r1').hidden,
};

const FOLDS = ['tree', 'disclosure'];
const FORMS = ['tree', 'disclosure', 'table'].flatMap((kind) => [
  { kind, react: true, name: `React ${kind}` },
  { kind, react: false, name: `plain HTML ${kind}` },
]);
const CONTROL = {
  tree: '[data-value="a"] > .os-tree-row',
  disclosure: 'summary',
  table: '.os-group-header-toggle',
};
const KEY_TARGET = {
  tree: '[data-value="a"]',
  disclosure: 'summary',
  table: '.os-group-header-toggle',
};
const REGION = { tree: '[data-value="a"] > [role="group"]', disclosure: 'details', table: '#r1' };

let browser;
let code;
before(async () => {
  browser = await launchEngine();
  code = await bundle(source);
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
  rate = await slowLayout(page);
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
    plan: { fold: REGION[form.kind] },
  });

const press = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
const key = async (page, form) => {
  await page.locator(KEY_TARGET[form.kind]).first().focus();
  await page.keyboard.press('Enter');
};

/** How many values the i-th measure took after the input, other than where it started and rests. */
function stepsOf(run, i) {
  const rest = run.frames.at(-1).value[i];
  const start = run.frames.filter((f) => f.t <= run.inputAt).at(-1).value[i];
  const later = run.frames.flatMap((f) => (f.t > run.inputAt ? [f.value[i]] : []));
  const away = later.filter((v) => Math.abs(v - rest) > 0.01 && Math.abs(v - start) > 0.01);
  return new Set(away.map((v) => v.toFixed(2))).size;
}

const gapProblems = (run) =>
  run.frames
    .flatMap((f) =>
      Math.abs(f.value[2]) > 0.5
        ? [`at ${Math.round(f.t)}ms the next block is ${f.value[2].toFixed(2)}px from the fold`]
        : [],
    )
    .slice(0, 3);

/** The fold tokens compute to the picked times, so a time read against them is the picked one. */
const tokenProblems = (run) =>
  [
    ['--os-dur-fold', OPEN],
    ['--os-dur-fold-exit', CLOSE],
  ].flatMap(([token, ms]) =>
    run.plan.tokens[token] === ms
      ? []
      : [`${token} computes to ${run.plan.tokens[token]}, not ${ms}ms`],
  );

/** At rest: no style attribute in the part, no animation left on its fold, and the fold clips nothing. */
const restProblems = (page, form) =>
  page.locator('#fold-root').evaluate((root, region) => {
    const fold = root.querySelector(region);
    const problems = [root, ...root.querySelectorAll('*')].flatMap((el) =>
      el.hasAttribute('style') ? [`${el.tagName} keeps style="${el.getAttribute('style')}"`] : [],
    );
    if (fold.getAnimations().length) problems.push('the fold still runs an animation');
    const overflow = globalThis.getComputedStyle(fold).overflow;
    if (overflow !== 'visible') problems.push(`the fold has overflow ${overflow}`);
    return problems;
  }, REGION[form.kind]);

for (const form of FORMS.filter((f) => FOLDS.includes(f.kind))) {
  for (const [start, verb, ms, token] of [
    ['closed', 'opens', OPEN, '--os-dur-fold'],
    ['open', 'closes', CLOSE, '--os-dur-fold-exit'],
  ]) {
    test(`${form.name}: a pointer press ${verb} it over ${ms}ms and what follows slides with it`, async () => {
      const page = await pageFor(form, start);
      const run = await frames(page, form, () => press(page, CONTROL[form.kind]));
      assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the press did not fold it');
      assert.deepEqual(movesProblems(run), []);
      if (COUNTS_FRAMES) {
        assert.ok(stepsOf(run, 0) >= 3, `the height took ${stepsOf(run, 0)} values between, not 3`);
        assert.ok(
          stepsOf(run, 1) >= 3,
          `the next top took ${stepsOf(run, 1)} values between, not 3`,
        );
      }
      assert.deepEqual(gapProblems(run), []);
      assert.deepEqual(tokenProblems(run), []);
      const { tokens } = run.plan;
      assert.deepEqual(
        timingProblems(run.plan, 'fold', 'height', {
          end: tokens[token],
          easing: tokens['--os-ease-out'],
        }),
        [],
      );
      assert.deepEqual(await restProblems(page, form), []);
      await page.context().close();
    });
  }

  test(`${form.name}: a second press mid-fold turns it back from where it is`, async () => {
    const page = await pageFor(form, 'closed');
    const run = await frames(page, form, async () => {
      await press(page, CONTROL[form.kind]);
      await page.waitForTimeout(70 / rate);
      await press(page, CONTROL[form.kind]);
    });
    const [first, rest] = [run.frames[0], run.frames.at(-1)];
    assert.equal(rest.state, first.state, 'two presses did not end where it started');
    assert.deepEqual(rest.value, first.value);
    assert.deepEqual(movesProblems(run), []);
    const heights = run.frames.flatMap((f) => (f.t > run.inputAt ? [f.value[0]] : []));
    const rise = heights.findIndex((h, i) => i > 0 && h > heights[i - 1] + 0.01);
    assert.equal(rise, -1, `after the second press the height grew again at frame ${rise}`);
    assert.deepEqual(gapProblems(run), []);
    assert.deepEqual(await restProblems(page, form), []);
    await page.context().close();
  });

  test(`${form.name}: from the keyboard it folds at once`, async () => {
    const page = await pageFor(form, 'closed');
    await press(page, CONTROL[form.kind]);
    await page.waitForTimeout(1500);
    const run = await frames(page, form, () => key(page, form));
    assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the key did not fold it');
    assert.deepEqual(atOnceProblems(run), []);
    assert.deepEqual(stillProblems(run.plan), []);
    await page.context().close();
  });

  test(`${form.name}: under reduced motion it is folded on the first frame`, async () => {
    const page = await pageFor(form, 'closed', { reducedMotion: 'reduce' });
    const run = await frames(page, form, () => press(page, CONTROL[form.kind]));
    assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the press did not fold it');
    assert.deepEqual(firstFrameProblems(run), []);
    assert.deepEqual(stillProblems(run.plan, { fades: true }), []);
    await page.context().close();
  });

  test(`${form.name}: an open fold does not move on first paint`, async () => {
    const page = await open(
      browser,
      form.react ? '<div id="root"></div>' : MARKUP[form.kind](true),
    );
    rate = await slowLayout(page);
    const run = await frames(page, form, () => load(page, form, 'open'));
    assert.ok(run.frames.length > 0, 'the fold never painted');
    assert.deepEqual(atOnceProblems(run), []);
    assert.deepEqual(stillProblems(run.plan), []);
    await page.context().close();
  });
}

for (const form of FORMS.filter((f) => f.kind === 'table')) {
  test(`${form.name}: a pointer press opens the space at once and fades the rows in, settling 4px`, async () => {
    const page = await pageFor(form, 'closed');
    const run = await frames(page, form, () => press(page, CONTROL.table));
    const rest = run.frames.at(-1);
    const later = run.frames.filter((f) => f.t > run.inputAt);
    assert.equal(later[0].state, rest.state, 'the state was not final on the first frame');
    assert.equal(
      later[0].value[0],
      rest.value[0],
      'the next row was not in place on the first frame',
    );
    if (COUNTS_FRAMES)
      assert.ok(stepsOf(run, 1) >= 3, `the opacity took ${stepsOf(run, 1)} values between, not 3`);
    const fall = later.findIndex((f, i) => i > 0 && f.value[1] < later[i - 1].value[1] - 0.001);
    assert.equal(fall, -1, `the opacity fell at frame ${fall}`);
    const offsets = later.map((f) => Math.abs(f.value[2] - rest.value[2]));
    assert.ok(Math.max(...offsets) <= 4.01, `a row sat ${Math.max(...offsets)}px from rest`);
    if (COUNTS_FRAMES) assert.ok(Math.max(...offsets) > 1, 'the rows did not settle');
    assert.deepEqual(tokenProblems(run), []);
    const { tokens } = run.plan;
    const timing = { end: tokens['--os-dur-fold'], easing: tokens['--os-ease-out'] };
    assert.deepEqual(
      [
        ...timingProblems(run.plan, 'fold', 'opacity', timing),
        ...timingProblems(run.plan, 'fold', 'translate', timing),
      ],
      [],
    );
    const settle = run.plan.at.fold.find((m) => m.spans.translate);
    const y = (v) => Number.parseFloat(String(v).split(' ')[1] ?? '0');
    assert.deepEqual(
      [Math.abs(y(settle.first.translate)), y(settle.last.translate)],
      [4, 0],
      `the rows settle from ${settle.first.translate} to ${settle.last.translate}, not 4px`,
    );
    assert.deepEqual(await restProblems(page, form), []);
    await page.context().close();
  });

  test(`${form.name}: a pointer press closes the rows at once`, async () => {
    const page = await pageFor(form, 'open');
    const run = await frames(page, form, () => press(page, CONTROL.table));
    assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the press did not close it');
    assert.deepEqual(atOnceProblems(run), []);
    assert.deepEqual(stillProblems(run.plan), []);
    await page.context().close();
  });

  test(`${form.name}: from the keyboard the rows show at once`, async () => {
    const page = await pageFor(form, 'open');
    await press(page, CONTROL.table);
    await page.waitForTimeout(1500);
    const run = await frames(page, form, () => key(page, form));
    assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the key did not open it');
    assert.deepEqual(atOnceProblems(run), []);
    assert.deepEqual(stillProblems(run.plan), []);
    await page.context().close();
  });

  test(`${form.name}: under reduced motion the rows are in place on the first frame`, async () => {
    const page = await pageFor(form, 'closed', { reducedMotion: 'reduce' });
    const run = await frames(page, form, () => press(page, CONTROL.table));
    assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the press did not open it');
    const moved = {
      ...run,
      frames: run.frames.map((f) => ({ ...f, value: [f.value[0], f.value[2]] })),
    };
    assert.deepEqual(firstFrameProblems(moved), []);
    assert.deepEqual(stillProblems(run.plan, { fades: true }), []);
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

for (const form of FORMS.filter((f) => f.kind === 'tree')) {
  test(`${form.name}: while a branch closes, its rows are out of the keys and the accessibility tree`, async () => {
    const page = await pageFor(form, 'open');
    if (ENGINE === 'chrome')
      assert.match(await listed(page), /One/, 'an open branch lists its rows');
    await press(page, CONTROL.tree);
    const group = page.locator(REGION.tree);
    assert.equal(await group.evaluate((el) => el.hidden), true);
    assert.equal(
      await group.evaluate((el) => el.getAnimations().length > 0 && el.getClientRects().length > 0),
      true,
      'the branch is not painted mid-fold',
    );
    if (ENGINE === 'chrome') assert.doesNotMatch(await listed(page), /One|Two|Three|Four/);
    const focused = () =>
      page.evaluate(() => globalThis.document.activeElement.dataset.value ?? null);
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'b');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'b');
    await page.keyboard.press('Tab');
    assert.equal(await focused(), null);
    await page.keyboard.press('Shift+Tab');
    assert.equal((await focused())?.startsWith('a/'), false);
    await page.context().close();
  });
}
