import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// DropOverlay covers its positioned container, or the window with fixed, while files are dragged over
// it: a scrim, an inset dashed accent outline at the sheet radius, a glyph and a label. useFileDrag
// reports active only for drags that carry Files, counting dragenter and dragleave pairs so a child
// under the pointer does not flicker it. The overlay announces its label politely. Plain HTML gets the
// same from os.js, which toggles data-active.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const LABEL = 'Drop to upload to Reports';
const DESCRIPTION = 'A file with the same name gets a new version';

const SOURCE = `import { createElement as h, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { DropOverlay, useFileDrag } from ${JSON.stringify(entry)};
globalThis.dropped = [];
const onDrop = (files) => globalThis.dropped.push(...files.map((file) => file.name));
function Zone() {
  const ref = useRef(null);
  const active = useFileDrag(ref);
  const description = globalThis.described ? ${JSON.stringify(DESCRIPTION)} : undefined;
  return h('div', { id: 'zone', ref },
    h('p', { id: 'inside' }, 'Reports'),
    h(DropOverlay, { active, label: ${JSON.stringify(LABEL)}, description, onDrop }),
  );
}
function Window() {
  const active = useFileDrag();
  return h('main', null, h('p', { id: 'inside' }, 'Reports'),
    h(DropOverlay, { fixed: true, active, label: ${JSON.stringify(LABEL)}, onDrop }));
}
createRoot(globalThis.document.getElementById('root')).render(h(globalThis.mode === 'window' ? Window : Zone));`;

const bundle = async () => {
  const virtual = '\0drop-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'drop-entry',
        resolveId: (source) => (source.endsWith('drop-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'drop-entry', formats: ['iife'], name: 'Entry', fileName: 'drop' },
    },
  });
  return [out].flat()[0].output[0].code;
};

const LAYOUT =
  '<style>body{margin:0}#zone{position:relative;width:400px;height:240px;margin:40px}</style>';
const GLYPH =
  '<svg class="os-icon" aria-hidden="true" data-glyph="upload"><use href="#x"></use></svg>';
const PLAIN = (fixed, described = false) => `<div id="zone"><p id="inside">Reports</p>
  <div class="os-drop-overlay"${fixed ? ' data-fixed=""' : ''}>
    <div class="os-drop-overlay-frame" aria-hidden="true"><div class="os-drop-overlay-card">${GLYPH}<span class="os-drop-overlay-label">${LABEL}</span>${described ? `<span class="os-drop-overlay-description">${DESCRIPTION}</span>` : ''}</div></div>
    <span class="os-visually-hidden os-drop-overlay-status" role="status" aria-live="polite"></span>
  </div></div>`;

let browser;
let code;
before(async () => {
  code = await bundle();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const open = async ({
  mode = 'zone',
  reducedMotion = 'no-preference',
  html,
  described = false,
} = {}) => {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, reducedMotion });
  page.setDefaultTimeout(5000);
  const body = html ?? '<div id="root"></div>';
  await page.setContent(
    withStyles('<html><head>' + LAYOUT + '</head><body>' + body + '</body></html>', css),
  );
  if (html === undefined) {
    await page.evaluate(
      ([m, d]) => {
        globalThis.mode = m;
        globalThis.described = d;
      },
      [mode, described],
    );
    await page.addScriptTag({ content: code });
  } else {
    await page.addScriptTag({ content: script });
  }
  await page.locator('.os-drop-overlay').waitFor({ state: 'attached' });
  return page;
};

/** Dispatches a drag event at the element. files: false drags text, as a selection does. Resolves to defaultPrevented. */
const fire = (page, selector, type, { files = true } = {}) =>
  page.evaluate(
    ([sel, kind, withFiles]) => {
      const data = new globalThis.DataTransfer();
      if (withFiles) data.items.add(new globalThis.File(['x'], 'a.txt', { type: 'text/plain' }));
      else data.setData('text/plain', 'hello');
      const event = new globalThis.DragEvent(kind, {
        bubbles: true,
        cancelable: true,
        dataTransfer: data,
      });
      globalThis.document.querySelector(sel).dispatchEvent(event);
      return event.defaultPrevented;
    },
    [selector, type, files],
  );

const overlay = (page) => page.locator('.os-drop-overlay');
const isActive = (page) => overlay(page).evaluate((el) => el.hasAttribute('data-active'));
const status = async (page) =>
  (await page.locator('.os-drop-overlay [role="status"]').textContent()).trim();

test('idle: transparent, takes no pointer events and says nothing', async () => {
  const page = await open();
  try {
    assert.equal(await isActive(page), false);
    const style = await overlay(page).evaluate((el) => {
      const s = globalThis.getComputedStyle(el);
      return { opacity: s.opacity, events: s.pointerEvents };
    });
    assert.deepEqual(style, { opacity: '0', events: 'none' });
    assert.equal(await status(page), '');
  } finally {
    await page.close();
  }
});

test('a drag that carries Files activates it, and it announces its label politely', async () => {
  const page = await open();
  try {
    await fire(page, '#inside', 'dragenter');
    assert.equal(await isActive(page), true);
    assert.equal(
      await page.locator('.os-drop-overlay [role="status"]').getAttribute('aria-live'),
      'polite',
    );
    assert.equal(await status(page), LABEL);
    assert.equal(
      await overlay(page).evaluate((el) => globalThis.getComputedStyle(el).pointerEvents),
      'auto',
    );
    await fire(page, '#zone', 'dragleave');
    assert.equal(await isActive(page), false);
    assert.equal(await status(page), '');
  } finally {
    await page.close();
  }
});

test('a drag that carries no Files, such as selected text, does not activate it', async () => {
  const page = await open();
  try {
    await fire(page, '#inside', 'dragenter', { files: false });
    assert.equal(await isActive(page), false);
    assert.equal(await fire(page, '#inside', 'dragover', { files: false }), false);
  } finally {
    await page.close();
  }
});

test('nested enter and leave pairs keep it active until the drag leaves the target', async () => {
  const page = await open();
  try {
    await fire(page, '#zone', 'dragenter');
    await fire(page, '#inside', 'dragenter');
    await fire(page, '#zone', 'dragleave');
    assert.equal(await isActive(page), true);
    await fire(page, '#inside', 'dragleave');
    assert.equal(await isActive(page), false);
  } finally {
    await page.close();
  }
});

test('a file drag over the target is allowed to drop', async () => {
  const page = await open();
  try {
    await fire(page, '#inside', 'dragenter');
    assert.equal(await fire(page, '#inside', 'dragover'), true);
  } finally {
    await page.close();
  }
});

test('a drag over an element outside the container leaves it idle', async () => {
  const page = await open();
  try {
    await page.evaluate(() =>
      globalThis.document.body.insertAdjacentHTML('beforeend', '<p id="outside">Elsewhere</p>'),
    );
    await fire(page, '#outside', 'dragenter');
    assert.equal(await isActive(page), false);
  } finally {
    await page.close();
  }
});

test('dropping hands the files to onDrop and ends the drag', async () => {
  const page = await open();
  try {
    await fire(page, '#inside', 'dragenter');
    await fire(page, '.os-drop-overlay', 'dragenter');
    assert.equal(await fire(page, '.os-drop-overlay', 'drop'), true);
    assert.deepEqual(await page.evaluate(() => globalThis.dropped), ['a.txt']);
    assert.equal(await isActive(page), false);
  } finally {
    await page.close();
  }
});

test('it covers its container, with an inset dashed accent outline at the sheet radius', async () => {
  const page = await open();
  try {
    await fire(page, '#inside', 'dragenter');
    const box = await overlay(page).boundingBox();
    const zone = await page.locator('#zone').boundingBox();
    assert.deepEqual(box, zone);
    const frame = await page.locator('.os-drop-overlay-frame').evaluate((el) => {
      const s = globalThis.getComputedStyle(el);
      const probe = globalThis.document.createElement('i');
      probe.style.color = 'var(--os-accent)';
      globalThis.document.body.append(probe);
      const accent = globalThis.getComputedStyle(probe).color;
      probe.remove();
      return {
        style: s.borderTopStyle,
        width: s.borderTopWidth,
        color: s.borderTopColor,
        radius: s.borderTopLeftRadius,
        accent,
        box: el.getBoundingClientRect().toJSON(),
      };
    });
    assert.equal(frame.style, 'dashed');
    assert.equal(frame.color, frame.accent);
    assert.equal(frame.radius, '8px');
    assert.ok(
      Math.abs(frame.box.left - zone.x - 8) < 0.5 && Math.abs(frame.box.top - zone.y - 8) < 0.5,
    );
    assert.ok(Math.abs(frame.box.width - (zone.width - 16)) < 0.5);
  } finally {
    await page.close();
  }
});

test('the label and glyph sit at the centre of the container', async () => {
  const page = await open();
  try {
    await fire(page, '#inside', 'dragenter');
    const zone = await page.locator('#zone').boundingBox();
    const card = await page.locator('.os-drop-overlay-card').boundingBox();
    assert.ok(Math.abs(card.x + card.width / 2 - (zone.x + zone.width / 2)) < 0.5);
    assert.ok(Math.abs(card.y + card.height / 2 - (zone.y + zone.height / 2)) < 0.5);
    assert.equal(await page.locator('.os-drop-overlay-card svg[data-glyph="upload"]').count(), 1);
    assert.equal((await page.locator('.os-drop-overlay-label').textContent()).trim(), LABEL);
  } finally {
    await page.close();
  }
});

test('a description sits under the label in the same card, and is announced with it', async () => {
  const page = await open({ described: true });
  try {
    await fire(page, '#inside', 'dragenter');
    const label = await page.locator('.os-drop-overlay-label').boundingBox();
    const description = page.locator('.os-drop-overlay-card .os-drop-overlay-description');
    assert.equal((await description.textContent()).trim(), DESCRIPTION);
    const box = await description.boundingBox();
    assert.ok(box.y >= label.y + label.height - 0.5, 'below the label');
    assert.ok(Math.abs(box.x - label.x) < 0.5, 'starts where the label starts');
    assert.equal(await page.locator('.os-drop-overlay-card').count(), 1);
    assert.equal(await description.evaluate((el) => el.getAttribute('aria-hidden')), null);
    assert.equal(await status(page), LABEL + '. ' + DESCRIPTION);
    const muted = await description.evaluate((el) => {
      const probe = globalThis.document.createElement('i');
      probe.style.color = 'var(--os-muted)';
      globalThis.document.body.append(probe);
      const colour = globalThis.getComputedStyle(probe).color;
      probe.remove();
      return globalThis.getComputedStyle(el).color === colour;
    });
    assert.equal(muted, true, 'muted ink');
    await fire(page, '#zone', 'dragleave');
    assert.equal(await status(page), '');
  } finally {
    await page.close();
  }
});

test('without a description the card holds the label alone', async () => {
  const page = await open();
  try {
    await fire(page, '#inside', 'dragenter');
    assert.equal(await page.locator('.os-drop-overlay-description').count(), 0);
    assert.equal(await status(page), LABEL);
  } finally {
    await page.close();
  }
});

test('it fades in over the state duration, and not at all under reduced motion', async () => {
  const read = (page) =>
    overlay(page).evaluate((el) => {
      const s = globalThis.getComputedStyle(el);
      return { property: s.transitionProperty, duration: s.transitionDuration };
    });
  const page = await open();
  const calm = await open({ reducedMotion: 'reduce' });
  try {
    const fade = await read(page);
    assert.match(fade.property, /opacity/);
    assert.equal(fade.duration.split(', ')[0], '0.15s');
    const still = await read(calm);
    assert.ok(still.duration.split(', ').every((d) => d === '0s'));
  } finally {
    await page.close();
    await calm.close();
  }
});

test('fixed covers the window and follows a file drag anywhere in it', async () => {
  const page = await open({ mode: 'window' });
  try {
    await fire(page, '#inside', 'dragenter');
    assert.equal(await isActive(page), true);
    assert.deepEqual(await overlay(page).boundingBox(), { x: 0, y: 0, width: 1024, height: 768 });
    await fire(page, '#inside', 'dragleave');
    assert.equal(await isActive(page), false);
  } finally {
    await page.close();
  }
});

test('plain HTML: os.js toggles data-active and fills the live region for a file drag', async () => {
  const page = await open({ html: PLAIN(false) });
  try {
    assert.equal(await isActive(page), false);
    await fire(page, '#inside', 'dragenter');
    assert.equal(await isActive(page), true);
    assert.equal(await status(page), LABEL);
    await fire(page, '#zone', 'dragenter');
    await fire(page, '#inside', 'dragleave');
    assert.equal(await isActive(page), true);
    await fire(page, '#zone', 'dragleave');
    assert.equal(await isActive(page), false);
    assert.equal(await status(page), '');
  } finally {
    await page.close();
  }
});

test('plain HTML: the live region carries the description after the label', async () => {
  const page = await open({ html: PLAIN(false, true) });
  try {
    await fire(page, '#inside', 'dragenter');
    assert.equal(await status(page), LABEL + '. ' + DESCRIPTION);
    await fire(page, '#inside', 'dragleave');
    assert.equal(await status(page), '');
  } finally {
    await page.close();
  }
});

test('plain HTML: text drags are ignored, and a drop ends the drag', async () => {
  const page = await open({ html: PLAIN(false) });
  try {
    await fire(page, '#inside', 'dragenter', { files: false });
    assert.equal(await isActive(page), false);
    await fire(page, '#inside', 'dragenter');
    assert.equal(await fire(page, '#inside', 'drop'), true);
    assert.equal(await isActive(page), false);
  } finally {
    await page.close();
  }
});

test('plain HTML: a fixed overlay follows a file drag anywhere in the window', async () => {
  const page = await open({ html: PLAIN(true) });
  try {
    await fire(page, 'body', 'dragenter');
    assert.equal(await isActive(page), true);
    await fire(page, 'body', 'dragleave');
    assert.equal(await isActive(page), false);
  } finally {
    await page.close();
  }
});
