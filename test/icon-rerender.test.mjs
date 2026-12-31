import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Icon } from '@iniz/ui';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A glyph is drawn once. A parent that renders again with the same props leaves the icon's markup
// alone: the svg and the nodes inside it stay, so a press that began on the glyph still ends on it
// and the click fires.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Button, Icon } from ${JSON.stringify(entry)};
window.clicks = 0;
let bump;
function Page() {
  const [n, setN] = useState(0);
  bump = () => setN((v) => v + 1);
  return h('div', { 'data-renders': n },
    h(Button, { id: 'send', onClick: () => { window.clicks += 1; } }, h(Icon, { name: 'arrow-up' }), 'Send'),
  );
}
window.rerender = () => flushSync(() => bump());
createRoot(document.getElementById('root')).render(h(Page));`;

test('an icon hands React the same markup object on every render', () => {
  const first = Icon({ name: 'arrow-up' }).props.dangerouslySetInnerHTML;
  const again = Icon({ name: 'arrow-up' }).props.dangerouslySetInnerHTML;
  assert.equal(again, first);
  assert.notEqual(Icon({ name: 'play' }).props.dangerouslySetInnerHTML, first);
});

let browser;
let page;
before(async () => {
  const script = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 600, height: 400 } });
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: script });
  await page.locator('#send').waitFor();
});
after(() => browser?.close());

test('a render with unchanged props keeps the icon and the nodes inside it', async () => {
  const kept = await page.evaluate(() => {
    const svg = globalThis.document.querySelector('#send svg');
    const inner = svg.firstElementChild;
    globalThis.rerender();
    return {
      svg: globalThis.document.querySelector('#send svg') === svg,
      inner: svg.firstElementChild === inner && inner.isConnected,
    };
  });
  assert.deepEqual(kept, { svg: true, inner: true });
});

test('a render between mousedown and mouseup on the glyph still clicks', async () => {
  const before = await page.evaluate(() => globalThis.clicks);
  const box = await page.locator('#send svg').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.evaluate(() => globalThis.rerender());
  await page.mouse.up();
  assert.equal((await page.evaluate(() => globalThis.clicks)) - before, 1);
});
