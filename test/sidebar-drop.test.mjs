import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { RECORD, centre, drag, over, recorded } from './support/row-drag.mjs';
import { withStyles } from './support/styled-html.mjs';

/* global document, getComputedStyle, location, MutationObserver, DragEvent -- read inside page.evaluate */

// A Sidebar link takes what is dragged over it, such as rows dragged onto a folder, with the ring and
// fill a table row has. The tests drag a chip with the real mouse and read back what the page's own
// handlers saw. Plain HTML marked data-drop does the same through two events.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MenuItem, Sidebar } from ${JSON.stringify(entry)};
const config = globalThis.config;
const rec = globalThis.rec;
const drop = (name, takes = true) => ({
  accepts(types) {
    rec.accepts.push(name);
    return takes && types.includes('application/x-files');
  },
  onDrop(data) {
    rec.drops.push({ name, files: data.getData('application/x-files'), text: data.getData('text/plain') });
  },
});
const folder = (label, extra) => ({ label, href: '#' + label.toLowerCase().replaceAll(' ', '-'), icon: 'folder', ...extra });
function Tree() {
  const [held, setHeld] = useState(false);
  const [brief, setBrief] = useState(false);
  const controlled = (label, open, set) =>
    folder(label, {
      drop: drop(label),
      expanded: open,
      onExpandedChange: (next) => {
        rec.expanded.push([label, next]);
        set(next);
      },
      links: [folder(label + ' child')],
    });
  return h(Sidebar, {
    label: 'Folders',
    rail: config.rail === true,
    groups: [{ links: [
      folder('Inbox', { icon: 'inbox' }),
      folder('Folder A', { drop: drop('Folder A') }),
      folder('Folder B', { drop: drop('Folder B'), onDragOver: () => rec.page.push('over B'), onDrop: () => rec.page.push('drop B') }),
      folder('Locked', { drop: drop('Locked', false) }),
      folder('Current', { current: true, drop: drop('Current') }),
      folder('Plain link', { onDragOver: (event) => { event.preventDefault(); rec.page.push('over plain'); }, onDrop: () => rec.page.push('drop plain') }),
      folder('Menu folder', { drop: drop('Menu folder'), menu: [h(MenuItem, { key: 'open' }, 'Open')] }),
      folder('Atlas', {
        drop: drop('Atlas'),
        defaultExpanded: true,
        links: [folder('Atlas docs', { drop: drop('Atlas docs') }), folder('Atlas plain')],
      }),
      folder('Projects', { drop: drop('Projects'), defaultExpanded: false, links: [folder('Projects child', { drop: drop('Projects child') })] }),
      controlled('Held', held, setHeld),
      controlled('Brief', brief, setBrief),
    ] }],
  });
}
createRoot(document.getElementById('root')).render(
  h('div', { style: { width: 240, height: 640 } },
    h('div', {
      id: 'chip',
      draggable: true,
      style: { height: 32, margin: '0 0 8px 8px' },
      onDragStart: (event) => {
        event.dataTransfer.setData('application/x-files', JSON.stringify(['a.txt']));
        event.dataTransfer.setData('text/plain', 'a.txt');
        event.dataTransfer.effectAllowed = config.effect ?? 'move';
      },
    }, 'Drag me'),
    h(Tree),
  ),
);`;

const PLAIN = `<nav class="os-sidebar" aria-label="Plain" data-full="" style="width: 240px">
<div id="chip" draggable="true" style="height: 32px">Drag me</div>
<div class="os-sidebar-groups"><div class="os-sidebar-group"><ul class="os-sidebar-list">
<li><a class="os-sidebar-link" href="#inbox"><span class="os-sidebar-text">Inbox</span></a></li>
<li><a class="os-sidebar-link" href="#folder-a" data-drop=""><span class="os-sidebar-text">Folder A</span></a></li>
<li><a class="os-sidebar-link" href="#locked" data-drop=""><span class="os-sidebar-text">Locked</span></a></li>
<li class="os-sidebar-branch"><a class="os-sidebar-link" href="#projects" data-drop=""><span class="os-sidebar-text">Projects</span></a><button type="button" class="os-sidebar-disclosure" aria-label="Links under Projects" aria-expanded="false" aria-controls="nest"><svg class="os-icon" aria-hidden="true" data-glyph="chevron-down"><use href="#none"></use></svg></button><ul class="os-sidebar-nest" id="nest" hidden><li><a class="os-sidebar-link" href="#child" data-drop=""><span class="os-sidebar-text">Child</span></a></li></ul></li>
</ul></div></div></nav>`;

let browser;
let script;
let behaviour;
before(async () => {
  script = await bundle(SOURCE);
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const HEAD = '<style>body { margin: 0 } #chip { background: #ddd }</style>';

async function open(body, { width = 1000, reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 700 }, reducedMotion });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.setContent(
    withStyles('<html><head>' + HEAD + '</head><body>' + body + '</body></html>', css),
  );
  await page.addScriptTag({ content: RECORD });
  await page.evaluate(() => {
    globalThis.rec.expanded = [];
    globalThis.rec.page = [];
  });
  return page;
}

async function openReact(config = {}, options) {
  const page = await open('<div id="root"></div>', options);
  await page.addScriptTag({ content: 'globalThis.config = ' + JSON.stringify(config) });
  await page.addScriptTag({ content: script });
  await page.getByRole('navigation').waitFor();
  return page;
}

const link = (page, name) => page.getByRole('link', { name, exact: true });
const chip = (page) => page.locator('#chip');
const marked = (page) =>
  page.$$eval('[data-drop-target]', (all) => all.map((one) => one.textContent.trim()));
const expanded = (page, label) =>
  page.getByRole('button', { name: 'Links under ' + label }).getAttribute('aria-expanded');

/** Presses the chip and holds the mouse over the target, after the browser has sent a dragover on it. */
async function hold(page, target) {
  const to = await centre(target);
  if ((await page.evaluate(() => globalThis.rec.starts.length)) === 0) {
    await drag(page, await centre(chip(page)), to);
  }
  await over(page, to);
}
const settle = (element) =>
  element.evaluate((one) =>
    Promise.all(one.getAnimations().map((animation) => animation.finished)),
  );
const look = (element) =>
  element.evaluate((one) => {
    const style = getComputedStyle(one);
    return {
      outline: style.outlineStyle,
      width: style.outlineWidth,
      offset: style.outlineOffset,
      colour: style.outlineColor,
      fill: style.backgroundColor,
    };
  });
/** What the ring and fill of a row that takes a drop are: --os-focus and --os-selected, as a table row's are. */
const taken = (page) =>
  page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.cssText = 'background-color: var(--os-selected); outline-color: var(--os-focus)';
    document.querySelector('nav').append(probe);
    const style = getComputedStyle(probe);
    const tokens = { colour: style.outlineColor, fill: style.backgroundColor };
    probe.remove();
    return { outline: 'solid', width: '2px', offset: '-2px', ...tokens };
  });

describe('React Sidebar with drop', () => {
  let page;
  after(() => page?.context().close());

  test('(a) a link that accepts is marked with the ring and fill of a row that takes a drop', async () => {
    page = await openReact();
    await hold(page, link(page, 'Folder A'));
    assert.deepEqual(await marked(page), ['Folder A']);
    const got = await recorded(page);
    assert.equal(got.overs.at(-1).prevented, true);
    assert.equal(got.overs.at(-1).effect, 'move');
    await settle(link(page, 'Folder A'));
    assert.deepEqual(await look(link(page, 'Folder A')), await taken(page));
    await page.mouse.up();
    await page.context().close();

    page = await openReact({ effect: 'copy' });
    await hold(page, link(page, 'Folder A'));
    assert.equal((await recorded(page)).overs.at(-1).effect, 'copy');
    await page.mouse.up();
    await page.context().close();

    page = await openReact();
    const current = link(page, 'Current');
    const rest = await look(current);
    assert.notEqual(rest.fill, (await taken(page)).fill);
    await hold(page, current);
    await settle(current);
    assert.deepEqual(await look(current), await taken(page), 'the current fill showed through');
    await page.mouse.up();
    await page.context().close();

    page = await openReact();
    const folder = link(page, 'Folder B');
    await page.mouse.move(...Object.values(await centre(folder)));
    await folder.evaluate((one) => one.setAttribute('data-drop-target', ''));
    await settle(folder);
    assert.deepEqual(await look(folder), await taken(page), 'the hover fill showed through');
    await page.mouse.down();
    await settle(folder);
    assert.deepEqual(await look(folder), await taken(page), 'the pressed fill showed through');
    await page.mouse.up();
  });

  test('(b) a link that refuses is left alone, and a page handler can still take the drag', async () => {
    page = await openReact();
    await hold(page, link(page, 'Locked'));
    assert.deepEqual(await marked(page), []);
    let got = await recorded(page);
    assert.ok(got.accepts.includes('Locked'));
    assert.equal(got.overs.at(-1).prevented, false);
    const refused = got.overs.at(-1).effect;
    await hold(page, link(page, 'Inbox'));
    assert.equal(
      (await recorded(page)).overs.at(-1).effect,
      refused,
      'the drop effect was changed',
    );
    await page.mouse.up();
    await page.context().close();

    page = await openReact();
    await page.evaluate(() =>
      document.querySelector('nav').addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }),
    );
    await hold(page, link(page, 'Locked'));
    got = await recorded(page);
    assert.equal(got.overs.at(-1).prevented, true);
    assert.equal(got.overs.at(-1).effect, 'copy');
    assert.deepEqual(await marked(page), []);
    await page.mouse.up();
  });

  test('(c) leaving, dropping and dragend each clear the mark, and it is never on two rows', async () => {
    page = await openReact();
    await hold(page, link(page, 'Folder A'));
    assert.deepEqual(await marked(page), ['Folder A']);
    await hold(page, link(page, 'Folder B'));
    assert.deepEqual(await marked(page), ['Folder B']);
    await page.mouse.move(900, 650, { steps: 4 });
    await page.waitForFunction(() => !document.querySelector('[data-drop-target]'));

    await hold(page, link(page, 'Folder A'));
    assert.deepEqual(await marked(page), ['Folder A']);
    await page.evaluate(() =>
      document.getElementById('chip').dispatchEvent(new DragEvent('dragend', { bubbles: true })),
    );
    assert.deepEqual(await marked(page), [], 'dragend left the mark');

    await hold(page, link(page, 'Folder A'));
    await page.mouse.up();
    assert.deepEqual(await marked(page), [], 'the drop left the mark');
  });

  test('(d) a drop on a link that accepts calls onDrop once with the data, and does not follow the link', async () => {
    page = await openReact();
    await hold(page, link(page, 'Folder A'));
    await page.mouse.up();
    const got = await recorded(page);
    assert.deepEqual(got.drops, [{ name: 'Folder A', files: '["a.txt"]', text: 'a.txt' }]);
    assert.equal(await page.evaluate(() => location.hash), '');
    await page.context().close();

    page = await openReact();
    await hold(page, link(page, 'Locked'));
    await page.mouse.up();
    assert.deepEqual((await recorded(page)).drops, []);
  });

  test('(e) a branch is marked on its own row only, and a drag held over it opens it once', async () => {
    page = await openReact();
    await hold(page, link(page, 'Atlas'));
    assert.deepEqual(await marked(page), ['Atlas']);
    await hold(page, link(page, 'Atlas docs'));
    assert.deepEqual(await marked(page), ['Atlas docs']);
    await hold(page, link(page, 'Atlas plain'));
    assert.deepEqual(await marked(page), []);
    assert.equal((await recorded(page)).overs.at(-1).prevented, false);
    await hold(page, link(page, 'Atlas docs'));
    await page.mouse.up();
    assert.deepEqual(
      (await recorded(page)).drops.map((one) => one.name),
      ['Atlas docs'],
    );
    await page.context().close();

    page = await openReact();
    assert.equal(await expanded(page, 'Projects'), 'false');
    await hold(page, link(page, 'Projects'));
    await page.waitForTimeout(300);
    assert.equal(await expanded(page, 'Projects'), 'false', 'opened before it was held');
    await page.waitForFunction(
      () => document.querySelector('[aria-label="Links under Projects"]').ariaExpanded === 'true',
    );
    assert.deepEqual(await marked(page), ['Projects']);
    await page.waitForTimeout(800);
    assert.equal(await expanded(page, 'Projects'), 'true', 'it closed again');
    await page.mouse.up();
    await page.context().close();

    page = await openReact();
    await hold(page, link(page, 'Held'));
    await page.waitForFunction(() => globalThis.rec.expanded.length > 0);
    await page.waitForTimeout(800);
    assert.deepEqual((await recorded(page)).expanded, [['Held', true]]);
    assert.equal(await expanded(page, 'Held'), 'true');
    await page.mouse.up();
    await page.context().close();

    page = await openReact();
    await hold(page, link(page, 'Brief'));
    await page.waitForTimeout(250);
    await page.mouse.move(900, 650, { steps: 4 });
    await page.waitForTimeout(900);
    assert.deepEqual((await recorded(page)).expanded, []);
    assert.equal(await expanded(page, 'Brief'), 'false');
    await hold(page, link(page, 'Brief'));
    await page.waitForFunction(() => globalThis.rec.expanded.length > 0);
    assert.deepEqual((await recorded(page)).expanded, [['Brief', true]]);
    await page.mouse.up();
  });

  test('(e) a drag opens a closed branch under reduced motion too', async () => {
    page = await openReact({}, { reducedMotion: 'reduce' });
    await hold(page, link(page, 'Held'));
    await page.waitForFunction(() => globalThis.rec.expanded.length > 0);
    assert.deepEqual((await recorded(page)).expanded, [['Held', true]]);
    await page.mouse.up();
  });

  test('(f) the chevron and the more button are inside the row', async () => {
    page = await openReact();
    const atlas = link(page, 'Atlas');
    await hold(page, atlas);
    await page.evaluate(() => {
      globalThis.cleared = 0;
      new MutationObserver((records) => {
        for (const one of records)
          if (!one.target.hasAttribute('data-drop-target')) globalThis.cleared += 1;
      }).observe(document.querySelector('a[href="#atlas"]'), {
        attributeFilter: ['data-drop-target'],
      });
    });
    await over(page, await centre(page.getByRole('button', { name: 'Links under Atlas' })));
    assert.deepEqual(await marked(page), ['Atlas']);
    await over(page, await centre(atlas));
    await over(page, await centre(page.getByRole('button', { name: 'Links under Atlas' })));
    assert.equal(
      await page.evaluate(() => globalThis.cleared),
      0,
      'the mark flickered between link and chevron',
    );

    const menu = link(page, 'Menu folder');
    await over(page, await centre(page.getByRole('button', { name: 'Actions for Menu folder' })));
    assert.deepEqual(await marked(page), ['Menu folder']);
    await settle(menu);
    assert.deepEqual(await look(menu), await taken(page), 'the hover fill showed through');
    await page.mouse.up();
    assert.deepEqual(
      (await recorded(page)).drops.map((one) => one.name),
      ['Menu folder'],
    );
  });

  test('(g) the rail takes the drop the same way', async () => {
    page = await openReact({ rail: true });
    await hold(page, link(page, 'Folder A'));
    assert.deepEqual(await marked(page), ['Folder A']);
    await settle(link(page, 'Folder A'));
    assert.deepEqual(await look(link(page, 'Folder A')), await taken(page));
    await hold(page, link(page, 'Atlas'));
    assert.deepEqual(await marked(page), ['Atlas']);
    await page.mouse.up();
    assert.deepEqual(
      (await recorded(page)).drops.map((one) => one.name),
      ['Atlas'],
    );
  });

  test('(h) a link without a drop is as it was, and its own drag handlers still run', async () => {
    page = await openReact();
    await hold(page, link(page, 'Plain link'));
    assert.deepEqual(await marked(page), []);
    assert.equal((await look(link(page, 'Plain link'))).outline, 'none');
    await page.mouse.up();
    let got = await recorded(page);
    assert.ok(got.page.includes('over plain'));
    assert.ok(got.page.includes('drop plain'));
    assert.deepEqual(got.drops, []);
    assert.equal(await page.locator('[data-drop]').count(), 0);
    await page.context().close();

    page = await openReact();
    await hold(page, link(page, 'Folder B'));
    assert.deepEqual(await marked(page), ['Folder B']);
    await page.mouse.up();
    got = await recorded(page);
    assert.ok(got.page.includes('over B'));
    assert.ok(got.page.includes('drop B'));
    assert.deepEqual(
      got.drops.map((one) => one.name),
      ['Folder B'],
    );
  });
});

describe('plain HTML sidebar with drop', () => {
  test('(i) a link marked data-drop takes a drop through os-drop-accepts and os-drop', async () => {
    const page = await open(PLAIN);
    await page.addScriptTag({ content: behaviour });
    await page.evaluate(() => {
      const nav = document.querySelector('nav');
      nav.addEventListener('os-drop-accepts', (event) => {
        globalThis.rec.accepts.push([event.target.textContent, ...event.detail.types]);
        if (['Folder A', 'Projects'].includes(event.target.textContent)) event.preventDefault();
      });
      nav.addEventListener('os-drop', (event) =>
        globalThis.rec.drops.push({
          name: event.target.textContent,
          files: event.detail.data.getData('application/x-files'),
        }),
      );
      document.getElementById('chip').addEventListener('dragstart', (event) => {
        event.dataTransfer.setData('application/x-files', '["a.txt"]');
        event.dataTransfer.effectAllowed = 'move';
      });
    });
    await hold(page, link(page, 'Folder A'));
    assert.deepEqual(await marked(page), ['Folder A']);
    assert.equal((await recorded(page)).overs.at(-1).prevented, true);
    await hold(page, link(page, 'Locked'));
    assert.deepEqual(await marked(page), []);
    assert.equal((await recorded(page)).overs.at(-1).prevented, false);
    await hold(page, link(page, 'Inbox'));
    assert.deepEqual(await marked(page), []);
    await hold(page, link(page, 'Projects'));
    await page.waitForFunction(
      () => document.querySelector('[aria-label="Links under Projects"]').ariaExpanded === 'true',
    );
    await hold(page, link(page, 'Folder A'));
    await page.mouse.up();
    const got = await recorded(page);
    assert.deepEqual(got.drops, [{ name: 'Folder A', files: '["a.txt"]' }]);
    assert.deepEqual(got.accepts[0], ['Folder A', 'application/x-files']);
    assert.deepEqual(await marked(page), []);
    assert.equal(await page.evaluate(() => location.hash), '');
    await page.context().close();
  });
});
