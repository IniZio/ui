import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

const CHEVRON = '.os-split-view-toggle > svg';

let browser;
let html;
before(async () => {
  browser = await launch();
  html = await readFile(
    join(import.meta.dirname, '../src/components/SplitView/SplitView.html'),
    'utf8',
  );
});
after(() => browser?.close());

const duration = async (reducedMotion) => {
  const page = await open(browser, html, { width: 390, reducedMotion });
  return page
    .locator(CHEVRON)
    .first()
    .evaluate((el) => globalThis.getComputedStyle(el).transitionDuration);
};

test('the toggle chevron animates its turn when motion is allowed', async () => {
  assert.notEqual(await duration('no-preference'), '0s');
});

test('the toggle chevron does not turn under reduced motion', async () => {
  assert.equal(await duration('reduce'), '0s');
});
