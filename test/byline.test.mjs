import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Byline } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 800, height: 400 } });
});
after(() => browser?.close());

const load = (props, width) =>
  page.setContent(
    withStyles(
      '<html><body><div id="host" style="width:' +
        width +
        'px">' +
        renderToStaticMarkup(h(Byline, props)) +
        '</div></body></html>',
      css,
    ),
  );

const reach = () =>
  page.evaluate(() => {
    const at = (selector) => {
      const el = globalThis.document.querySelector(selector);
      if (!el) return null;
      const range = globalThis.document.createRange();
      range.selectNodeContents(el);
      return {
        scroll: el.scrollWidth,
        client: el.clientWidth,
        box: el.getBoundingClientRect().width,
        text: range.getBoundingClientRect().width,
      };
    };
    return {
      name: at('.os-byline-name'),
      note: at('.os-byline-note'),
      mark: globalThis.document.querySelector('.os-avatar')?.getBoundingClientRect().width,
      line: globalThis.document.querySelector('.os-byline').getBoundingClientRect().width,
    };
  });

const words = () =>
  page
    .locator('.os-byline')
    .evaluate((el) =>
      [...el.querySelectorAll('.os-byline-name, .os-byline-note')]
        .map((part) => part.textContent)
        .join(''),
    );

const PROPS = { name: 'Staff member', note: 'Claude Code through the review queue' };

test('the line reads the name, then the note in round brackets', async () => {
  await load(PROPS, 800);
  assert.equal(await words(), 'Staff member (Claude Code through the review queue)');
});

test('no note, no brackets', async () => {
  await load({ name: 'Staff' }, 800);
  assert.equal(await words(), 'Staff');
  assert.equal(await page.locator('.os-byline-note').count(), 0);
});

test('avatar false draws no mark', async () => {
  await load({ ...PROPS, avatar: false }, 800);
  assert.equal(await page.locator('.os-avatar').count(), 0);
  assert.equal(await page.locator('.os-byline-name').count(), 1);
});

test('the mark is not announced twice', async () => {
  await load({ name: 'Staff', note: 'Claude Code' }, 800);
  const tree = await page.locator('.os-byline').ariaSnapshot();
  assert.equal(tree.includes('img'), false, tree);
  assert.match(tree, /Staff \(Claude Code\)/);
});

test('the avatar kind, size, hue and initials reach the mark', async () => {
  await load({ name: 'Staff', kind: 'agent', monogram: 'Cl', size: 'sm' }, 800);
  const mark = page.locator('.os-avatar');
  assert.equal(await mark.getAttribute('data-kind'), 'agent');
  assert.equal(await mark.getAttribute('data-size'), 'sm');
  await load({ name: 'Staff', hue: 'teal', initials: 'ST' }, 800);
  assert.equal(await page.locator('.os-avatar').getAttribute('data-hue'), 'teal');
  assert.equal(await page.locator('.os-avatar-letters').textContent(), 'ST');
});

test('the mark is 16px at xs and never shrinks', async () => {
  await load(PROPS, 800);
  assert.equal((await reach()).mark, 16);
  await load(PROPS, 24);
  assert.equal((await reach()).mark, 16);
});

test('a narrow line cuts the note first, then the name, and the line stays inside its box', async () => {
  await load(PROPS, 800);
  const whole = await reach();
  assert.equal(whole.note.scroll, whole.note.client);
  const natural = Math.ceil(whole.line);

  await load(PROPS, natural - 12);
  const noteCut = await reach();
  assert.equal(noteCut.name.scroll, noteCut.name.client, 'the name is whole while the note is cut');
  assert.ok(noteCut.name.box >= noteCut.name.text, 'the name has all the room its text needs');
  assert.ok(noteCut.note.scroll > noteCut.note.client, 'the note is cut');
  assert.ok(noteCut.line <= natural - 12 + 0.01);

  await load(PROPS, 60);
  const nameCut = await reach();
  assert.equal(nameCut.note.client, 0, 'the note is gone');
  assert.ok(nameCut.name.scroll > nameCut.name.client, 'the name is cut');
  assert.equal(nameCut.mark, 16);
  assert.ok(nameCut.line <= 60.01);
});

test('the sm mark and a line with no mark hold the same order in a narrow box', async () => {
  await load({ ...PROPS, size: 'sm' }, 60);
  const small = await reach();
  assert.equal(small.mark, 20);
  assert.equal(small.note.client, 0);
  assert.ok(small.line <= 60.01);

  await load({ ...PROPS, avatar: false }, 60);
  const bare = await reach();
  assert.equal(bare.note.client, 0);
  assert.ok(bare.name.scroll > bare.name.client);
  assert.ok(bare.line <= 60.01);
});
