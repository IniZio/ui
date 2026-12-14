import {
  expect,
  test,
  type BrowserContext,
  type Locator,
  type Page,
  type TestInfo,
} from '@playwright/test';
import { axeFailures } from '../axe-scan.ts';
import { keyOf, plan, walkedPairs, type CheckAt } from '../checks.ts';
import { MAX_DIFF_RATIO } from '../compare.ts';
import { readsColour } from '../density.ts';
import { measureAlign } from '../align-check.ts';
import { measureRows, type Reads } from '../density-check.ts';
import { densityData, rowBoxes, type RowBoxes } from '../gate-data.ts';
import { FIXTURE_CSP, viewportOf, type Scheme, type Theme, type Viewport } from '../env.ts';
import { openOverlay } from '../overlay.ts';
import {
  fixtureRoot,
  HOST_NETWORK_RELOADS,
  hostNetworkChanged,
  openFixture,
  openStory,
  placeStoryAtOrigin,
  storyRoot,
  switchFixture,
  switchStory,
} from '../pages.ts';
import { capture, differences, type Captured } from '../parity-check.ts';
import { forceStates, releaseStates, stateProblems } from '../pseudo.ts';
import { checked, checkedList, type Mismatch, type Note } from '../record.ts';
import { discover, gated, type Gated } from '../registry.ts';

// One test per component and viewport walks the pairs the plan gives it: twelve on desktop for a
// fixture, with one story page and one fixture page. A gate runs on a pair only when the plan lists it there. Each is its own named step, and a failure there never
// stops the next pair. Chrome slows a page that is not in front, so each page is raised before use.
const PAIR_BUDGET_MS = 25_000;

/** Runs the setup the first time a check asks, and hands every later check the same outcome. */
const once = (setup: () => Promise<void>) => {
  let done: Promise<void> | undefined;
  return () => (done ??= setup());
};

const everything = await discover();
const planned = plan(everything);
const plannedKeys = new Set(planned.map(keyOf));

/** Whether the plan lists this check at this viewport. */
const wanted = (viewport: Viewport, c: CheckAt) =>
  plannedKeys.has(keyOf({ ...c, viewport: viewport.name }));

const check = (
  gate: CheckAt['gate'],
  component: string,
  rendering: CheckAt['rendering'],
  theme: Theme,
  scheme: Scheme,
): CheckAt => ({ gate, component, rendering, theme, scheme });

type Pair = { i: number; theme: Theme; scheme: Scheme };

const READS: readonly Reads[] = ['geometry', 'colour'];
const GATE_OF = { geometry: 'G6 density', colour: 'G6 colour' } as const;
const AXE_RULES = ['geometry', 'colour'] as const;
const AXE_GATE_OF = { geometry: 'G2 axe', colour: 'G2 colour' } as const;

/** The story page. The first pair loads it; later pairs switch it, unless an open overlay needs a clean page. */
function storySide(page: Page, c: Gated, info: TestInfo, viewport: Viewport) {
  const { open, keyboard } = c.gates;
  const dual = c.kind === 'dual';
  const trapProven = (keyboard ?? []).some((step) => /wraps/i.test(step.name));

  const show = async ({ i, theme, scheme }: Pair) => {
    await page.bringToFront();
    if (i === 0 || open) await openStory(page, c.storyId, theme, scheme);
    else await switchStory(page, theme, scheme);
  };

  /** G3 story, G6 react and G2 react, on the story as Storybook renders it. */
  async function checks(pair: Pair) {
    const { theme, scheme } = pair;
    const loaded = once(() => show(pair));
    const ready = once(async () => {
      await loaded();
      if (open) await openOverlay(page, open);
    });
    if (dual && pair.i === 0 && viewport.name === 'desktop') {
      await checked(
        info,
        check('G3 csp-story', c.name, 'react', theme, scheme),
        async (tag, note) => {
          await loaded();
          const styled = await page
            .locator('#storybook-root [style]')
            .evaluateAll((els) => els.map((el) => el.outerHTML.slice(0, 120)));
          await note.data({
            kind: 'source',
            what: 'csp-story',
            looks: ['a style attribute inside #storybook-root'],
            scanned: await page.locator('#storybook-root *').count(),
            found: styled.length,
          });
          expect.soft(styled, tag).toEqual([]);
        },
      );
    }
    for (const reads of READS) {
      const gate = check(GATE_OF[reads], c.name, 'react', theme, scheme);
      if (!wanted(viewport, gate)) continue;
      await checkedList(info, gate, async (_t, note) => {
        await ready();
        return densityRows(page, c, theme, viewport, note, reads);
      });
    }
    await alignRows(page, c, 'react', pair, viewport, info, ready);
    for (const rules of AXE_RULES) {
      const axe = check(AXE_GATE_OF[rules], c.name, 'react', theme, scheme);
      if (!wanted(viewport, axe)) continue;
      await checked(info, axe, async (tag, note) => {
        await ready();
        const failures = await axeFailures(
          page,
          'react',
          open !== undefined,
          trapProven,
          note.data,
          rules,
        );
        expect.soft(failures, tag).toEqual([]);
      });
    }
  }

  /** The story as parity sees it: at the origin like the fixture, then put back for the next pair. */
  async function forParity(pair: Pair) {
    await page.bringToFront();
    if (open) {
      await openStory(page, c.storyId, pair.theme, pair.scheme);
      await placeStoryAtOrigin(page);
      await openOverlay(page, open);
      return async () => {};
    }
    const layout = await page.evaluate(() => document.body.className);
    await placeStoryAtOrigin(page);
    return async () => {
      await page.evaluate((classes) => {
        document.body.className = classes;
      }, layout);
    };
  }

  return { checks, forParity };
}

/** Every element whose measured sizes differ from the row's. */
async function densityRows(
  page: Page,
  c: Gated,
  theme: Theme,
  viewport: Viewport,
  note: Note,
  reads: Reads,
): Promise<Mismatch[]> {
  const rows = reads === 'colour' ? c.gates.density.filter(readsColour) : c.gates.density;
  const measured = await measureRows(page, rows, theme, viewport, reads);
  await note.data(densityData(rows, measured, viewport.name));
  return measured.flatMap(({ row, index, count, got, want }) =>
    JSON.stringify(got) === JSON.stringify(want)
      ? []
      : [{ label: row.name + (count > 1 ? ` (element ${index + 1} of ${count})` : ''), got, want }],
  );
}

/** G10: every alignment the component's rows name, on the page as it loads with its overlay open. */
async function alignRows(
  page: Page,
  c: Gated,
  rendering: 'react' | 'html',
  { theme, scheme }: Pair,
  viewport: Viewport,
  info: TestInfo,
  ready: () => Promise<void>,
) {
  const gate = check('G10 align', c.name, rendering, theme, scheme);
  if (!wanted(viewport, gate)) return;
  await checkedList(info, gate, async (_t, note) => {
    await ready();
    const { found, data } = await measureAlign(page, c.gates.align ?? [], viewport.name);
    await note.data(data);
    return found;
  });
}

/** The fixture page, and the checks that need a fresh load of it for every pair. */
function fixtureSide(
  page: Page,
  context: BrowserContext,
  c: Gated,
  info: TestInfo,
  viewport: Viewport,
) {
  const { open, states = [], keyboard } = c.gates;
  const trapProven = (keyboard ?? []).some((step) => /wraps/i.test(step.name));
  const forces = states.length > 0;
  let loading: string[] | null = null;

  const listen = async () => {
    await page.addInitScript(() => {
      document.addEventListener(
        'securitypolicyviolation',
        (e) => console.error(`CSP ${e.violatedDirective} blocked ${e.blockedURI || e.sample}`),
        true,
      );
    });
    page.on('console', (m) => m.type() === 'error' && loading?.push(`console: ${m.text()}`));
    page.on('pageerror', (e) => loading?.push(`page error: ${e.message}`));
    page.on('requestfailed', (r) =>
      loading?.push(`request failed: ${r.url()} ${r.failure()?.errorText ?? ''}`.trim()),
    );
    page.on('response', (r) => r.status() >= 400 && loading?.push(`${r.status()}: ${r.url()}`));
  };

  /**
   * G3 load and G6 html on the fixture as it loads, before any state is forced. The first pair
   * loads the page. Later pairs give it the pair's attributes, since the page is the same for
   * every pair, unless an open overlay needs a clean page. Whatever the page logs while the pair
   * applies, and every request it makes, counts as the pair's load.
   */
  async function checks({ i, theme, scheme }: Pair) {
    const problems: string[] = [];
    const loaded = once(async () => {
      await page.bringToFront();
      for (let reloads = 0; ; reloads += 1) {
        problems.length = 0;
        loading = problems;
        try {
          if (i > 0 && reloads === 0 && !open) {
            if (forces) await releaseStates(context, page, states);
            await switchFixture(page, theme, scheme);
          } else {
            await openFixture(page, c.name, theme, scheme);
          }
        } finally {
          loading = null;
        }
        if (reloads === HOST_NETWORK_RELOADS || !problems.some(hostNetworkChanged)) break;
        info.annotations.push({
          type: 'host network changed',
          description: `${c.name} html ${theme}/${scheme}: fixture loaded again`,
        });
      }
    });
    const plain = once(async () => {
      await loaded();
      if (open) await openOverlay(page, open);
    });
    if (wanted(viewport, check('G3 csp-load', c.name, 'html', theme, scheme))) {
      await checked(
        info,
        check('G3 csp-load', c.name, 'html', theme, scheme),
        async (tag, note) => {
          await loaded();
          await note.data({
            kind: 'source',
            what: 'csp-load',
            looks: [FIXTURE_CSP],
            found: problems.length,
          });
          expect.soft(problems, tag).toEqual([]);
        },
      );
    }
    for (const reads of READS) {
      const gate = check(GATE_OF[reads], c.name, 'html', theme, scheme);
      if (!wanted(viewport, gate)) continue;
      await checkedList(info, gate, async (_t, note) => {
        await plain();
        return densityRows(page, c, theme, viewport, note, reads);
      });
    }
    await alignRows(page, c, 'html', { i, theme, scheme }, viewport, info, plain);
    return plain;
  }

  /** The fixture with its states forced and its overlay open, as parity and axe see it. */
  const forced = async ({ theme, scheme }: Pair, plain: () => Promise<void>) => {
    await page.bringToFront();
    if (open && forces) {
      // The overlay opens after the states are forced, so a forced fixture is loaded again first.
      await openFixture(page, c.name, theme, scheme);
      await forceStates(context, page, states);
      await openOverlay(page, open);
      return;
    }
    await plain();
    if (forces) await forceStates(context, page, states);
  };

  /** G2 axe and G2 colour on the fixture, after its states are forced and its overlay is open. */
  async function axe({ theme, scheme }: Pair, ready: () => Promise<void>) {
    for (const rules of AXE_RULES) {
      const gate = check(AXE_GATE_OF[rules], c.name, 'html', theme, scheme);
      if (!wanted(viewport, gate)) continue;
      await checked(info, gate, async (tag, note) => {
        await ready();
        await fixtureRoot(page).waitFor();
        const failures = await axeFailures(
          page,
          'html',
          open !== undefined,
          trapProven,
          note.data,
          rules,
        );
        expect.soft(failures, tag).toEqual([]);
      });
    }
  }

  return { listen, checks, forced, axe };
}

for (const c of gated(everything).sort(
  (a, b) => Number(Boolean(b.gates.parityCells)) - Number(Boolean(a.gates.parityCells)),
)) {
  const dual = c.kind === 'dual';
  const { open, parityCells: cells, density, states = [] } = c.gates;
  if (!dual && density.length === 0) continue;

  test(`${c.name}: ${dual ? 'react and html' : 'react'}`, async ({ page, context }, info) => {
    const viewport = viewportOf(info);
    const pairs = walkedPairs(planned, c.name, viewport);
    test.setTimeout(PAIR_BUDGET_MS * pairs.length);
    const story = storySide(page, c, info, viewport);
    const fixturePage = dual ? await context.newPage() : page;
    const fixture = fixtureSide(fixturePage, context, c, info, viewport);
    if (dual) await fixture.listen();

    for (const [i, { theme, scheme }] of pairs.entries()) {
      const pair = { i, theme, scheme };
      await story.checks(pair);
      if (!dual) continue;
      const plain = await fixture.checks(pair);
      const forced = once(() => fixture.forced(pair, plain));

      const parity = check('G1 parity', c.name, 'react+html', theme, scheme);
      if (wanted(viewport, parity))
        await checkedList(info, parity, async (_t, note) => {
          const pictured = theme === 'default';
          const boxes = (p: Page, root: Locator | null) =>
            pictured ? rowBoxes(p, root, density, viewport.name) : Promise.resolve<RowBoxes[]>([]);
          const found: Mismatch[] = [];
          const noteStates = async (p: Page, side: string) => {
            const problems = await stateProblems(p, states);
            if (problems.length > 0)
              found.push({ label: `${side} states`, got: problems, want: [] });
          };
          const restore = await story.forParity(pair);
          let storyShot: Captured;
          let storyBoxes: RowBoxes[];
          try {
            const root = open ? null : storyRoot(page);
            storyShot = await capture(page, root, cells);
            storyBoxes = await boxes(page, root);
            await noteStates(page, 'story');
          } finally {
            await restore();
          }
          await plain();
          await noteStates(fixturePage, 'fixture');
          await forced();
          const fixtureRootAt = open ? null : fixtureRoot(fixturePage);
          const fixtureShot = await capture(fixturePage, fixtureRootAt, cells);
          const fixtureBoxes = await boxes(fixturePage, fixtureRootAt);
          const label = `${c.name}__${theme}__${scheme}__${viewport.name}`;
          const whole = differences('', label, storyShot.image, fixtureShot.image);
          found.push(...whole.found);
          if (whole.ratio !== null) {
            info.annotations.push({
              type: 'diff',
              description: `${label} ${(whole.ratio * 100).toFixed(4)}%`,
            });
          }
          if (fixtureShot.cells.length !== storyShot.cells.length) {
            found.push({
              label: `${cells} count`,
              got: fixtureShot.cells.length,
              want: storyShot.cells.length,
            });
          }
          const cellRatios = storyShot.cells.map((cell, n) => {
            const other = fixtureShot.cells[n];
            if (!other) return null;
            const result = differences(`cell ${n}: `, `${label}__cell${n}`, cell, other);
            found.push(...result.found);
            return result.ratio;
          });
          await note.data({
            kind: 'parity',
            ratio: whole.ratio,
            limit: MAX_DIFF_RATIO,
            story: [storyShot.image.width, storyShot.image.height],
            fixture: [fixtureShot.image.width, fixtureShot.image.height],
            cells: cellRatios,
            overlay: open !== undefined,
            boxes: pictured ? { story: storyBoxes, fixture: fixtureBoxes } : undefined,
            images: pictured ? ['story', 'fixture'] : [],
          });
          if (pictured) {
            await note.image('story', storyShot.png);
            await note.image('fixture', fixtureShot.png);
          }
          return found;
        });
      await fixture.axe(pair, forced);
    }
  });
}
