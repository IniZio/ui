import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

/* global document -- read inside page.evaluate */

// A toast stack the server pushes into the page after load, as an htmx swap does, shows by itself.
// Each toast gets its own full time from when it arrives, whether its stack is new or already open.
// Nothing here loads htmx: the page inserts markup the way any swap would.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

const TIMEOUT = 1000;

const toast = (text, { id = '', action = '' } = {}) =>
  '<div class="os-toast" role="status" data-tone="ok"' +
  (id ? ' id="' + id + '"' : '') +
  '><p class="os-toast-text">' +
  text +
  '</p>' +
  (action ? '<button type="button" class="os-toast-action">' + action + '</button>' : '') +
  '<button type="button" class="os-toast-close" aria-label="Dismiss ' +
  text +
  '">x</button></div>';

const stack = (...toasts) =>
  '<section id="notes" class="os-toast-viewport" popover="manual" aria-label="Notifications" data-timeout="' +
  TIMEOUT +
  '" data-autoshow>' +
  toasts.join('') +
  '</section>';

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

async function open(body = '') {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  page.setDefaultTimeout(5000);
  await page.setContent(
    withStyles(
      '<html><body><button type="button" id="save">Save</button>' + body + '</body></html>',
      css,
    ),
  );
  await page.addScriptTag({ content: script });
  return page;
}

/** The toasts a person sees: those not hidden in a stack that is open. */
const shown = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.os-toast-viewport:popover-open .os-toast:not([hidden])')].map(
      (t) => t.querySelector('.os-toast-text').textContent,
    ),
  );

const insert = (page, html) =>
  page.evaluate((h) => document.body.insertAdjacentHTML('beforeend', h), html);

const replace = (page, selector, html) =>
  page.evaluate(([s, h]) => (document.querySelector(s).outerHTML = h), [selector, html]);

const stackOpen = (page) =>
  page.evaluate(() => document.querySelector('#notes')?.matches(':popover-open') ?? false);

const pause = (page, ms) => page.waitForTimeout(ms);

test('a stack inserted after load shows its toast, then hides when its time ends', async () => {
  const page = await open();
  try {
    await insert(page, stack(toast('Saved')));
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    assert.deepEqual(await shown(page), ['Saved']);
    await pause(page, TIMEOUT + 600);
    assert.equal(await stackOpen(page), false);
  } finally {
    await page.close();
  }
});

test('a stack that is present at load without data-autoshow stays hidden', async () => {
  const page = await open(stack(toast('Saved')).replace(' data-autoshow', ''));
  try {
    await pause(page, 200);
    assert.equal(await stackOpen(page), false);
  } finally {
    await page.close();
  }
});

test('a stack with data-autoshow written in the page shows at load', async () => {
  const page = await open(stack(toast('Signed in')));
  try {
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    assert.deepEqual(await shown(page), ['Signed in']);
  } finally {
    await page.close();
  }
});

test('a stack replaced by a new one with the same id shows the new toast for its full time', async () => {
  const page = await open();
  try {
    await insert(page, stack(toast('First')));
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    await pause(page, TIMEOUT / 2);
    await replace(page, '#notes', stack(toast('Second')));
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    assert.deepEqual(await shown(page), ['Second']);
    await pause(page, TIMEOUT * 0.8);
    assert.deepEqual(await shown(page), ['Second'], 'the time starts from the insert');
    await pause(page, TIMEOUT * 0.2 + 600);
    assert.equal(await stackOpen(page), false);
  } finally {
    await page.close();
  }
});

test('a toast replaced by a new one with the same id shows for its full time', async () => {
  const page = await open();
  try {
    await insert(page, stack(toast('First', { id: 'toast' })));
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    await pause(page, TIMEOUT / 2);
    await replace(page, '#toast', toast('Second', { id: 'toast' }));
    assert.deepEqual(await shown(page), ['Second']);
    await pause(page, TIMEOUT * 0.8);
    assert.deepEqual(await shown(page), ['Second'], 'the time starts from the insert');
    await pause(page, TIMEOUT * 0.2 + 600);
    assert.equal(await stackOpen(page), false);
  } finally {
    await page.close();
  }
});

test('a toast added to an open stack shows and gets its own full time', async () => {
  const page = await open();
  try {
    await insert(page, stack(toast('First')));
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    await pause(page, TIMEOUT / 2);
    await page.evaluate(
      (h) => document.querySelector('#notes').insertAdjacentHTML('beforeend', h),
      toast('Second'),
    );
    assert.deepEqual(await shown(page), ['First', 'Second']);
    await pause(page, TIMEOUT * 0.5 + 200);
    assert.deepEqual(await shown(page), ['Second'], 'the first toast ends on its own time');
    await pause(page, TIMEOUT * 0.5 + 600);
    assert.equal(await stackOpen(page), false);
    await page.evaluate(
      (h) => document.querySelector('#notes').insertAdjacentHTML('beforeend', h),
      toast('Third'),
    );
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    assert.deepEqual(
      await shown(page),
      ['Third'],
      'closed toasts of a pushed stack do not come back',
    );
  } finally {
    await page.close();
  }
});

test('a toast with an Undo button stays its time, and Undo works by keyboard with no htmx', async () => {
  const page = await open();
  try {
    await page.evaluate(() => {
      document.addEventListener('click', (event) => {
        if (event.target.closest('.os-toast-action')) document.body.dataset.undone = 'yes';
      });
    });
    await insert(page, stack(toast('Archived', { action: 'Undo' })));
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    await pause(page, TIMEOUT * 0.7);
    assert.deepEqual(await shown(page), ['Archived'], 'the action does not end the toast early');
    await pause(page, TIMEOUT * 0.3 + 600);
    assert.equal(await stackOpen(page), false, 'the action does not keep the toast past its time');

    await replace(page, '#notes', stack(toast('Archived again', { action: 'Undo' })));
    await page.waitForFunction(() => document.querySelector('#notes').matches(':popover-open'));
    await page.focus('#save');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Undo');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.body.dataset.undone), 'yes');
    assert.deepEqual(await shown(page), [], 'Undo closes its toast');
  } finally {
    await page.close();
  }
});
