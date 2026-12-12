import type { Page } from '@playwright/test';
import { compare, MAX_DIFF_RATIO, writeEvidence } from './compare.ts';
import type { Mismatch } from './record.ts';

export const shot = { animations: 'disabled' } as const;

export async function cellShots(page: Page, selector: string | undefined): Promise<Buffer[]> {
  if (!selector) return [];
  const cells = await page.locator(selector).all();
  return Promise.all(cells.map((cell) => cell.screenshot(shot)));
}

/** What a screenshot comparison found, and the ratio of differing pixels when the sizes match. */
export type ShotDifference = { ratio: number | null; found: Mismatch[] };

/** How two screenshots differ beyond the limit, with evidence written for each. */
export function differences(
  what: string,
  evidence: string,
  story: Buffer,
  fixture: Buffer,
): ShotDifference {
  const result = compare(story, fixture);
  if (!result.sameSize) {
    writeEvidence(evidence, story, fixture);
    return {
      ratio: null,
      found: [
        { label: `${what}size of story vs fixture`, got: result.fixture, want: result.story },
      ],
    };
  }
  if (result.ratio <= MAX_DIFF_RATIO) return { ratio: result.ratio, found: [] };
  writeEvidence(evidence, story, fixture, result.diff);
  return {
    ratio: result.ratio,
    found: [
      {
        label: `${what}differing pixels, limit ${MAX_DIFF_RATIO * 100}%`,
        got: result.ratio,
        want: `<= ${MAX_DIFF_RATIO}`,
      },
    ],
  };
}
