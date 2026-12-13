import type { Page, Request } from '@playwright/test';
import { fixtureUrl, storyUrl, tokensUrl, type Scheme, type Theme } from './env.ts';

type StorybookWindow = {
  __STORYBOOK_PREVIEW__?: {
    currentRender?: { phase?: string };
    channel?: { emit: (event: string, payload: { globals: Record<string, string> }) => void };
  };
};

/**
 * Waits for fonts and a painted frame, then ends the transitions still running: a stylesheet that
 * arrives late or a theme change starts one, and a colour read part-way through it is not a
 * resting value.
 */
export async function settle(page: Page) {
  await page.evaluate(async () => {
    void document.body.offsetHeight;
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    for (const running of document.getAnimations()) {
      if (running instanceof CSSTransition) running.finish();
    }
  });
}

/**
 * Chrome aborts requests in flight when a host network interface appears or goes, loopback
 * included. Another process on the machine can cause that, so a page that lost a request that way
 * loads again instead of reporting a product failure. Every other failed request still fails.
 */
export const HOST_NETWORK_RELOADS = 2;
export const hostNetworkChanged = (problem: string) => problem.includes('net::ERR_NETWORK_CHANGED');

/** Loads a story and returns what Storybook shows in its place when it cannot render it. */
async function storyError(page: Page, url: string): Promise<string | null> {
  await page.goto(url);
  await page.waitForSelector(
    'body.sb-show-main, body.sb-show-errordisplay, body.sb-show-nopreview',
    { state: 'attached' },
  );
  return page.evaluate(() => {
    const shows = document.body.classList;
    if (shows.contains('sb-show-main')) return null;
    if (!shows.contains('sb-show-errordisplay')) return 'Storybook found no story to show';
    return document.querySelector('.sb-errordisplay h1')?.textContent?.trim() || 'Storybook error';
  });
}

const asTestRunner = new WeakSet<Page>();

/**
 * After every render Storybook waits 100 ms twice for animations to end, which is most of what a
 * render costs here. A page whose user agent names the Storybook test runner gets its animations
 * paused at their end instead, which is the state the gates measure.
 */
async function announceTestRunner(page: Page) {
  if (asTestRunner.has(page)) return;
  asTestRunner.add(page);
  await page.addInitScript(() => {
    const agent = navigator.userAgent;
    Object.defineProperty(Navigator.prototype, 'userAgent', {
      get: () => `${agent} StorybookTestRunner`,
    });
  });
}

/** Opens a story and waits until Storybook has rendered it with the requested globals. */
export async function openStory(page: Page, id: string, theme: Theme, scheme: Scheme) {
  await announceTestRunner(page);
  for (let reloads = 0; ; reloads += 1) {
    const failed: string[] = [];
    const record = (r: Request) => failed.push(`${r.url()} ${r.failure()?.errorText ?? ''}`.trim());
    page.on('requestfailed', record);
    let error: string | null;
    try {
      error = await storyError(page, storyUrl(id, theme, scheme));
    } catch (thrown) {
      error = thrown instanceof Error ? thrown.message : String(thrown);
      failed.push(error);
    } finally {
      page.off('requestfailed', record);
    }
    if (error === null) break;
    if (reloads === HOST_NETWORK_RELOADS || !failed.some(hostNetworkChanged)) {
      throw new Error(
        `story ${id} ${theme}/${scheme} did not load: ${error}. Failed requests: ${failed.join('; ') || 'none'}`,
      );
    }
    console.warn(`host network changed: story ${id} ${theme}/${scheme} loaded again`);
  }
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

/**
 * Gives a fixture that is already open another theme and scheme, as the stylesheets of the page
 * answer them, without loading it again. The fonts the pair asks for are loaded before it returns.
 */
export async function switchFixture(page: Page, theme: Theme, scheme: Scheme) {
  await page.evaluate(
    ({ t, s }) => {
      const root = document.documentElement;
      root.dataset.theme = t;
      root.dataset.scheme = s;
    },
    { t: theme, s: scheme },
  );
  await settle(page);
}

export async function openTokens(page: Page, theme: Theme, scheme: Scheme) {
  await page.goto(tokensUrl(theme, scheme), { waitUntil: 'load' });
  await settle(page);
}

/** The first element a story renders, and the first element of a fixture fragment. */
export const storyRoot = (page: Page) => page.locator('#storybook-root > *').first();
export const fixtureRoot = (page: Page) => page.locator('body > *').first();
