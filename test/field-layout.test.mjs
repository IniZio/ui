import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const field = (id) =>
  `<div class="os-field"><label class="os-field-label" for="${id}">Name</label><input class="os-input" data-size="md" id="${id}" value="Fix"><p class="os-field-help">Shown in the run summary.</p></div>`;
const group = (id) =>
  `<fieldset class="os-field" data-group=""><legend class="os-field-label">Notify when</legend><div class="os-field-group"><label class="os-checkbox"><input type="checkbox" class="os-checkbox-input">A run fails</label></div><p class="os-field-help" id="${id}">Sent to the address on your account.</p></fieldset>`;
const html = `<html data-scheme="light"><body style="margin:0">
<div id="wide" style="width:600px">${field('a')}${group('ag')}</div>
<div id="narrow" style="width:280px">${field('b')}${group('bg')}</div>
<div id="centred" style="display:flex;flex-direction:column;align-items:center;width:640px">${field('c')}${group('cg')}</div>
</body></html>`;

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await page.setContent(withStyles(html, css));
});
after(() => browser?.close());

const boxes = (host, kind) =>
  page
    .locator(`#${host} .os-field${kind === 'group' ? '[data-group]' : ':not([data-group])'}`)
    .evaluate((root) => {
      const rect = (el) => el.getBoundingClientRect();
      const label = rect(root.querySelector('.os-field-label'));
      const control = rect(root.querySelector('.os-input, .os-field-group'));
      const help = rect(root.querySelector('.os-field-help'));
      return {
        label: { left: label.left, right: label.right, bottom: label.bottom, width: label.width },
        control: { left: control.left, top: control.top, width: control.width },
        help: { left: help.left },
      };
    });

for (const kind of ['field', 'group']) {
  test(`${kind}: in a centred flex column the field takes the parent's width and keeps the label beside the control`, async () => {
    const b = await boxes('centred', kind);
    assert.equal(Math.round(b.label.width), 96);
    assert.equal(Math.round(b.control.left - b.label.right), 12);
    assert.equal(Math.round(b.control.left + b.control.width), 640);
  });

  test(`${kind}: a wide container puts a 96px label beside the control, 12px apart`, async () => {
    const b = await boxes('wide', kind);
    assert.equal(Math.round(b.label.width), 96);
    assert.equal(Math.round(b.control.left - b.label.right), 12);
    assert.equal(Math.round(b.help.left), Math.round(b.control.left));
  });

  test(`${kind}: a narrow container stacks the label over the control, outside any dialog`, async () => {
    const b = await boxes('narrow', kind);
    assert.ok(b.control.top >= b.label.bottom, 'control sits under the label');
    assert.equal(Math.round(b.control.left), Math.round(b.label.left));
    assert.equal(Math.round(b.control.width), 280);
    assert.equal(Math.round(b.help.left), Math.round(b.control.left));
  });
}
