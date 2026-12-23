import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { createServer } from 'node:net';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { after, before, test } from 'node:test';
import { chromium } from '@playwright/test';
import { ROOT, fixtureUrl, storyUrl } from '../gates/env.ts';
import { find } from '../gates/overlay.ts';
import { discover, gated } from '../gates/registry.ts';
import {
  motion,
  pageFrames,
  pageProblems,
  partRules,
  placeMarks,
  placeParts,
  record,
  slowMotion,
  stop,
  untransformed,
} from './support/popup-frames.mjs';

// Laws 1, 3 and 7 of the Motion table in docs/design-language.md, for every component whose gates file
// declares an open step. A new overlay is covered by declaring that step: nothing here names a component.
//
//   1  The popup's box is final on its first painted frame: laid out without that frame's scale and
//      offset, it stays within 0.5px of where it comes to rest.
//   3  Nothing on the page moves, resizes or scrolls because an overlay opened. Read as a person sees it, in
//      layout: the scroll position, the width of the document and of its body, the trigger, and three blocks
//      the test places before opening (centred in the body, at the right edge in flow, and fixed at the right
//      edge), each against its rect on the first frame, before the open.
//   7  Under reduced motion every visible frame has scale 1 and no offset, and a pointer open still fades.
//
// Part 2 repeats laws 1 and 3 for the parts that size with 100% of the window (Dialog, Sheet, Toast) in a narrow
// window with scrollbars on a tall document, and opens a Dialog over a SaveBar and a Toast, with scrollbar width and without.
//
// Each overlay opens in its React story and in its plain HTML fixture, served by the gates server, at the
// desktop size, with a real mouse press on its trigger (a focus where the step says so, and a hover too,
// since a tooltip opened by focus shows at once and would otherwise never be seen to move). Every painted
// frame is sampled while the page runs at a fifth of its speed.

const SIZE = { width: 1280, height: 900 };
const SETTLE_MS = 3000;
const BOX_TOLERANCE = 0.5;

const freePort = () =>
  new Promise((done) => {
    const probe = createServer();
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

let server;
let origin;
let browser;
let phoneBrowser;
before(async () => {
  const port = await freePort();
  origin = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [join(ROOT, 'gates/server.ts')], {
    env: { ...process.env, GATES_PORT: String(port), GATES_OWNER_PID: String(process.pid) },
    stdio: 'ignore',
  });
  for (let tries = 0; tries < 100; tries++) {
    if (
      await globalThis.fetch(`${origin}/index.json`).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await sleep(100);
  }
  process.stderr.write(`motion-laws: gates server on port ${port}\n`);
  // Scrollbars take width from the page, as they do for a visitor: law 3 reads that width.
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    ignoreDefaultArgs: ['--hide-scrollbars'],
  });
});
after(async () => {
  await browser?.close();
  await phoneBrowser?.then((b) => b.close());
  server?.kill();
});

const components = gated(await discover()).filter((c) => c.gates.open);
const rows = components.flatMap((c) => [
  {
    name: c.name,
    open: c.gates.open,
    rendering: 'React story',
    url: storyUrl(c.storyId, 'default', 'light'),
  },
  ...(c.kind === 'dual'
    ? [
        {
          name: c.name,
          open: c.gates.open,
          rendering: 'plain HTML',
          url: fixtureUrl(c.name, 'default', 'light'),
        },
      ]
    : []),
]);
/** A step that opens by focus is also opened by hover, which is how a tooltip appears under a pointer. */
const ways = (open) => (open.focus ? ['focus', 'hover'] : ['press']);

async function openPage(
  row,
  { reduced = false, tall = false, marks = false, parts = false, phone = false } = {},
) {
  phoneBrowser ??= phone ? chromium.launch({ channel: 'chrome', headless: true }) : undefined;
  const context = await (phone ? await phoneBrowser : browser).newContext({
    viewport: { width: row.width ?? SIZE.width, height: SIZE.height },
    deviceScaleFactor: 1,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  await context.route(`${origin}/**`, async (route) =>
    route.fulfill({ response: await route.fetch() }),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(
    origin + row.url + (row.size && row.url.includes('iframe') ? `&args=size:${row.size}` : ''),
  );
  const trigger = find(page, row.open.activate);
  await trigger.waitFor();
  if (row.size && !row.url.includes('iframe'))
    await page.evaluate(
      (size) =>
        globalThis.document.querySelector('.os-sheet-popup').setAttribute('data-size', size),
      row.size,
    );
  if (marks) await placeMarks(page);
  if (tall) {
    await page.evaluate(() => {
      const block = globalThis.document.createElement('div');
      block.style.height = '3000px';
      block.setAttribute('aria-hidden', 'true');
      globalThis.document.body.append(block);
    });
    const top = await trigger.evaluate((el) => el.getBoundingClientRect().top + globalThis.scrollY);
    await page.evaluate((y) => globalThis.scrollTo(0, y), Math.max(0, Math.round(top - 300)));
  }
  if (parts) {
    const below = await trigger.evaluate(
      (el) => el.getBoundingClientRect().bottom + globalThis.scrollY,
    );
    await placeParts(page, await partRules(page, '/dist/os.css'), Math.round(below + 160));
  }
  return { page, context, trigger };
}

async function act({ page, trigger }, how) {
  if (how === 'focus') return trigger.focus();
  const box = await trigger.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (how === 'hover') return page.mouse.move(x, y);
  return page.mouse.click(x, y);
}

const memo = new Map();
const once = (key, make) => {
  if (!memo.has(key)) memo.set(key, make());
  return memo.get(key);
};

/** The element that carries the transition: the shown element or the nearest ancestor that transitions opacity or moves. */
const carrierOf = (row, how) =>
  once(`carrier|${row.url}|${how}`, async () => {
    const opened = await openPage(row);
    await opened.page.evaluate(() => {
      globalThis.__scripted = new Set();
      const look = () => {
        for (const run of globalThis.document.getAnimations())
          if (run.constructor.name === 'Animation') globalThis.__scripted.add(run.effect?.target);
        globalThis.requestAnimationFrame(look);
      };
      look();
    });
    await act(opened, how === 'focus' ? 'hover' : how);
    const shown = find(opened.page, row.open.shows);
    await shown.waitFor({ state: 'visible' });
    const found = await shown.evaluate((el) => {
      const view = globalThis.getComputedStyle.bind(globalThis);
      const moves = (n) =>
        view(n)
          .transitionProperty.split(/,\s*/)
          .some((p) => ['opacity', 'transform', 'translate', 'scale'].includes(p)) ||
        view(n).animationName !== 'none' ||
        globalThis.__scripted.has(n) ||
        n.getAnimations().some((run) => run.constructor.name === 'Animation');
      let carrier = el;
      while (carrier && !moves(carrier)) carrier = carrier.parentElement;
      if (!carrier) return null;
      const classes = [...carrier.classList].filter((c) => c.startsWith('os-'));
      const selector =
        classes.length > 0
          ? carrier.localName + classes.map((c) => '.' + globalThis.CSS.escape(c)).join('')
          : '#' + globalThis.CSS.escape(carrier.id);
      return { selector, own: carrier === el };
    });
    await opened.context.close();
    assert.ok(
      found,
      `${row.name} ${row.rendering}: nothing from the shown element up transitions opacity or movement`,
    );
    return found.selector;
  });

/** The frames of the carrier and of the page while the trigger opens it, sampled from before the act. */
const capture = (row, how, options = {}) =>
  once(
    `capture|${row.url}|${row.size}|${row.width}|${how}|${JSON.stringify(options)}`,
    async () => {
      const selector = await carrierOf(row, how);
      const opened = await openPage(row, options);
      const { page } = opened;
      await opened.trigger.evaluate((el) => el.setAttribute('data-motion-trigger', ''));
      await slowMotion(page);
      await record(page, selector, '[data-motion-trigger]');
      await act(opened, how);
      await page.waitForTimeout(SETTLE_MS);
      const shown = await stop(page);
      const sampled = await pageFrames(page);
      await opened.context.close();
      assert.ok(shown.length > 0, `nothing matching ${selector} showed`);
      return { shown, sampled, selector };
    },
  );

const label = (row, how) =>
  `${row.name}, ${row.rendering}${row.open.focus ? `, opened by ${how}` : ''}`;
const atRest = (frame) => {
  const m = motion(frame);
  return (
    frame.opacity === 1 &&
    Math.abs(m.sx - 1) < 0.001 &&
    Math.abs(m.sy - 1) < 0.001 &&
    m.tx === 0 &&
    m.ty === 0
  );
};

for (const row of rows) {
  for (const how of ways(row.open)) {
    const name = label(row, how);

    test(`law 1 box-stable: ${name}`, async () => {
      const { shown, selector } = await capture(row, how);
      for (const frames of shown) {
        assert.ok(atRest(frames.at(-1)), `${selector} had not come to rest after ${SETTLE_MS}ms`);
        const boxes = frames.map(untransformed);
        const rest = boxes.at(-1);
        const off = boxes.map((b) =>
          Math.max(
            Math.abs(b.left - rest.left),
            Math.abs(b.top - rest.top),
            Math.abs(b.width - rest.width),
            Math.abs(b.height - rest.height),
          ),
        );
        const worst = Math.max(...off);
        assert.ok(
          worst <= BOX_TOLERANCE,
          `${selector}: the box is ${worst.toFixed(2)}px from its resting box on frame ${off.indexOf(worst) + 1} of ${frames.length}`,
        );
      }
    });

    for (const [view, options] of [
      ['page as is', {}],
      ['document taller than the window', { tall: true }],
    ]) {
      test(`law 3 page-still: ${name}, ${view}`, async () => {
        const { sampled } = await capture(row, how, { ...options, marks: true });
        assert.ok(sampled.length > 1, 'fewer than two frames were sampled');
        assert.ok(sampled[0].held, 'the trigger was not found');
        assert.deepEqual(
          pageProblems(sampled),
          [],
          `the page began at scrollY ${sampled[0].scrollY}`,
        );
      });
    }

    test(`law 7 reduced: ${name}`, async () => {
      const { shown, selector } = await capture(row, how, { reduced: true });
      for (const frames of shown) {
        for (const frame of frames) {
          const m = motion(frame);
          assert.ok(
            Math.abs(m.sx - 1) < 0.001 &&
              Math.abs(m.sy - 1) < 0.001 &&
              Math.abs(m.tx) < 0.01 &&
              Math.abs(m.ty) < 0.01 &&
              !m.turned,
            `${selector}: a frame at opacity ${frame.opacity.toFixed(2)} has scale ${m.sx.toFixed(3)}, ${m.sy.toFixed(3)} and offset ${m.tx.toFixed(1)}px, ${m.ty.toFixed(1)}px`,
          );
        }
      }
      if (how !== 'focus') {
        assert.ok(
          shown.some((frames) => frames.some((f) => f.opacity > 0 && f.opacity < 1)),
          `${selector} never showed an opacity between 0 and 1: it did not fade`,
        );
      }
    });

    if (how !== 'focus') {
      test(`an open by pointer animates: ${name}`, async () => {
        const { shown, selector } = await capture(row, how);
        assert.ok(
          shown.some((frames) => frames.some((frame) => !atRest(frame))),
          `${selector} was at rest on every visible frame: nothing ran`,
        );
      });
    }
  }
}

const NARROW = [
  { name: 'Dialog', width: 400 },
  { name: 'Sheet', width: 400 },
  { name: 'Sheet', width: 650, size: 'lg' },
  { name: 'Toast', width: 400 },
];
const narrowRows = NARROW.flatMap((spec) =>
  rows.filter((row) => row.name === spec.name).map((row) => ({ ...row, ...spec })),
);
const narrowLabel = (row) =>
  `${row.name}${row.size ? ` ${row.size}` : ''}, ${row.rendering}, ${row.width}px wide`;
const view = 'document taller than the window';

for (const row of narrowRows) {
  const how = ways(row.open)[0];

  test(`law 1 box-stable, narrow: ${narrowLabel(row)}, ${view}`, async (t) => {
    const { shown, selector } = await capture(row, how, { tall: true });
    for (const frames of shown) {
      assert.ok(atRest(frames.at(-1)), `${selector} had not come to rest after ${SETTLE_MS}ms`);
      const boxes = frames.map(untransformed);
      const rest = boxes.at(-1);
      const off = boxes.map((b) =>
        Math.max(
          Math.abs(b.left - rest.left),
          Math.abs(b.top - rest.top),
          Math.abs(b.width - rest.width),
          Math.abs(b.height - rest.height),
        ),
      );
      const worst = Math.max(...off);
      t.diagnostic(
        `${selector} at rest: left ${rest.left.toFixed(2)}, width ${rest.width.toFixed(2)}; worst box offset ${worst.toFixed(2)}px`,
      );
      assert.ok(
        worst <= BOX_TOLERANCE,
        `${selector}: the box is ${worst.toFixed(2)}px from its resting box on frame ${off.indexOf(worst) + 1} of ${frames.length}`,
      );
    }
  });

  test(`law 3 page-still, narrow: ${narrowLabel(row)}, ${view}`, async (t) => {
    const { sampled } = await capture(row, how, { tall: true, marks: true });
    assert.ok(sampled.length > 1, 'fewer than two frames were sampled');
    assert.ok(sampled[0].held, 'the trigger was not found');
    t.diagnostic(`the document is ${sampled[0].docWidth} before, ${sampled.at(-1).docWidth} after`);
    assert.deepEqual(pageProblems(sampled), [], `the page began at scrollY ${sampled[0].scrollY}`);
  });
}

// A Dialog opened over a page that shows a SaveBar and a Toast: does either move? At 400px the SaveBar docks
// across the window with margin-inline: calc(50% - 50vw); at 1280px it is a sticky sheet that uses no vw.
const SAVEBAR_LIMIT =
  'below 640px the SaveBar spans the window with calc(50% - 50vw): with 15px classic scrollbars the scroll lock moves it from left -7.5, width 400 to left 0, width 385, and the Toast drops 15px';
for (const [width, phone] of [
  [400, false],
  [400, true],
  [SIZE.width, false],
]) {
  for (const row of rows.filter((r) => r.name === 'Dialog')) {
    const sized = { ...row, width };
    const todo = width < 640 && !phone && row.rendering === 'React story' && SAVEBAR_LIMIT;
    const scrollbars = phone
      ? 'scrollbars that take no width, as on a phone'
      : 'classic scrollbars';
    test(
      `law 3 page-still, parts: Dialog over a SaveBar and a Toast, ${row.rendering}, ${width}px wide, ${scrollbars}, ${view}`,
      { todo },
      async (t) => {
        const { sampled } = await capture(sized, 'press', { tall: true, parts: true, phone });
        assert.ok(sampled.length > 1, 'fewer than two frames were sampled');
        assert.ok(
          sampled[0].marks.SaveBar && sampled[0].marks.Toast,
          'the SaveBar or the Toast is not in the page',
        );
        for (const part of ['SaveBar', 'Toast']) {
          const [left, top, right, bottom] = sampled[0].marks[part];
          assert.ok(
            right - left > 0 && bottom - top > 0,
            `the ${part} has no size: its styles did not load`,
          );
        }
        t.diagnostic(
          `before: SaveBar ${sampled[0].marks.SaveBar.map((v) => v.toFixed(1))}; Toast ${sampled[0].marks.Toast.map((v) => v.toFixed(1))}; the window shows ${sampled[0].visibleHeight}px of height, then ${sampled.at(-1).visibleHeight}px`,
        );
        const problems = pageProblems(sampled).filter((p) => /^the (SaveBar|Toast) /.test(p));
        assert.deepEqual(problems, []);
      },
    );
  }
}
