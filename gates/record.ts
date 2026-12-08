import { expect, test, type TestInfo } from '@playwright/test';
import { ANNOTATION, keyOf, tagOf, type Check } from './checks.ts';

/** Notes on the test that this check ran. list-checks.ts compares these notes with the plan. */
export function record(info: TestInfo, check: Check) {
  info.annotations.push({ type: ANNOTATION, description: keyOf(check) });
}

/**
 * Runs one check as a named step. A thrown error becomes a soft failure carrying the tag,
 * so the pairs after it still run and one report names every failing pair.
 */
export async function checked(info: TestInfo, check: Check, body: (tag: string) => Promise<void>) {
  record(info, check);
  const tag = tagOf(check);
  await test.step(tag, async () => {
    try {
      await body(tag);
    } catch (error) {
      expect.soft(error instanceof Error ? error.message : String(error), `${tag} threw`).toBe('');
    }
  });
}
