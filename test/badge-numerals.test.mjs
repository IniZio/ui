import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

let browser;
let page;
before(async () => {
  browser = await launch();
  const html = await readFile(
    join(import.meta.dirname, '../src/components/Badge/Badge.html'),
    'utf8',
  );
  page = await open(browser, html);
});
after(() => browser?.close());

test('every badge sets its figures tabular, so counts line up', async () => {
  const seen = await page.evaluate(() => {
    const badges = [...globalThis.document.querySelectorAll('.os-badge')];
    return {
      count: badges.length,
      figures: [...new Set(badges.map((el) => globalThis.getComputedStyle(el).fontVariantNumeric))],
    };
  });
  assert.ok(seen.count > 0, 'the fixture holds no badge');
  assert.deepEqual(seen.figures, ['tabular-nums']);
});
