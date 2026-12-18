import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

/* global getComputedStyle, window -- read inside page.evaluate */

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

// An open branch can say its links are on the way, did not come, or are not there. Loading is one
// placeholder row and a busy list; failed is a message with a retry button; empty is a muted line. A
// branch with no links keeps its chevron.

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Sidebar } from ${JSON.stringify(entry)};
window.retries = 0;
const child = { label: 'Docs', href: '#docs', icon: 'folder' };
const branch = (label, extra) => ({ label, href: '#' + label, icon: 'folder', defaultExpanded: true, ...extra });
function Tree() {
  const [again, setAgain] = useState(false);
  const failing = again
    ? { state: 'loading' }
    : { state: 'failed', message: 'Load failed', onRetry: () => { window.retries += 1; setAgain(true); } };
  return h(Sidebar, { label: 'Projects', rail: false, groups: [{ links: [
    branch('Loaded', { links: [child] }),
    branch('Loading', { links: [], pending: { state: 'loading' } }),
    branch('Custom', { links: [], pending: { state: 'loading', label: 'Fetching folders' } }),
    branch('Failing', { links: [], pending: failing }),
    branch('Partial', { links: [{ ...child, label: 'Kept' }], pending: { state: 'failed', message: 'Stopped', retryLabel: 'Try again', onRetry: () => { window.retries += 10; } } }),
    branch('Empty', { links: [], empty: 'No folders' }),
    branch('Bare', { links: [] }),
    branch('Both', { links: [], empty: 'No folders here', pending: { state: 'loading' } }),
    branch('Long', { links: [], pending: { state: 'failed', message: 'The server did not answer and the folders could not be read just now', onRetry: () => {} } }),
  ] }] });
}
createRoot(document.getElementById('root')).render(h(Tree));`;

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: await bundle(SOURCE) });
  await page.getByRole('navigation', { name: 'Projects' }).waitFor();
});
after(() => browser?.close());

const nav = () => page.getByRole('navigation', { name: 'Projects' });
const nest = (name) =>
  nav()
    .locator(`li.os-sidebar-branch:has(> a > .os-sidebar-text:text-is("${name}"))`)
    .locator(':scope > ul');
const heightOf = (locator) => locator.evaluate((el) => el.getBoundingClientRect().height);
const paddingOf = (locator) => locator.evaluate((el) => getComputedStyle(el).paddingLeft);

test('a branch with no links keeps its chevron, and opening it shows nothing', async () => {
  const chevron = nav().getByRole('button', { name: 'Links under Bare', exact: true });
  assert.equal(await chevron.getAttribute('aria-expanded'), 'true');
  assert.equal(await nest('Bare').locator('li').count(), 0);
  await chevron.click();
  assert.equal(await chevron.getAttribute('aria-expanded'), 'false');
});

test('loading is one row as tall as a link, and the list is busy with a hidden label', async () => {
  assert.equal(await nest('Loading').getAttribute('aria-busy'), 'true');
  assert.equal(await nest('Loading').locator(':scope > li').count(), 1);
  const status = nest('Loading').getByRole('status');
  assert.equal(await status.textContent(), 'Loading');
  const box = await status.boundingBox();
  assert.ok(box.width <= 1 && box.height <= 1, 'the label takes no room on screen');
  assert.equal(
    await heightOf(nest('Loading').locator('li > div')),
    await heightOf(nest('Loaded').locator('a')),
  );
});

test('the loading label can be changed', async () => {
  assert.equal(await nest('Custom').getByRole('status').textContent(), 'Fetching folders');
});

test('a list that is not loading is not busy', async () => {
  assert.equal(await nest('Loaded').getAttribute('aria-busy'), null);
  assert.equal(await nest('Partial').getAttribute('aria-busy'), null);
});

test('a failed branch shows its message as a status, and Retry calls onRetry once', async () => {
  const note = nest('Failing');
  assert.equal(await note.getByRole('status').textContent(), 'Load failed');
  assert.equal(await note.getAttribute('aria-busy'), null);
  assert.equal(await page.evaluate(() => window.retries), 0);
  await note.getByRole('button', { name: 'Retry', exact: true }).click();
  assert.equal(await page.evaluate(() => window.retries), 1);
  await note.getByRole('button', { name: 'Retry' }).waitFor({ state: 'detached' });
  assert.equal(await note.getAttribute('aria-busy'), 'true', 'the caller moved on to loading');
});

test('Retry takes the focus by keyboard, and Enter calls it', async () => {
  const before = await page.evaluate(() => window.retries);
  await nest('Partial').getByRole('button', { name: 'Try again', exact: true }).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => window.retries), before + 10);
});

test('links given stay above the pending row', async () => {
  const rows = await nest('Partial')
    .locator(':scope > li')
    .evaluateAll((lis) => lis.map((li) => li.textContent));
  assert.deepEqual(rows, ['Kept', 'StoppedTry again']);
});

test('an open empty branch shows its line as a muted child row, and one without says nothing', async () => {
  const line = nest('Empty').locator('li');
  assert.equal(await line.textContent(), 'No folders');
  assert.equal(await nest('Bare').locator('li').count(), 0);
  assert.equal(
    await paddingOf(line.locator('div')),
    await paddingOf(nest('Loaded').locator('a')),
    'indented like a child row',
  );
  assert.equal(await heightOf(line.locator('div')), await heightOf(nest('Loaded').locator('a')));
});

test('pending wins over the empty line', async () => {
  assert.equal(await nest('Both').getByText('No folders here').count(), 0);
  assert.equal(await nest('Both').getAttribute('aria-busy'), 'true');
});

test('a short failed message is one row high at 220px wide', async () => {
  assert.equal((await nav().boundingBox()).width, 220);
  assert.equal(
    await heightOf(nest('Partial').locator('li > div').last()),
    await heightOf(nest('Loaded').locator('a')),
  );
});

test('a long message wraps to two lines at most and stays inside the sidebar', async () => {
  const note = nest('Long').locator('li > div');
  const text = note.locator('span');
  const lineHeight = await text.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
  const box = await text.boundingBox();
  assert.ok(box.height <= lineHeight * 2 + 0.5, `${box.height}px for ${lineHeight}px lines`);
  const retry = await note.getByRole('button').boundingBox();
  const sidebar = await nav().boundingBox();
  assert.ok(retry.x + retry.width <= sidebar.x + sidebar.width, 'Retry is inside the sidebar');
  assert.ok(box.x + box.width <= retry.x, 'the message stops before Retry');
});
