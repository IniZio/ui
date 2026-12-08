import { expect, test } from '@playwright/test';
import { compare, MAX_DIFF_RATIO, writeEvidence } from '../compare.ts';
import { MATRIX } from '../env.ts';
import { fixtureRoot, openFixture, openStory, placeStoryAtOrigin, storyRoot } from '../pages.ts';
import { forceStates } from '../pseudo.ts';
import { discover, duals } from '../registry.ts';

// G1. The story and the fixture paint the same pixels, within 0.1%.
for (const component of duals(await discover())) {
  for (const { theme, scheme } of MATRIX) {
    test(`G1 parity: ${component.name} ${theme}/${scheme}`, async ({ page, context }, info) => {
      await openStory(page, component.storyId, theme, scheme);
      await placeStoryAtOrigin(page);
      const story = await storyRoot(page).screenshot({ animations: 'disabled' });

      await openFixture(page, component.name, theme, scheme);
      if (component.gates.interactive !== false) await forceStates(context, page);
      const fixture = await fixtureRoot(page).screenshot({ animations: 'disabled' });

      const result = compare(story, fixture);
      const label = `${component.name}__${theme}__${scheme}`;
      if (!result.sameSize) {
        writeEvidence(label, story, fixture);
        expect
          .soft(result.fixture, `size story ${result.story} vs fixture ${result.fixture}`)
          .toEqual(result.story);
        return;
      }
      info.annotations.push({ type: 'diff', description: `${(result.ratio * 100).toFixed(4)}%` });
      if (result.ratio > MAX_DIFF_RATIO) writeEvidence(label, story, fixture, result.diff);
      expect(result.ratio, `differing pixels, limit ${MAX_DIFF_RATIO * 100}%`).toBeLessThanOrEqual(
        MAX_DIFF_RATIO,
      );
    });
  }
}
