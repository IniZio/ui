import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

/* global document -- read inside page.evaluate */

// --k-density: 1 is compact. It trims row, nav, head and menu-item heights on a fine pointer, and a
// coarse pointer keeps its touch sizes whatever the knob says.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const BODY = `<table class="os-table"><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Row</td></tr></tbody></table>
<nav class="os-sidebar"><ul><li><a class="os-sidebar-link" href="#a"><span class="os-sidebar-text">Link</span></a></li></ul></nav>
<div id="menu" class="os-menu-popup" popover="manual" role="menu"><div class="os-menu-item" role="menuitem" data-tone="default"><span class="os-menu-label">Open</span></div></div>`;
const COMPACT = '@layer os.tokens { :root { --k-density: 1; } }';

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const measure = async ({ theme = '', touch = false }) => {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 800 },
    hasTouch: touch,
    isMobile: touch,
  });
  const page = await context.newPage();
  await page.setContent(withStyles(`<html><body>${BODY}</body></html>`, css + theme));
  const sizes = await page.evaluate(() => {
    document.getElementById('menu').showPopover();
    const h = (selector) => document.querySelector(selector).offsetHeight;
    return {
      row: h('.os-table tbody td'),
      head: h('.os-table th'),
      nav: h('.os-sidebar-link'),
      menu: h('.os-menu-item'),
    };
  });
  await context.close();
  return sizes;
};

describe('density knob', () => {
  test('unset, a fine pointer keeps the regular sizes', async () => {
    assert.deepEqual(await measure({}), { row: 36, head: 28, nav: 28, menu: 28 });
  });
  test('--k-density: 1 gives 28 rows, 24 nav and head, 26 menu items', async () => {
    assert.deepEqual(await measure({ theme: COMPACT }), { row: 28, head: 24, nav: 24, menu: 26 });
  });
  test('a coarse pointer ignores the knob', async () => {
    const regular = await measure({ touch: true });
    assert.deepEqual(await measure({ theme: COMPACT, touch: true }), regular);
    assert.equal(regular.row, 44);
  });
});
