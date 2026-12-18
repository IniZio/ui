import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { bundle } from './support/react-page.mjs';
import { launch } from './support/styled-page.mjs';

const dir = resolve(import.meta.dirname, '../src/components/Button');
const fixture = await readFile(join(dir, 'Button.html'), 'utf8');
const script = await bundle(`
  import { createElement as h } from 'react';
  import { createRoot } from 'react-dom/client';
  import { flushSync } from 'react-dom';
  import meta, { AllVariants } from ${JSON.stringify(join(dir, 'Button.stories.tsx'))};
  const root = createRoot(document.getElementById('root'));
  flushSync(() => root.render(AllVariants.render(meta.args)));
`);

/**
 * The child nodes of every element that holds text, in document order. Each text node keeps its own
 * entry, so a label split over two text nodes reads differently from the same label in one: Chrome
 * rounds each run's width on its own, and a max-content column then moves by a fraction of a pixel.
 * Whitespace with a line break is the fixture's source formatting and is left out.
 */
const textRuns = (page, selector) =>
  page.locator(selector).evaluate((root) =>
    [...root.querySelectorAll('*')].flatMap((el) => {
      const nodes = [...el.childNodes];
      if (!nodes.some((n) => n.nodeType === 3 && n.data.trim() !== '')) return [];
      return [
        nodes.flatMap((n) => {
          if (n.nodeType === 1) return [n.nodeName.toLowerCase()];
          if (n.nodeType === 3 && !/^\s*\n\s*$/.test(n.data)) return [n.data];
          return [];
        }),
      ];
    }),
  );

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

test('the Button story holds its text in the same text nodes as Button.html', async () => {
  const page = await browser.newPage();
  await page.setContent('<div id="root"></div><div id="fixture">' + fixture + '</div>');
  await page.addScriptTag({ content: script });
  const story = await textRuns(page, '#root');
  assert.ok(story.length > 0, 'the story rendered');
  assert.deepEqual(story, await textRuns(page, '#fixture'));
});
