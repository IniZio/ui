import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { withStyles } from './styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

/** The launched browser, shared by the pages a test file opens. */
export const launch = () => chromium.launch({ channel: 'chrome', headless: true });

/**
 * Opens markup with the built stylesheet in place, in a light or dark scheme.
 * A touch page has a coarse pointer, as a phone has.
 */
export async function open(
  browser,
  body,
  { width = 1280, scheme = 'light', reducedMotion = 'no-preference', touch = false } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion,
    hasTouch: touch,
    isMobile: touch,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.setContent(
    withStyles(
      `<html data-scheme="${scheme}"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>${body}</body></html>`,
      css,
    ),
  );
  return page;
}

/** What a token paints as a background colour, a shadow or a font, as the page computes it. */
export const token = (page, name, prop = 'backgroundColor') =>
  page.evaluate(
    ([n, p]) => {
      const probe = globalThis.document.createElement('div');
      const cssProp = p.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
      probe.style.setProperty(cssProp, `var(--os-${n})`);
      globalThis.document.body.append(probe);
      const value = globalThis.getComputedStyle(probe)[p];
      probe.remove();
      return value;
    },
    [name, prop],
  );

/** Computed style values of the first element the selector finds. */
export const style = (page, selector, props) =>
  page
    .locator(selector)
    .first()
    .evaluate((el, list) => {
      const cs = globalThis.getComputedStyle(el);
      return Object.fromEntries(list.map((p) => [p, cs[p]]));
    }, props);
