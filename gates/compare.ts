import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { PATHS } from './env.ts';

export const MAX_DIFF_RATIO = 0.001;
const PIXELMATCH_THRESHOLD = 0.1;

export type Comparison =
  | { sameSize: false; story: [number, number]; fixture: [number, number] }
  | { sameSize: true; ratio: number; diff: PNG };

/** Compares two decoded screenshots. */
export function compare(a: PNG, b: PNG): Comparison {
  if (a.width !== b.width || a.height !== b.height) {
    return { sameSize: false, story: [a.width, a.height], fixture: [b.width, b.height] };
  }
  const diff = new PNG({ width: a.width, height: a.height });
  const pixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
    threshold: PIXELMATCH_THRESHOLD,
  });
  return { sameSize: true, ratio: pixels / (a.width * a.height), diff };
}

/** Writes both screenshots, and the diff when there is one, under gates/.out/parity. */
export function writeEvidence(label: string, story: PNG, fixture: PNG, diff?: PNG) {
  const dir = join(PATHS.out, 'parity');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${label}.story.png`), PNG.sync.write(story));
  writeFileSync(join(dir, `${label}.fixture.png`), PNG.sync.write(fixture));
  if (diff) writeFileSync(join(dir, `${label}.diff.png`), PNG.sync.write(diff));
  return dir;
}
