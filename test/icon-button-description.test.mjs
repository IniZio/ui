import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IconButton } from '@iniz/ui';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// An unavailable icon button says why. 'description' is the tooltip text in place of the name and
// the button's description for assistive technology; the name stays the label. Without it nothing
// changes. The plain-HTML form writes the same with aria-describedby and a tooltip element.

const REASON = 'New comments can’t be added to this kind of file.';
const NAME = 'Add comment';

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const osScript = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { IconButton } from ${JSON.stringify(entry)};
const props = { label: ${JSON.stringify(NAME)}, icon: 'message-square-plus' };
const description = ${JSON.stringify(REASON)};
createRoot(document.getElementById('root')).render(
  h('div', null,
    h(IconButton, { ...props, id: 'on', description }),
    h(IconButton, { ...props, id: 'off', description, 'aria-disabled': true }),
    h(IconButton, { ...props, id: 'link', description, href: '#nowhere' }),
    h(IconButton, { ...props, id: 'link-off', description, href: '#nowhere', 'aria-disabled': true }),
    h(IconButton, { ...props, id: 'plain' }),
  ),
);`;

const PLAIN = `<button type="button" class="os-icon-button" data-size="md" id="html-off" aria-disabled="true"
  aria-label="${NAME}" aria-describedby="html-off-tip"><svg class="os-icon" aria-hidden="true" data-glyph="message-square-plus"><use href="#none"></use></svg></button>
<div id="html-off-tip" class="os-tooltip-popup" popover="manual" role="tooltip">${REASON}</div>`;

let browser;
let page;
let plain;
/** The name and description the browser computes for the first element the selector finds. */
const computed = async (p, selector) => {
  const cdp = await p.context().newCDPSession(p);
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const { nodes } = await cdp.send('Accessibility.getPartialAXTree', {
    nodeId,
    fetchRelatives: false,
  });
  await cdp.detach();
  const [node] = nodes;
  return { name: node.name?.value, description: node.description?.value };
};
// A closing tooltip stays visible through its exit, beside the one that opens on the next button.
const tooltip = (p) => p.locator('[role="tooltip"]:visible:not([data-closed])');

before(async () => {
  const script = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 600, height: 400 } });
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: script });
  await page.locator('#plain').waitFor();
  plain = await browser.newPage({ viewport: { width: 600, height: 400 } });
  await plain.setContent(withStyles('<html><body>' + PLAIN + '</body></html>', css));
  await plain.addScriptTag({ content: osScript });
});
after(() => browser?.close());

test('without description the markup is as before: no description, no extra element', () => {
  const markup = renderToStaticMarkup(
    h(IconButton, { label: NAME, icon: 'message-square-plus' }),
  ).replace(/ id="[^"]*"/, '');
  assert.doesNotMatch(markup, /aria-describedby/);
  assert.ok(
    markup.startsWith(
      '<button type="button" class="os-icon-button" aria-label="Add comment" data-size="md" data-base-ui-tooltip-trigger=""><svg ',
    ),
    markup,
  );
  assert.ok(markup.endsWith('</svg></button>'), markup);
  assert.equal(markup.match(/<(button|span|div)\b/g).length, 1);
});

test('without description the button has no description in the browser', async () => {
  assert.deepEqual(await computed(page, '#plain'), { name: NAME, description: undefined });
});

test('with description the name stays the label and the description is the reason', async () => {
  assert.deepEqual(await computed(page, '#on'), { name: NAME, description: REASON });
});

test('the description holder is in the document while no tooltip is open', async () => {
  assert.equal(await tooltip(page).count(), 0);
  const id = await page.locator('#on').getAttribute('aria-describedby');
  assert.ok(id, 'described by an element');
  assert.equal(await page.locator('[id="' + id + '"]').textContent(), REASON);
});

test('hover shows the reason as the tooltip, not the label', async () => {
  await page.mouse.move(0, 300);
  await page.locator('#on').hover();
  await tooltip(page).waitFor();
  assert.equal(await tooltip(page).textContent(), REASON);
  assert.deepEqual(await computed(page, '#on'), { name: NAME, description: REASON });
  await page.mouse.move(0, 300);
  await tooltip(page).waitFor({ state: 'hidden' });
});

test('keyboard focus shows the reason as the tooltip, not the label', async () => {
  await page.locator('#on').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.id), 'on');
  await tooltip(page).waitFor();
  assert.equal(await tooltip(page).textContent(), REASON);
});

test('an aria-disabled button takes focus by Tab, shows the tooltip and keeps name and description', async () => {
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.id), 'off');
  await tooltip(page).waitFor();
  assert.equal(await tooltip(page).textContent(), REASON);
  assert.deepEqual(await computed(page, '#off'), { name: NAME, description: REASON });
});

test('the link form has the same name, description and tooltip', async () => {
  assert.deepEqual(await computed(page, '#link'), { name: NAME, description: REASON });
  assert.deepEqual(await computed(page, '#link-off'), { name: NAME, description: REASON });
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.id), 'link');
  await tooltip(page).waitFor();
  assert.equal(await tooltip(page).textContent(), REASON);
});

test('the plain-HTML form has the same name and description, and shows the tooltip on focus', async () => {
  assert.deepEqual(await computed(plain, '#html-off'), { name: NAME, description: REASON });
  await plain.keyboard.press('Tab');
  assert.equal(await plain.evaluate(() => globalThis.document.activeElement.id), 'html-off');
  await tooltip(plain).waitFor();
  assert.equal(await tooltip(plain).textContent(), REASON);
});
