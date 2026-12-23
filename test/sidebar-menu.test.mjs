import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

/* global document, getComputedStyle, window -- read inside page.evaluate */

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

// A link can carry a menu. The row then shows a more button at its end on hover and on keyboard focus,
// in place of the count, and a right-click, Shift+F10 or the ContextMenu key opens the same items. The
// rail has no button, and its rows still open the menu.

const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { MenuItem, MenuSeparator, Sidebar } from ${JSON.stringify(entry)};
window.ran = [];
const menu = (name) => [
  h(MenuItem, { key: 'open', onClick: () => window.ran.push('open ' + name) }, 'Open ' + name),
  h(MenuSeparator, { key: 'sep' }),
  h(MenuItem, { key: 'delete', tone: 'danger' }, 'Delete ' + name),
];
const groups = [{ links: [
  { label: 'Inbox', href: '#inbox', icon: 'inbox', count: 3, menu: menu('Inbox') },
  { label: 'Runs', href: '#runs', icon: 'play', menu: menu('Runs'), menuLabel: 'More for Runs' },
  { label: 'Plain', href: '#plain', icon: 'folder' },
  { label: 'Atlas', href: '#atlas', icon: 'folder', defaultExpanded: true, menu: menu('Atlas'),
    links: [{ label: 'Docs', href: '#docs', icon: 'folder', menu: menu('Docs') }] },
] }];
createRoot(document.getElementById('root')).render(
  h('div', null,
    h(Sidebar, { label: 'Full', rail: false, groups }),
    h(Sidebar, { label: 'Rail', rail: true, groups }),
  ),
);`;

let browser;
let page;
let script;
before(async () => {
  script = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
beforeEach(async () => {
  await page?.close();
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: script });
  await page.getByRole('navigation', { name: 'Full' }).waitFor();
});
after(() => browser?.close());

const full = () => page.getByRole('navigation', { name: 'Full' });
const rail = () => page.getByRole('navigation', { name: 'Rail' });
const more = (name) => full().getByRole('button', { name: 'Actions for ' + name, exact: true });
const row = (name) => full().getByRole('link', { name: new RegExp('^' + name) });
const opacity = (locator) => locator.evaluate((el) => Number(getComputedStyle(el).opacity));
const settle = () =>
  page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.timeline === document.timeline)
        .map((a) => a.finished),
    ),
  );
const menuItems = () => page.getByRole('menuitem').allTextContents();
const runsMore = () => full().getByRole('button', { name: 'More for Runs', exact: true });

test('a link with no menu has no more button', async () => {
  assert.equal(await full().getByRole('button', { name: 'Actions for Plain' }).count(), 0);
});

test('the more button takes its name from the label, or from menuLabel', async () => {
  await more('Inbox').waitFor();
  await runsMore().waitFor();
});

test('the more button shows on hover and on keyboard focus, and not at rest', async () => {
  await settle();
  assert.equal(await opacity(runsMore()), 0, 'at rest');
  await row('Runs').hover();
  await settle();
  assert.equal(await opacity(runsMore()), 1, 'on hover');
  await page.mouse.move(700, 600);
  await row('Plain').focus();
  await settle();
  assert.equal(await opacity(runsMore()), 0, 'focus elsewhere');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await settle();
  assert.equal(await opacity(runsMore()), 1, 'with the button focused');
});

test('the count and the more button are never both in sight', async () => {
  const count = row('Inbox').locator('span').last();
  const shown = async () => ({ count: await opacity(count), more: await opacity(more('Inbox')) });
  await settle();
  assert.deepEqual(await shown(), { count: 1, more: 0 }, 'at rest');
  await row('Inbox').hover();
  await settle();
  assert.deepEqual(await shown(), { count: 0, more: 1 }, 'on hover');
  await page.mouse.move(700, 600);
  await row('Inbox').focus();
  await page.keyboard.press('Tab');
  await settle();
  assert.deepEqual(await shown(), { count: 0, more: 1 }, 'with the button focused');
  await page.evaluate(() => document.activeElement.blur());
  await settle();
  assert.deepEqual(await shown(), { count: 1, more: 0 }, 'after both are left');
});

test('the row keeps its height, glyph and label where they were when the button shows', async () => {
  const measure = () =>
    row('Inbox').evaluate((a) => ({
      height: a.getBoundingClientRect().height,
      width: a.getBoundingClientRect().width,
      glyph: a.querySelector('svg').getBoundingClientRect().left,
      label: a.querySelector('span').getBoundingClientRect().left,
    }));
  await settle();
  const rest = await measure();
  await row('Inbox').hover();
  await settle();
  assert.deepEqual(await measure(), rest);
});

test('the button sits inside the row at its end, where the count was', async () => {
  await row('Inbox').hover();
  await settle();
  const link = await row('Inbox').boundingBox();
  const button = await more('Inbox').boundingBox();
  assert.ok(
    button.x + button.width <= link.x + link.width,
    `button ${JSON.stringify(button)} inside row ${JSON.stringify(link)}`,
  );
  assert.ok(button.y >= link.y && button.y + button.height <= link.y + link.height);
  assert.ok(link.x + link.width - (button.x + button.width) <= 6);
});

test('a right-click opens the menu with the row items', async () => {
  await row('Runs').click({ button: 'right' });
  await page.getByRole('menu').waitFor();
  assert.deepEqual(await menuItems(), ['Open Runs', 'Delete Runs']);
});

test('the more button opens the same items, and an item runs', async () => {
  await row('Runs').hover();
  await runsMore().click();
  await page.getByRole('menu').waitFor();
  assert.deepEqual(await menuItems(), ['Open Runs', 'Delete Runs']);
  await page.getByRole('menuitem', { name: 'Open Runs' }).click();
  await page.getByRole('menu').waitFor({ state: 'hidden' });
  assert.deepEqual(await page.evaluate(() => window.ran), ['open Runs']);
});

test('the button stays in sight while its menu is open', async () => {
  await row('Runs').hover();
  await runsMore().click();
  await page.getByRole('menu').waitFor();
  await page.mouse.move(700, 600);
  await settle();
  assert.equal(await opacity(runsMore()), 1);
});

for (const key of ['Shift+F10', 'ContextMenu']) {
  test(`${key} on the focused row opens the menu, and Escape gives focus back to it`, async () => {
    await row('Runs').focus();
    await page.keyboard.press(key);
    await page.getByRole('menu').waitFor();
    assert.deepEqual(await menuItems(), ['Open Runs', 'Delete Runs']);
    await page.keyboard.press('Escape');
    await page.getByRole('menu').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.textContent === 'Runs');
  });
}

test('Tab goes from a link to its more button, and from a branch link to its chevron, then its button', async () => {
  const active = () =>
    page.evaluate(
      () =>
        document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent,
    );
  await row('Inbox').focus();
  await page.keyboard.press('Tab');
  assert.equal(await active(), 'Actions for Inbox');
  await row('Atlas').focus();
  await page.keyboard.press('Tab');
  assert.equal(await active(), 'Links under Atlas');
  await page.keyboard.press('Tab');
  assert.equal(await active(), 'Actions for Atlas');
  await page.keyboard.press('Tab');
  assert.equal(await active(), 'Docs');
});

test('a row nested in a branch has its own menu, apart from its parent', async () => {
  await row('Docs').click({ button: 'right' });
  await page.getByRole('menu').waitFor();
  assert.deepEqual(await menuItems(), ['Open Docs', 'Delete Docs']);
});

test('the rail has no more button, and a right-click on a rail row opens its menu', async () => {
  assert.equal(
    await rail()
      .getByRole('button', { name: /^Actions for/ })
      .count(),
    0,
  );
  await rail().getByRole('link', { name: 'Runs', exact: true }).click({ button: 'right' });
  await page.getByRole('menu').waitFor();
  assert.deepEqual(await menuItems(), ['Open Runs', 'Delete Runs']);
});

test('a rail row with a menu still shows its tooltip', async () => {
  await rail().getByRole('link', { name: 'Runs', exact: true }).hover();
  await page.getByRole('tooltip').filter({ hasText: 'Runs' }).waitFor({ timeout: 3000 });
});
