import { chromium } from '@playwright/test';
import react from '@vitejs/plugin-react';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { after, before, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = join(root, 'node_modules/.cache/eject-scope');
const BIN = process.env.INIZ_UI_BIN ?? join(root, 'bin/iniz-ui.mjs');

/** Bundles the ejected Button and the package's Button side by side, as a product's bundler would. */
async function bundle() {
  const virtual = '\0scope-entry';
  const copy = join(dir, 'src/ui/Button/Button.tsx');
  const out = await build({
    root: dir,
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      react(),
      {
        name: 'scope-entry',
        resolveId: (source) => (source.endsWith('scope-entry') ? virtual : null),
        load: (source) =>
          source === virtual
            ? `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Button as Package } from '@iniz/ui';
import { Button as Copy } from ${JSON.stringify(copy)};
createRoot(document.getElementById('root')).render(
  h('div', null, h(Copy, { id: 'copy', shortcut: ['K'] }, 'Copy'), ' ', h(Package, { id: 'package', shortcut: ['K'] }, 'Package')),
);`
            : null,
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'scope-entry', formats: ['iife'], name: 'Scope', fileName: 'scope' },
    },
  });
  const files = [out].flat()[0].output;
  return {
    js: files.find((f) => f.fileName.endsWith('.js')).code,
    css: files
      .filter((f) => f.fileName.endsWith('.css'))
      .map((f) => f.source)
      .join('\n'),
  };
}

let browser;
let page;
before(async () => {
  await rm(dir, { recursive: true, force: true });
  await mkdir(join(dir, 'node_modules/@iniz'), { recursive: true });
  await writeFile(join(dir, 'package.json'), '{"name":"product","private":true}\n');
  await symlink(root, join(dir, 'node_modules/@iniz/ui'));
  const eject = spawnSync(process.execPath, [BIN, 'eject', 'Button'], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, INIZ_UI_CACHE: join(dir, '.cache') },
  });
  assert.equal(eject.status, 0, eject.stdout + eject.stderr);
  const { js, css } = await bundle();
  const os = await readFile(join(root, 'dist/os.css'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
  await page.setContent(
    `<html data-scheme="light"><head><style>${os}</style><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`,
  );
  await page.waitForSelector('#copy');
});
after(async () => {
  await browser?.close();
  await rm(dir, { recursive: true, force: true });
});

const focusRing = (id) =>
  page.evaluate((selector) => {
    const style = globalThis.getComputedStyle(globalThis.document.querySelector(selector));
    return [style.outlineStyle, style.outlineWidth, style.outlineOffset, style.outlineColor];
  }, id);

test('an ejected Button keeps the package element defaults in a page with no reset', async () => {
  const sizing = await page.evaluate(() =>
    ['#copy', '#package'].flatMap((id) => {
      const keys = globalThis.document.querySelector(id + ' > span[aria-hidden]');
      return [
        globalThis.getComputedStyle(globalThis.document.querySelector(id), '::after').boxSizing,
        globalThis.getComputedStyle(keys).boxSizing,
      ];
    }),
  );
  assert.deepEqual(sizing, ['border-box', 'border-box', 'border-box', 'border-box']);

  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.id), 'copy');
  const copyRing = await focusRing('#copy');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.id), 'package');
  const packageRing = await focusRing('#package');
  assert.deepEqual(copyRing.slice(0, 3), ['solid', '2px', '2px']);
  assert.deepEqual(copyRing, packageRing);
});
