import type { BrowserContext, CDPSession, Page } from '@playwright/test';

/** Forcing lasts as long as the session, so a page that is forced after every load keeps one. */
const sessions = new WeakMap<Page, CDPSession>();

/** The states a grid cell can have forced, each on the cell that carries its data-state. */
export const FORCED = {
  hover: { selector: '[data-state="hover"]', pseudo: 'hover' },
  pressed: { selector: '[data-state="pressed"]', pseudo: 'active' },
  focus: { selector: '[data-state="focus"]', pseudo: 'focus-visible' },
} as const;

export type ForcedState = keyof typeof FORCED;

const ALL = Object.keys(FORCED) as ForcedState[];

/**
 * What is wrong between the states a component declares and the data-state cells the page shows.
 * A declared state needs a cell, and a cell for a forced state needs its declaration.
 */
export async function stateProblems(
  page: Page,
  declared: readonly ForcedState[],
): Promise<string[]> {
  const problems: string[] = [];
  for (const state of ALL) {
    const { selector } = FORCED[state];
    const cells = await page.locator(selector).count();
    if (declared.includes(state) && cells === 0) {
      problems.push(`declares ${state} but has no ${selector} cell`);
    }
    if (!declared.includes(state) && cells > 0) {
      const noun = cells === 1 ? 'cell' : 'cells';
      problems.push(`has ${cells} ${selector} ${noun} but does not declare ${state}`);
    }
  }
  return problems;
}

/**
 * Forces the declared states through the DevTools protocol, so the fixture's CSS stays untouched.
 * Run stateProblems first: it reports a declared state that has no cell to force.
 */
export const forceStates = (
  context: BrowserContext,
  page: Page,
  declared: readonly ForcedState[],
) => setForced(context, page, declared, true);

/** Lets go of what forceStates forced, so the page is as it loaded. */
export const releaseStates = (
  context: BrowserContext,
  page: Page,
  declared: readonly ForcedState[],
) => setForced(context, page, declared, false);

async function setForced(
  context: BrowserContext,
  page: Page,
  declared: readonly ForcedState[],
  on: boolean,
): Promise<number> {
  let cdp = sessions.get(page);
  if (!cdp) {
    cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    sessions.set(page, cdp);
  }
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  let forced = 0;
  for (const state of declared) {
    const { selector, pseudo } = FORCED[state];
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
    for (const nodeId of nodeIds) {
      await cdp.send('CSS.forcePseudoState', {
        nodeId,
        forcedPseudoClasses: on ? [pseudo] : [],
      });
      forced += 1;
    }
  }
  return forced;
}
