import type { Locator, Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { compare, MAX_DIFF_RATIO, writeEvidence } from './compare.ts';
import type { Mismatch } from './record.ts';

export const shot = { animations: 'disabled' } as const;

/** One screenshot of what a rendering shows, decoded once, and the parts of it the component's parity cells cover. */
export type Captured = { image: PNG; cells: PNG[]; png: Buffer };

type Box = { left: number; top: number; right: number; bottom: number };

/** Where each cell sits in the screenshot: the root's border box, or the viewport when there is no root. */
const boxesOf = (root: Locator | null, page: Page, selector: string): Promise<Box[]> =>
  (root ?? page.locator(':root')).evaluate(
    (el, { sel, viewport }) => {
      const origin = viewport ? { left: 0, top: 0 } : el.getBoundingClientRect();
      return [...document.querySelectorAll(sel)].map((cell) => {
        const r = cell.getBoundingClientRect();
        return {
          left: Math.floor(r.left - origin.left),
          top: Math.floor(r.top - origin.top),
          right: Math.ceil(r.right - origin.left),
          bottom: Math.ceil(r.bottom - origin.top),
        };
      });
    },
    { sel: selector, viewport: root === null },
  );

function crop(image: PNG, box: Box, n: number): PNG {
  const { left, top, right, bottom } = box;
  if (left < 0 || top < 0 || right > image.width || bottom > image.height) {
    throw new Error(
      `parity cell ${n} lies outside the screenshot of ${image.width} by ${image.height}: ${JSON.stringify(box)}`,
    );
  }
  const cell = new PNG({ width: right - left, height: bottom - top });
  PNG.bitblt(image, cell, left, top, cell.width, cell.height, 0, 0);
  return cell;
}

/**
 * Screenshots the root (or the viewport when root is null) once. The parity cells are cut out of
 * that screenshot, so a cell costs no screenshot of its own.
 */
export async function capture(
  page: Page,
  root: Locator | null,
  cells: string | undefined,
): Promise<Captured> {
  const png = await (root ?? page).screenshot(shot);
  const image = PNG.sync.read(png);
  const boxes = cells ? await boxesOf(root, page, cells) : [];
  return { image, cells: boxes.map((box, n) => crop(image, box, n)), png };
}

/** What a screenshot comparison found, and the ratio of differing pixels when the sizes match. */
export type ShotDifference = { ratio: number | null; found: Mismatch[] };

/** How two screenshots differ beyond the limit, with evidence written for each. */
export function differences(
  what: string,
  evidence: string,
  story: PNG,
  fixture: PNG,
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
