import { expect, test, type TestInfo } from '@playwright/test';
import { ANNOTATION, keyOf, tagOf, type Check, type CheckAt } from './checks.ts';
import { viewportOf } from './env.ts';
import { attachData, attachImage, type GateData } from './gate-data.ts';
import { pendingFor } from './pending.ts';

/** The check at the viewport of the project running the test. */
const at = (info: TestInfo, check: CheckAt): Check => ({
  ...check,
  viewport: viewportOf(info).name,
});

/** What a check hands its data and pictures to: the attachments gates/map reads. */
export type Note = {
  data: (data: GateData) => Promise<void>;
  image: (role: string, png: Buffer) => Promise<void>;
};

/** The key of the check at the viewport of the project running the test. */
export const keyAt = (info: TestInfo, check: CheckAt) => keyOf(at(info, check));

export const noteFor = (info: TestInfo, check: CheckAt): Note => ({
  data: (data) => attachData(info, keyAt(info, check), data),
  image: (role, png) => attachImage(info, keyAt(info, check), role, png),
});

/** Notes on the test that this check ran. list-checks.ts compares these notes with the plan. */
export function record(info: TestInfo, check: CheckAt) {
  info.annotations.push({ type: ANNOTATION, description: keyOf(at(info, check)) });
}

/**
 * Runs one check as a named step. A thrown error becomes a soft failure carrying the tag,
 * so the pairs after it still run and one report names every failing pair.
 */
export async function checked(
  info: TestInfo,
  check: CheckAt,
  body: (tag: string, note: Note) => Promise<void>,
) {
  record(info, check);
  const tag = tagOf(at(info, check));
  await test.step(tag, async () => {
    try {
      await body(tag, noteFor(info, check));
    } catch (error) {
      expect.soft(error instanceof Error ? error.message : String(error), `${tag} threw`).toBe('');
    }
  });
}

/** One element that misses what the design asks of it. */
export type Mismatch = { label: string; got: unknown; want: unknown };

/**
 * Runs one check whose body lists what it found wrong. A check on the pending list in pending.ts
 * must still find something wrong: one that passes fails, so the slice that fixed it removes the entry.
 */
export async function checkedList(
  info: TestInfo,
  check: CheckAt,
  body: (tag: string, note: Note) => Promise<Mismatch[]>,
) {
  await checked(info, check, async (tag, note) => {
    const found = await body(tag, note);
    const pending = pendingFor(at(info, check));
    if (!pending) {
      for (const { label, got, want } of found) expect.soft(got, `${tag}: ${label}`).toEqual(want);
      return;
    }
    expect
      .soft(
        found.length,
        `${tag}: passes, so remove its entry from gates/pending.ts (${pending.reason})`,
      )
      .toBeGreaterThan(0);
    info.annotations.push({
      type: 'expected failure',
      description: `${tag}: ${found.length} found, pending: ${pending.reason}`,
    });
  });
}
