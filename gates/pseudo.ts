import type { BrowserContext, CDPSession, Page } from '@playwright/test';

/** Forcing lasts as long as the session, so a page that is forced after every load keeps one. */
const sessions = new WeakMap<Page, CDPSession>();

/** The states the Storybook story forces with the pseudo-states add-on, on the same elements. */
export const FORCED_STATES = [
  { selector: '[data-state="hover"]', pseudo: 'hover' },
  { selector: '[data-state="pressed"]', pseudo: 'active' },
  { selector: '[data-state="focus"]', pseudo: 'focus-visible' },
] as const;

/**
 * Forces the pseudo-classes through the DevTools protocol, so the fixture's CSS stays untouched.
 * Throws when a selector matches nothing, since that would silently skip a state.
 */
export async function forceStates(context: BrowserContext, page: Page): Promise<number> {
  let cdp = sessions.get(page);
  if (!cdp) {
    cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    sessions.set(page, cdp);
  }
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  let forced = 0;
  for (const { selector, pseudo } of FORCED_STATES) {
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
    if (nodeIds.length === 0) throw new Error(`no element matches ${selector} to force :${pseudo}`);
    for (const nodeId of nodeIds) {
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [pseudo] });
      forced += 1;
    }
  }
  return forced;
}
