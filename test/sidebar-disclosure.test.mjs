import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

// A branch's chevron sits at the start of its row, where a group heading's chevron sits, so a count
// ends on one right edge down the list. The nested rows are full width: only their content steps in.
// In plain HTML the chevron is folded by os.js, as a group heading is.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/Sidebar/Sidebar.html', import.meta.url),
  'utf8',
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body>' + fixture + '</body></html>', css));
  await page.addScriptTag({ content: script });
});
after(() => browser?.close());

const nav = () => page.getByRole('navigation', { name: 'Workspace', exact: true });

/** Waits, up to 2s, until the locator's element runs no animation: a closing list stays painted while it folds. */
const settled = async (locator) => {
  const handle = await locator.elementHandle();
  await page.waitForFunction((el) => el.getAnimations().length === 0, handle, { timeout: 2000 });
};
const chevron = (name) => nav().getByRole('button', { name: 'Links under ' + name, exact: true });

test('the chevron folds the links under it in plain HTML, without following the link', async () => {
  const button = chevron('Artifacts');
  assert.equal(await button.getAttribute('aria-expanded'), 'true');
  const list = nav().locator('#os-sidebar-full-artifacts');
  assert.equal(await list.isVisible(), true);
  await button.click();
  assert.equal(await button.getAttribute('aria-expanded'), 'false');
  assert.equal(await list.evaluate((el) => el.hidden), true);
  await settled(list);
  assert.equal(await list.isVisible(), false);
  await button.click();
  assert.equal(await button.getAttribute('aria-expanded'), 'true');
  assert.equal(await list.evaluate((el) => el.hidden), false);
  await settled(list);
  assert.equal(await list.isVisible(), true);
});

/**
 * Left and right edges in the page, of the parts a row is made of. A chevron turns over
 * --os-dur-state when it folds, and a turned glyph has a wider box, so the read waits for the turn.
 */
const edges = () =>
  nav().evaluate(async (root) => {
    await Promise.all(
      root
        .getAnimations({ subtree: true })
        .filter((a) => a.timeline === root.ownerDocument.timeline)
        .map((a) => a.finished),
    );
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width };
    };
    const link = (label) =>
      [...root.querySelectorAll('.os-sidebar-link')].find(
        (a) => a.querySelector('.os-sidebar-text')?.textContent === label,
      );
    const row = (label) => {
      const a = link(label);
      const own = a.parentElement.querySelector(':scope > .os-sidebar-disclosure');
      return {
        row: box(a),
        glyph: a.querySelector('svg') && box(a.querySelector('svg')),
        text: box(a.querySelector('.os-sidebar-text')),
        count: a.querySelector('.os-sidebar-count') && box(a.querySelector('.os-sidebar-count')),
        chevron: own && box(own.querySelector('svg')),
      };
    };
    const heading = root.querySelector('.os-sidebar-toggle svg');
    return {
      heading: box(heading),
      inbox: row('Inbox'),
      runs: row('Runs'),
      artifacts: row('Artifacts'),
      builds: row('Builds'),
    };
  });

test('a branch chevron is where a group heading chevron is', async () => {
  const at = await edges();
  assert.ok(
    Math.abs(at.artifacts.chevron.left - at.heading.left) <= 0.5,
    'chevron at ' + at.artifacts.chevron.left + ', heading chevron at ' + at.heading.left,
  );
  assert.ok(
    at.artifacts.chevron.right <= at.artifacts.glyph.left + 0.5,
    'the chevron comes before the glyph',
  );
});

test('a count ends on one right edge down the list', async () => {
  const at = await edges();
  assert.ok(Math.abs(at.inbox.count.right - at.artifacts.count.right) <= 0.5);
  assert.ok(Math.abs(at.runs.count.right - at.artifacts.count.right) <= 0.5);
});

test('the glyphs of the rows beside a branch line up with the branch glyph', async () => {
  const at = await edges();
  assert.ok(Math.abs(at.inbox.glyph.left - at.artifacts.glyph.left) <= 0.5);
  assert.ok(Math.abs(at.runs.glyph.left - at.artifacts.glyph.left) <= 0.5);
});

test('a nested row is as wide as a top level row, and its glyph steps 12px in from the parent glyph', async () => {
  const at = await edges();
  assert.ok(Math.abs(at.builds.row.left - at.artifacts.row.left) <= 0.5, 'same left edge');
  assert.ok(Math.abs(at.builds.row.width - at.artifacts.row.width) <= 0.5, 'same width');
  assert.ok(Math.abs(at.builds.glyph.left - at.artifacts.glyph.left - 12) <= 0.5, 'one 12px step');
});
