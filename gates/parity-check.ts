import { expect, type Page } from '@playwright/test';
import { compare, MAX_DIFF_RATIO, writeEvidence } from './compare.ts';

export const shot = { animations: 'disabled' } as const;

export async function cellShots(page: Page, selector: string | undefined): Promise<Buffer[]> {
  if (!selector) return [];
  const cells = await page.locator(selector).all();
  return Promise.all(cells.map((cell) => cell.screenshot(shot)));
}

/** Soft-asserts that two screenshots match within the limit; returns the ratio when sizes match. */
export function expectSame(
  tag: string,
  evidence: string,
  story: Buffer,
  fixture: Buffer,
): number | null {
  const result = compare(story, fixture);
  if (!result.sameSize) {
    writeEvidence(evidence, story, fixture);
    expect
      .soft(result.fixture, `${tag}: size story ${result.story} vs fixture ${result.fixture}`)
      .toEqual(result.story);
    return null;
  }
  if (result.ratio > MAX_DIFF_RATIO) writeEvidence(evidence, story, fixture, result.diff);
  expect
    .soft(result.ratio, `${tag}: differing pixels, limit ${MAX_DIFF_RATIO * 100}%`)
    .toBeLessThanOrEqual(MAX_DIFF_RATIO);
  return result.ratio;
}
