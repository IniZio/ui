import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

/* global document, location, window -- read inside page.evaluate */

// A sidebar link can hold links of its own, such as a project's folders. A chevron button after the
// link folds them without following the link (the WAI disclosure pattern). Each level indents its
// rows so a child's glyph sits under its parent's label. The rail shows the top level only.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Sidebar } from ${JSON.stringify(entry)};
const folders = (project) => [
  { label: project + ' docs', href: '#' + project + '-docs', icon: 'folder',
    links: [{ label: project + ' drafts', href: '#' + project + '-drafts', icon: 'folder' }] },
  { label: project + ' builds', href: '#' + project + '-builds', icon: 'folder' },
];
function Controlled({ rail }) {
  const [open, setOpen] = useState(false);
  window.changes = window.changes || [];
  return h(Sidebar, {
    label: rail ? 'Rail' : 'Controlled',
    rail,
    groups: [{ links: [
      { label: 'Held', href: '#held', icon: 'folder', expanded: rail ? true : open,
        onExpandedChange: (next) => { window.changes.push(next); if (!window.frozen) setOpen(next); },
        links: [{ label: 'Held child', href: '#held-child', icon: 'folder' }] },
    ] }],
  });
}
createRoot(document.getElementById('root')).render(
  h('div', null,
    h(Sidebar, {
      label: 'Projects',
      rail: false,
      groups: [{ links: [
        { label: 'Home', href: '#home', icon: 'inbox' },
        { label: 'Atlas', href: '#atlas', icon: 'folder', links: folders('Atlas') },
        { label: 'Borealis', href: '#borealis', icon: 'folder', links: [
          { label: 'Borealis specs', href: '#borealis-specs', icon: 'folder', current: true },
        ] },
      ] }],
    }),
    h(Controlled, { rail: false }),
    h(Controlled, { rail: true }),
  ),
);`;

const bundle = async () => {
  const virtual = '\0tree-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'tree-entry',
        resolveId: (source) => (source.endsWith('tree-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'tree-entry', formats: ['iife'], name: 'Entry', fileName: 'entry' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: await bundle() });
  await page.getByRole('navigation', { name: 'Projects' }).waitFor();
});
after(() => browser?.close());

const nav = () => page.getByRole('navigation', { name: 'Projects' });
const toggle = (name) => nav().getByRole('button', { name: 'Links under ' + name, exact: true });

/** Waits, up to 2s, until the locator's element runs no animation: a closing list stays painted while it folds. */
const settled = async (locator) => {
  const handle = await locator.elementHandle();
  await page.waitForFunction((el) => el.getAnimations().length === 0, handle, { timeout: 2000 });
};

test('a link with links under it starts folded, with a chevron that says so', async () => {
  const chevron = toggle('Atlas');
  assert.equal(await chevron.getAttribute('aria-expanded'), 'false');
  assert.equal(await nav().getByRole('link', { name: 'Atlas docs' }).count(), 0);
  assert.equal(
    await nav().getByRole('button', { name: 'Links under Home' }).count(),
    0,
    'a plain link has no chevron',
  );
});

test('a link whose child is the current page starts open', async () => {
  assert.equal(await toggle('Borealis').getAttribute('aria-expanded'), 'true');
  await nav().getByRole('link', { name: 'Borealis specs' }).waitFor();
});

test('the chevron opens the folders without following the link', async () => {
  const before = await page.evaluate(() => location.hash);
  await toggle('Atlas').click();
  assert.equal(await toggle('Atlas').getAttribute('aria-expanded'), 'true');
  await nav().getByRole('link', { name: 'Atlas docs' }).waitFor();
  await nav().getByRole('link', { name: 'Atlas builds' }).waitFor();
  assert.equal(await page.evaluate(() => location.hash), before);
  await toggle('Atlas').click();
  assert.equal(await toggle('Atlas').getAttribute('aria-expanded'), 'false');
  const list = page.locator('#' + (await toggle('Atlas').getAttribute('aria-controls')));
  assert.equal(await list.evaluate((el) => el.hidden), true);
  await settled(list);
  assert.equal(await nav().getByRole('link', { name: 'Atlas docs' }).count(), 0);
});

test('Tab goes from a link to its chevron, and Enter and Space fold it', async () => {
  await nav().getByRole('link', { name: 'Atlas', exact: true }).focus();
  await page.keyboard.press('Tab');
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute('aria-expanded')),
    'false',
  );
  await page.keyboard.press('Enter');
  assert.equal(await toggle('Atlas').getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Atlas docs');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  assert.equal(await toggle('Atlas').getAttribute('aria-expanded'), 'false');
});

test('each level steps in by 12px and keeps the chevron and glyph columns in line', async () => {
  await toggle('Atlas').click();
  await toggle('Atlas docs').click();
  const at = (name) =>
    nav()
      .getByRole('link', { name, exact: true })
      .evaluate((a) => ({
        glyph: a.querySelector('svg').getBoundingClientRect().left,
        text: [...a.querySelectorAll('span')]
          .find((s) => s.textContent === a.textContent.trim())
          .getBoundingClientRect().left,
        chevron: a.parentElement.querySelector(':scope > button')?.getBoundingClientRect().left,
      }));
  const atlas = await at('Atlas');
  const docs = await at('Atlas docs');
  assert.equal(docs.glyph - atlas.glyph, 12);
  assert.equal(docs.text - atlas.text, 12);
  assert.equal(docs.chevron - atlas.chevron, 12);
  const drafts = await at('Atlas drafts');
  assert.equal(drafts.glyph - docs.glyph, 12);
  assert.equal(drafts.chevron, undefined, 'a leaf has no chevron');
  assert.equal(drafts.text - docs.text, 12);
  await toggle('Atlas').click();
});

test('a held state changes only through onExpandedChange', async () => {
  const held = page.getByRole('navigation', { name: 'Controlled' });
  await page.evaluate(() => {
    window.frozen = true;
  });
  await held.getByRole('button', { name: 'Links under Held', exact: true }).click();
  assert.deepEqual(await page.evaluate(() => window.changes), [true]);
  assert.equal(
    await held
      .getByRole('button', { name: 'Links under Held', exact: true })
      .getAttribute('aria-expanded'),
    'false',
  );
  await page.evaluate(() => {
    window.frozen = false;
  });
  await held.getByRole('button', { name: 'Links under Held', exact: true }).click();
  await held.getByRole('link', { name: 'Held child' }).waitFor();
});

test('the rail shows the top level only, with no chevron', async () => {
  const rail = page.getByRole('navigation', { name: 'Rail' });
  await rail.getByRole('link', { name: 'Held', exact: true }).waitFor();
  const child = rail.getByRole('link', { name: 'Held child', includeHidden: true });
  assert.equal(await child.count(), 1, 'the open branch renders its child');
  assert.equal(await child.isVisible(), false);
  assert.equal(
    await rail.getByRole('button', { name: 'Links under Held', exact: true }).isVisible(),
    false,
  );
});
