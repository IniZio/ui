import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import {
  atOnceProblems,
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

// The Tabs fill slides to the tab a pointer press selects, over --os-dur-tabs (150ms): its left and width
// pass through steps between the old tab and the new one. Selected from the keyboard, under reduced motion
// and on first paint it lands at once. The selected tab's text colour is final on the first frame after the
// press. Held in React and in plain HTML, for the underline and segmented variants. ENGINE=firefox or
// webkit runs it in that engine. Times and curves are read from the fill's running animation. Places are
// read by time from the input, stepping the paused animations, and from painted frames for what only real
// time shows: a key, reduced motion, first paint and the labels the thumb passes.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const markup = await readFile(new URL('../src/components/Tabs/Tabs.html', import.meta.url), 'utf8');

const source = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Tabs, TabsList, TabsPanel, TabsTab } from ${entry};
const tabs = (prefix) => [
  h(TabsList, { key: 'list', label: prefix }, ['Overview', 'Logs', 'Settings and secrets'].map((label, i) =>
    h(TabsTab, { key: i, value: String(i), id: prefix + '-' + i }, label))),
  ...[0, 1, 2].map((i) => h(TabsPanel, { key: 'p' + i, value: String(i) }, 'Panel ' + i)),
];
function Controlled() {
  const [value, setValue] = useState('0');
  return h(Tabs, { id: 'segmented', variant: 'segmented', value, onValueChange: setValue }, tabs('seg'));
}
createRoot(globalThis.document.getElementById('root')).render(h('div', { style: { padding: '40px' } },
  h(Tabs, { id: 'underline', defaultValue: '0' }, tabs('under')),
  h(Controlled)));`;

let browser;
let code;
before(async () => {
  browser = await launchEngine();
  code = await bundle(source);
});
after(() => browser?.close());

/** Where the selected fill paints: the selected tab's ::after, from its computed insets and the tab's rect. */
const fillRect = (root) => {
  const tab = root.querySelector('[role="tablist"] > [aria-selected="true"]');
  const r = tab.getBoundingClientRect();
  const fill = globalThis.getComputedStyle(tab, '::after');
  const scale = new globalThis.DOMMatrixReadOnly(globalThis.getComputedStyle(tab).transform).a;
  return [r.left + Number.parseFloat(fill.left) * scale, Number.parseFloat(fill.width) * scale];
};
const selected = (root) => {
  const tab = root.querySelector('[aria-selected="true"]');
  return `${tab.id} ${globalThis.getComputedStyle(tab).color}`;
};

const FORMS = [
  {
    name: 'React underline, uncontrolled',
    react: true,
    root: '#underline',
    first: '#under-0',
    next: '#under-2',
  },
  {
    name: 'React segmented, controlled',
    react: true,
    root: '#segmented',
    first: '#seg-0',
    next: '#seg-2',
  },
  {
    name: 'plain HTML underline',
    root: '.os-tabs:has(#os-tabs-demo-selected)',
    first: '#os-tabs-demo-selected',
    next: '#os-tabs-demo-pressed',
  },
  {
    name: 'plain HTML segmented',
    root: '.os-tabs:has(#os-tabs-period-day)',
    first: '#os-tabs-period-day',
    next: '#os-tabs-period-quarter',
  },
];
const UNDERLINE = FORMS.filter((f) => f.name.includes('underline'));

const load = (page, form) =>
  form.react ? page.addScriptTag({ content: code }) : page.addScriptTag({ content: script });

async function pageFor(form, options = {}) {
  const page = await open(browser, form.react ? '<div id="root"></div>' : markup, options);
  await slowLayout(page);
  await load(page, form);
  await page.locator(form.first).waitFor();
  await page.waitForTimeout(400);
  return page;
}

/** Frames as painted; with step, read by time from the input instead, the same in every engine. */
const frames = (page, form, act, step = false) =>
  layoutFrames(page, {
    selector: form.root,
    read: fillRect,
    state: selected,
    act,
    plan: { tab: `${form.root} [role="tablist"] > [aria-selected="true"]` },
    step,
  });

/** The fill, the selected tab's ::after, slides its left and right edges over --os-dur-tabs on --os-ease. */
function slideProblems(run) {
  const { tokens } = run.plan;
  const timing = { end: tokens['--os-dur-tabs'], easing: tokens['--os-ease'], pseudo: '::after' };
  return [
    ...(tokens['--os-dur-tabs'] === 150
      ? []
      : [`--os-dur-tabs computes to ${tokens['--os-dur-tabs']}, not 150ms`]),
    ...timingProblems(run.plan, 'tab', 'left', timing),
    ...timingProblems(run.plan, 'tab', 'right', timing),
  ];
}

const press = async (page, selector) => {
  const box = await page.locator(selector).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

/** A press held for 100ms, as a finger or a mouse gives, so the tab's press scale is still running when it is selected. */
const hold = async (page, selector) => {
  const box = await page.locator(selector).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(100);
  await page.mouse.up();
};

const rectOf = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [r.left, r.width];
  });

for (const form of UNDERLINE) {
  test(`${form.name}: a pointer press slides the fill to the new tab over 150ms`, async () => {
    const page = await pageFor(form);
    const run = await frames(page, form, () => press(page, form.next), true);
    assert.deepEqual(movesProblems(run), []);
    assert.deepEqual(slideProblems(run), []);
    const rest = run.frames.at(-1).value;
    const tab = await rectOf(page, form.next);
    assert.ok(
      rest.every((n, i) => Math.abs(n - tab[i]) <= 0.5),
      `the fill rests at ${rest} and the tab is at ${tab}`,
    );
    await page.context().close();
  });

  test(`${form.name}: a tab selected from the keyboard takes the fill at once`, async () => {
    const page = await pageFor(form);
    await press(page, form.next);
    await page.waitForTimeout(1500);
    const run = await frames(page, form, async () => {
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Enter');
    });
    assert.notEqual(
      run.frames.at(-1).state.split(' ')[0],
      form.next.slice(1),
      'the key selected no tab',
    );
    assert.deepEqual(atOnceProblems(run), []);
    assert.deepEqual(stillProblems(run.plan), []);
    await page.context().close();
  });

  test(`${form.name}: under reduced motion the fill is at the new tab on the first frame`, async () => {
    const page = await pageFor(form, { reducedMotion: 'reduce' });
    const run = await frames(page, form, () => press(page, form.next));
    assert.deepEqual(firstFrameProblems(run), []);
    assert.deepEqual(stillProblems(run.plan, { fades: true }), []);
    await page.context().close();
  });

  test(`${form.name}: the fill does not move on first paint`, async () => {
    const page = await open(browser, form.react ? '<div id="root"></div>' : markup);
    await slowLayout(page);
    const run = await frames(page, form, () => load(page, form));
    assert.ok(run.frames.length > 0, 'the tabs never painted');
    assert.deepEqual(atOnceProblems(run), []);
    assert.deepEqual(stillProblems(run.plan), []);
    await page.context().close();
  });
}

for (const form of UNDERLINE) {
  test(`${form.name}: no element in the tablist has a style attribute at rest`, async () => {
    const page = await pageFor(form);
    const styled = () =>
      page
        .locator(form.root)
        .evaluate((root) =>
          [...root.querySelectorAll('[role="tablist"], [role="tablist"] *')].flatMap((el) =>
            el.hasAttribute('style')
              ? [`${el.tagName.toLowerCase()} ${el.getAttribute('style')}`]
              : [],
          ),
        );
    assert.deepEqual(await styled(), []);
    await press(page, form.next);
    await page.waitForTimeout(1500);
    assert.deepEqual(await styled(), []);
    await page.context().close();
  });
}

for (const form of FORMS.filter((f) => f.name.includes('underline'))) {
  test(`${form.name}: the fill's box shrinks with the tab while it is pressed`, async () => {
    const page = await pageFor(form);
    const [, rested] = await page.locator(form.root).evaluate(fillRect);
    const box = await page.locator(form.first).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(1500);
    const [, pressed] = await page.locator(form.root).evaluate(fillRect);
    await page.mouse.up();
    assert.ok(
      pressed < rested * 0.99 && pressed > rested * 0.9,
      `the fill is ${pressed}px wide while pressed and ${rested}px at rest`,
    );
    await page.context().close();
  });
}

/** Makes the fill hittable, so a label centre the fill paints over hits the fill's tab instead. */
const HITTABLE_FILL = '[role="tablist"] > *::after { pointer-events: auto !important; }';

for (const form of FORMS.filter((f) => f.name.includes('segmented'))) {
  test(`${form.name}: no label is under the thumb while it slides`, async () => {
    const page = await pageFor(form);
    await page.addStyleTag({ content: HITTABLE_FILL });
    const run = await layoutFrames(page, {
      selector: form.root,
      read: (root) => {
        const tab = root.querySelector('[role="tablist"] > [aria-selected="true"]');
        const fill = globalThis.getComputedStyle(tab, '::after');
        const left = tab.getBoundingClientRect().left + Number.parseFloat(fill.left);
        const onTop = [...root.querySelectorAll('[role="tablist"] > [role="tab"]')].map((t) => {
          const r = t.getBoundingClientRect();
          const hit = globalThis.document.elementFromPoint(
            r.left + r.width / 2,
            r.top + r.height / 2,
          );
          return hit && t.contains(hit) ? 1 : 0;
        });
        return [left, ...onTop];
      },
      act: () => hold(page, form.next),
    });
    assert.deepEqual(movesProblems(run), []);
    const covered = run.frames.filter((f) => f.value.slice(1).includes(0));
    assert.deepEqual(
      covered.map((f) => f.value.join(' ')),
      [],
      `${covered.length} of ${run.frames.length} frames had a label under the thumb`,
    );
    await page.context().close();
  });
}

for (const form of UNDERLINE) {
  test(`${form.name}: the fill's first frame is on the old tab's layout box`, async () => {
    const page = await pageFor(form);
    // At rest the old tab has no transform, so its rect is its layout box.
    const old = await rectOf(page, form.first);
    const run = await frames(page, form, () => hold(page, form.next), true);
    const first = run.frames.find((f) => f.state.startsWith(form.next.slice(1)));
    assert.ok(first, 'no frame showed the new tab selected');
    assert.ok(
      first.value.every((n, i) => Math.abs(n - old[i]) <= 0.5),
      `the first frame's fill is at ${first.value} and the old tab is at ${old}`,
    );
    await page.context().close();
  });
}

test('plain HTML radio segmented: a pointer press slides the thumb to the checked label over 150ms', async () => {
  const page = await open(browser, markup);
  await slowLayout(page);
  await page.addScriptTag({ content: script });
  await page.waitForTimeout(400);
  const root = '.os-tabs[role="radiogroup"]';
  const label = root + ' label:has(> input[value="schedule"])';
  const run = await layoutFrames(page, {
    selector: root,
    read: (el) => {
      const tab = el.querySelector('label:has(> input:checked)');
      const r = tab.getBoundingClientRect();
      const fill = globalThis.getComputedStyle(tab, '::after');
      const scale = r.width / tab.offsetWidth;
      return [r.left + Number.parseFloat(fill.left) * scale, Number.parseFloat(fill.width) * scale];
    },
    state: (el) => el.querySelector('input:checked').value,
    act: () => press(page, label),
    plan: { tab: `${root} label:has(> input:checked)` },
    step: true,
  });
  assert.deepEqual(movesProblems(run), []);
  assert.deepEqual(slideProblems(run), []);
  const rest = run.frames.at(-1).value;
  const tab = await rectOf(page, label);
  assert.ok(
    rest.every((n, i) => Math.abs(n - tab[i]) <= 0.5),
    `the thumb rests at ${rest} and the label is at ${tab}`,
  );
  await page.context().close();
});
