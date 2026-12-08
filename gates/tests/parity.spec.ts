import { expect, test, type Page } from '@playwright/test';
import { compare, MAX_DIFF_RATIO, writeEvidence } from '../compare.ts';
import { MATRIX } from '../env.ts';
import { fixtureRoot, openFixture, openStory, placeStoryAtOrigin, storyRoot } from '../pages.ts';
import { openOverlay } from '../overlay.ts';
import { forceStates } from '../pseudo.ts';
import { discover, duals } from '../registry.ts';

const shot = { animations: 'disabled' } as const;

async function cellShots(page: Page, selector: string | undefined): Promise<Buffer[]> {
  if (!selector) return [];
  const cells = await page.locator(selector).all();
  return Promise.all(cells.map((cell) => cell.screenshot(shot)));
}

/** Soft-asserts that two screenshots match within the limit; returns the ratio when sizes match. */
function expectSame(label: string, story: Buffer, fixture: Buffer): number | null {
  const result = compare(story, fixture);
  if (!result.sameSize) {
    writeEvidence(label, story, fixture);
    expect
      .soft(result.fixture, `${label}: size story ${result.story} vs fixture ${result.fixture}`)
      .toEqual(result.story);
    return null;
  }
  if (result.ratio > MAX_DIFF_RATIO) writeEvidence(label, story, fixture, result.diff);
  expect
    .soft(result.ratio, `${label}: differing pixels, limit ${MAX_DIFF_RATIO * 100}%`)
    .toBeLessThanOrEqual(MAX_DIFF_RATIO);
  return result.ratio;
}

// G1. The story and the fixture paint the same pixels, within 0.1%, as a whole and per cell.
// An overlay is compared open, as the whole viewport, so its backdrop counts too.
for (const component of duals(await discover())) {
  const { open, parityCells: cells } = component.gates;
  for (const { theme, scheme } of MATRIX) {
    test(`G1 parity: ${component.name} ${theme}/${scheme}`, async ({ page, context }, info) => {
      await openStory(page, component.storyId, theme, scheme);
      await placeStoryAtOrigin(page);
      if (open) await openOverlay(page, open);
      const story = await (open ? page : storyRoot(page)).screenshot(shot);
      const storyCells = await cellShots(page, cells);

      await openFixture(page, component.name, theme, scheme);
      if (component.gates.interactive !== false) await forceStates(context, page);
      if (open) await openOverlay(page, open);
      const fixture = await (open ? page : fixtureRoot(page)).screenshot(shot);
      const fixtureCells = await cellShots(page, cells);

      const label = `${component.name}__${theme}__${scheme}`;
      const ratio = expectSame(label, story, fixture);
      if (ratio !== null) {
        info.annotations.push({ type: 'diff', description: `${(ratio * 100).toFixed(4)}%` });
      }
      expect.soft(fixtureCells.length, `${cells} count`).toBe(storyCells.length);
      storyCells.forEach((cell, i) => {
        const other = fixtureCells[i];
        if (other) expectSame(`${label}__cell${i}`, cell, other);
      });
    });
  }
}
