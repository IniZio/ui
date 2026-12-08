import type { Page } from '@playwright/test';
import { fixtureUrl, storyUrl, tokensUrl, type Scheme, type Theme } from './env.ts';

type StorybookWindow = {
  __STORYBOOK_PREVIEW__?: {
    currentRender?: { phase?: string };
    channel?: { emit: (event: string, payload: { globals: Record<string, string> }) => void };
  };
};

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
}

/** Opens a story and waits until Storybook has rendered it with the requested globals. */
export async function openStory(page: Page, id: string, theme: Theme, scheme: Scheme) {
  await page.goto(storyUrl(id, theme, scheme));
  await page.waitForSelector('body.sb-show-main');
  await waitForPair(page, theme, scheme);
  await settle(page);
}

async function waitForPair(page: Page, theme: Theme, scheme: Scheme) {
  await page.waitForFunction(
    ([t, s]) => {
      const root = document.documentElement;
      return root.dataset.scheme === s && (root.dataset.theme ?? 'default') === t;
    },
    [theme, scheme],
  );
  await page.waitForFunction(() => {
    const phase = (window as Window & StorybookWindow).__STORYBOOK_PREVIEW__?.currentRender?.phase;
    if (phase === 'errored') throw new Error('the story errored while rendering');
    return phase === 'finished';
  });
}

/**
 * Changes the theme and scheme of a story that is already open, through the same Storybook
 * globals the toolbar sets, and waits until the story has rendered again with them.
 * Callers pass a pair that differs from the current one, so the attribute wait is a real signal.
 */
export async function switchStory(page: Page, theme: Theme, scheme: Scheme) {
  await page.evaluate(
    ({ t, s }) => {
      const preview = (window as Window & StorybookWindow).__STORYBOOK_PREVIEW__;
      if (!preview?.channel) throw new Error('the Storybook preview has no channel');
      preview.channel.emit('updateGlobals', { globals: { theme: t, scheme: s } });
    },
    { t: theme, s: scheme },
  );
  await waitForPair(page, theme, scheme);
  await settle(page);
}

/** Storybook centres the story at a fractional offset. The fixture sits at the origin, so match it. */
export async function placeStoryAtOrigin(page: Page) {
  await page.evaluate(() => {
    document.body.classList.remove('sb-main-centered', 'sb-main-padded');
    document.body.classList.add('sb-main-fullscreen');
  });
}

export async function openFixture(page: Page, name: string, theme: Theme, scheme: Scheme) {
  await page.goto(fixtureUrl(name, theme, scheme), { waitUntil: 'load' });
  await settle(page);
}

export async function openTokens(page: Page, theme: Theme, scheme: Scheme) {
  await page.goto(tokensUrl(theme, scheme), { waitUntil: 'load' });
  await settle(page);
}

/** The first element a story renders, and the first element of a fixture fragment. */
export const storyRoot = (page: Page) => page.locator('#storybook-root > *').first();
export const fixtureRoot = (page: Page) => page.locator('body > *').first();
