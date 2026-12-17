import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Avatar } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// The drawn letters, not their line box, sit on the centre of the square. Measured from pixels on a
// 2x screen with the package font, the avatar on whole pixels. H is the same above and below its middle.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fonts = dirname(fileURLToPath(import.meta.resolve('@iniz/ui/fonts.css')));
const font = await readFile(join(fonts, 'inter-latin-opsz-normal.woff2'));
const face =
  "@font-face{font-family:'Inter';font-weight:100 900;src:url(data:font/woff2;base64," +
  font.toString('base64') +
  ") format('woff2')}";
const LIMIT = { xs: 0.15, sm: 0.3, md: 0.15, lg: 0.15 };
const MARKS = [
  { label: 'initials', props: { name: 'Hana Hill' } },
  { label: 'a monogram', props: { name: 'Helper', kind: 'agent', monogram: 'HI' } },
];

let browser;
let page;
let bench;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 200, height: 120 },
    deviceScaleFactor: 2,
  });
  page = await context.newPage();
  bench = await context.newPage();
  await bench.setContent('<canvas></canvas>');
});
after(() => browser?.close());

const inkOffset = async (props, size) => {
  const markup = renderToStaticMarkup(h(Avatar, { ...props, size }));
  await page.setContent(
    withStyles(
      '<html><body style="margin:0;padding:20px">' + markup + '</body></html>',
      face + css,
    ),
  );
  await page.evaluate(() => globalThis.document.fonts.ready);
  const shot = await page.locator('.os-avatar').screenshot();
  return bench.evaluate(
    async ([data, dark]) => {
      const image = new globalThis.Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = globalThis.document.querySelector('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const pen = canvas.getContext('2d', { willReadFrequently: true });
      pen.drawImage(image, 0, 0);
      const { data: px, width, height } = pen.getImageData(0, 0, image.width, image.height);
      const light = (x, y) => px[(y * width + x) * 4 + 1];
      const [from, to] = [Math.round(height * 0.16), Math.round(height * 0.84)];
      const all = [];
      for (let y = from; y < to; y++) for (let x = from; x < to; x++) all.push(light(x, y));
      all.sort((a, b) => a - b);
      const ground = all[Math.floor(all.length * (dark ? 0.2 : 0.8))];
      let weight = 0;
      let sum = 0;
      for (let y = from; y < to; y++) {
        for (let x = from; x < to; x++) {
          const ink = Math.abs(light(x, y) - ground);
          if (ink < 40) continue;
          weight += ink;
          sum += ink * (y + 0.5);
        }
      }
      return (sum / weight - height / 2) / 2;
    },
    [shot.toString('base64'), props.monogram !== undefined],
  );
};

for (const { label, props } of MARKS) {
  for (const size of Object.keys(LIMIT)) {
    test(label + ' at ' + size + ' is drawn on the centre of the square', async () => {
      const dy = await inkOffset(props, size);
      assert.ok(
        Math.abs(dy) <= LIMIT[size],
        size + ' ink is ' + dy.toFixed(2) + 'px off the centre',
      );
    });
  }
}
