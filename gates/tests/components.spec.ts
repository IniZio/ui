import { expect, test, type BrowserContext, type Page, type TestInfo } from '@playwright/test';
import { axeFailures } from '../axe-scan.ts';
import type { Check } from '../checks.ts';
import { measureRows } from '../density-check.ts';
import { MATRIX, type Scheme, type Theme } from '../env.ts';
import { openOverlay } from '../overlay.ts';
import {
  fixtureRoot,
  openFixture,
  openStory,
  placeStoryAtOrigin,
  storyRoot,
  switchStory,
} from '../pages.ts';
import { cellShots, expectSame, shot } from '../parity-check.ts';
import { forceStates, stateProblems } from '../pseudo.ts';
import { checked } from '../record.ts';
import { discover, gated, type Gated } from '../registry.ts';

// One test per component walks all twelve theme and scheme pairs, with one story page and one
// fixture page. Each gate that runs on a pair is its own named step, and a failure there never
// stops the next pair. Chrome slows a page that is not in front, so each page is raised before use.
const PAIR_BUDGET_MS = 25_000;

/**
 * Chrome aborts requests in flight when a host network interface appears or goes, loopback
 * included. Another process on the machine can cause that, so the fixture loads again instead
 * of reporting it as a product failure. Every other failed request still fails the gate.
 */
const HOST_NETWORK_RELOADS = 2;
const hostNetworkChanged = (problem: string) => problem.includes('net::ERR_NETWORK_CHANGED');

/** Runs the setup the first time a check asks, and hands every later check the same outcome. */
const once = (setup: () => Promise<void>) => {
  let done: Promise<void> | undefined;
  return () => (done ??= setup());
};

const check = (
  gate: Check['gate'],
  component: string,
  rendering: Check['rendering'],
  theme: Theme,
  scheme: Scheme,
): Check => ({ gate, component, rendering, theme, scheme });

type Pair = { i: number; theme: Theme; scheme: Scheme };

/** The story page. The first pair loads it; later pairs switch it, unless an open overlay needs a clean page. */
function storySide(page: Page, c: Gated, info: TestInfo) {
  const { open, density, keyboard } = c.gates;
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
    if (dual && pair.i === 0) {
      await checked(info, check('G3 csp-story', c.name, 'react', theme, scheme), async (tag) => {
        await loaded();
        const styled = await page
          .locator('#storybook-root [style]')
          .evaluateAll((els) => els.map((el) => el.outerHTML.slice(0, 120)));
        expect.soft(styled, tag).toEqual([]);
      });
    }
    if (density.length > 0) {
      await checked(info, check('G6 density', c.name, 'react', theme, scheme), async (tag) => {
        await ready();
        await densityRows(page, c, tag, theme);
      });
    }
    if (dual) {
      await checked(info, check('G2 axe', c.name, 'react', theme, scheme), async (tag) => {
        await ready();
        expect
          .soft(await axeFailures(page, 'react', open !== undefined, trapProven), tag)
          .toEqual([]);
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

async function densityRows(page: Page, c: Gated, tag: string, theme: Theme) {
  for (const { row, index, count, got, want } of await measureRows(page, c.gates.density, theme)) {
    const which = count > 1 ? ` (element ${index + 1} of ${count})` : '';
    expect.soft(got, `${tag}: ${row.name}${which}`).toEqual(want);
  }
}

/** The fixture page, and the checks that need a fresh load of it for every pair. */
function fixtureSide(page: Page, context: BrowserContext, c: Gated, info: TestInfo) {
  const { open, states = [], density, keyboard } = c.gates;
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

  /** G3 load and G6 html on the fixture as it loads, before any state is forced. */
  async function checks({ theme, scheme }: Pair) {
    const problems: string[] = [];
    const loaded = once(async () => {
      await page.bringToFront();
      for (let reloads = 0; ; reloads += 1) {
        problems.length = 0;
        loading = problems;
        try {
          await openFixture(page, c.name, theme, scheme);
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
    await checked(info, check('G3 csp-load', c.name, 'html', theme, scheme), async (tag) => {
      await loaded();
      expect.soft(problems, tag).toEqual([]);
    });
    if (density.length > 0) {
      await checked(info, check('G6 density', c.name, 'html', theme, scheme), async (tag) => {
        await plain();
        await densityRows(page, c, tag, theme);
      });
    }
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

  return { listen, checks, forced, trapProven };
}

for (const c of gated(await discover()).sort(
  (a, b) => Number(Boolean(b.gates.parityCells)) - Number(Boolean(a.gates.parityCells)),
)) {
  const dual = c.kind === 'dual';
  const { open, parityCells: cells, density, states = [] } = c.gates;
  if (!dual && density.length === 0) continue;

  test(`${c.name}: ${dual ? 'react and html' : 'react'}`, async ({ page, context }, info) => {
    test.setTimeout(PAIR_BUDGET_MS * MATRIX.length);
    const story = storySide(page, c, info);
    const fixturePage = dual ? await context.newPage() : page;
    const fixture = fixtureSide(fixturePage, context, c, info);
    if (dual) await fixture.listen();

    for (const [i, { theme, scheme }] of MATRIX.entries()) {
      const pair = { i, theme, scheme };
      await story.checks(pair);
      if (!dual) continue;
      const plain = await fixture.checks(pair);
      const forced = once(() => fixture.forced(pair, plain));

      await checked(info, check('G1 parity', c.name, 'react+html', theme, scheme), async (tag) => {
        const restore = await story.forParity(pair);
        let storyShot: Buffer;
        let storyCells: Buffer[];
        try {
          storyShot = await (open ? page : storyRoot(page)).screenshot(shot);
          storyCells = await cellShots(page, cells);
          expect.soft(await stateProblems(page, states), `${tag}: story states`).toEqual([]);
        } finally {
          await restore();
        }
        await plain();
        expect.soft(await stateProblems(fixturePage, states), `${tag}: fixture states`).toEqual([]);
        await forced();
        const fixtureShot = await (open ? fixturePage : fixtureRoot(fixturePage)).screenshot(shot);
        const fixtureCells = await cellShots(fixturePage, cells);
        const label = `${c.name}__${theme}__${scheme}`;
        const ratio = expectSame(tag, label, storyShot, fixtureShot);
        if (ratio !== null) {
          info.annotations.push({
            type: 'diff',
            description: `${label} ${(ratio * 100).toFixed(4)}%`,
          });
        }
        expect.soft(fixtureCells.length, `${tag}: ${cells} count`).toBe(storyCells.length);
        storyCells.forEach((cell, n) => {
          const other = fixtureCells[n];
          if (other) expectSame(`${tag} cell ${n}`, `${label}__cell${n}`, cell, other);
        });
      });
      await checked(info, check('G2 axe', c.name, 'html', theme, scheme), async (tag) => {
        await forced();
        await fixtureRoot(fixturePage).waitFor();
        expect
          .soft(await axeFailures(fixturePage, 'html', open !== undefined, fixture.trapProven), tag)
          .toEqual([]);
      });
    }
  });
}
