import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

const PARTS = [
  'Button',
  'Tabs',
  'Menu',
  'Input',
  'Select',
  'Textarea',
  'Switch',
  'Checkbox',
  'Sidebar',
  'Tree',
  'Table',
  'List',
  'Disclosure',
];

const KINDS = {
  button: '.os-button, .os-icon-button',
  link: 'a.os-list-row, .os-sidebar-link',
  field: '.os-input, .os-select-control, .os-textarea',
  switch: '.os-switch, .os-switch-input',
  checkbox: '.os-checkbox, .os-checkbox-input',
  tab: '.os-tabs-tab',
  'menu item': '.os-menu-item',
  row: '.os-table tr[data-interactive], .os-tree-item',
  summary: '.os-disclosure summary',
};

let browser;
let page;
before(async () => {
  browser = await launch();
  const body = (
    await Promise.all(
      PARTS.map((name) =>
        readFile(join(import.meta.dirname, '../src/components', name, name + '.html'), 'utf8'),
      ),
    )
  ).join('');
  page = await open(browser, body, { width: 390, touch: true });
});
after(() => browser?.close());

const read = (selector) =>
  page.evaluate((sel) => {
    const els = [...globalThis.document.querySelectorAll(sel)];
    return {
      count: els.length,
      touchAction: [...new Set(els.map((el) => globalThis.getComputedStyle(el).touchAction))],
      highlight: [
        ...new Set(els.map((el) => globalThis.getComputedStyle(el).webkitTapHighlightColor)),
      ],
    };
  }, selector);

for (const [kind, selector] of Object.entries(KINDS)) {
  test(`a ${kind} stops double-tap zoom and sets no tap highlight`, async () => {
    const got = await read(selector);
    assert.ok(got.count > 0, `the fixtures hold no ${kind}`);
    assert.deepEqual(got.touchAction, ['manipulation']);
    assert.deepEqual(got.highlight, ['rgba(0, 0, 0, 0)']);
  });
}
