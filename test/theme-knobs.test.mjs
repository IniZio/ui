import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

/* global document, getComputedStyle -- read inside page.evaluate */

// The shape, type and canvas knobs: --k-font-mono, --k-radius, --k-title-size, --k-title-weight,
// --k-weight-text and --k-canvas-chroma. Each default leaves its tokens exactly as they were
// before the knob existed, and a set knob moves only the tokens it names.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const knobs = (declarations, scheme = 'light') =>
  `@layer os.tokens { :root { color-scheme: ${scheme}; ${declarations} } }`;

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
});
after(() => browser?.close());

// Reads each token through the property that resolves it, so calc() and light-dark() are evaluated.
const resolve = async (theme = '') => {
  await page.setContent(withStyles('<html><body></body></html>', css + theme));
  return page.evaluate(() => {
    const read = (property, value) => {
      const el = document.createElement('i');
      el.style.setProperty(property, value);
      document.body.append(el);
      const out = getComputedStyle(el).getPropertyValue(property);
      el.remove();
      return out;
    };
    const radius = (name) => read('border-top-left-radius', `var(--os-radius-${name})`);
    return {
      radius: Object.fromEntries(
        ['check', 'mark', 'control', 'sheet', 'pane', 'modal', 'full'].map((n) => [n, radius(n)]),
      ),
      mono: read('font-family', 'var(--os-font-mono)'),
      titleSize: read('font-size', 'var(--os-text-title)'),
      titleLine: read('line-height', 'var(--os-lh-title)'),
      titleWeight: read('font-weight', 'var(--os-weight-title)'),
      titleTracking: read('letter-spacing', 'var(--os-tracking-title)'),
      weightUi: read('font-weight', 'var(--os-weight-ui)'),
      weightStrong: read('font-weight', 'var(--os-weight-strong)'),
      canvas: read('background-color', 'var(--os-bg)'),
      chrome: read('background-color', 'var(--os-chrome)'),
      raised: read('background-color', 'var(--os-raised)'),
      ink: read('color', 'var(--os-ink)'),
      muted: read('color', 'var(--os-muted)'),
    };
  });
};

const literal = (value) =>
  page.evaluate((v) => {
    const el = document.createElement('i');
    el.style.backgroundColor = v;
    document.body.append(el);
    const out = getComputedStyle(el).backgroundColor;
    el.remove();
    return out;
  }, value);

const TODAY = {
  radius: {
    check: '3px',
    mark: '4px',
    control: '6px',
    sheet: '8px',
    pane: '12px',
    modal: '12px',
    full: '999px',
  },
  titleSize: '18px',
  titleLine: '28px',
  titleWeight: '560',
  weightUi: '400',
};

describe('defaults leave every token as it was', () => {
  test("radius, title scale and weight keep today's values", async () => {
    const t = await resolve();
    assert.deepEqual(t.radius, TODAY.radius);
    assert.equal(t.titleSize, TODAY.titleSize);
    assert.equal(t.titleLine, TODAY.titleLine);
    assert.equal(t.titleWeight, TODAY.titleWeight);
    assert.equal(t.weightUi, TODAY.weightUi);
    assert.match(t.mono, /^"?Geist Mono"?, ui-monospace, monospace$/);
  });

  test('a serif title keeps 22 at 500, whatever the title knobs default to', async () => {
    const t = await resolve(knobs('--k-title-serif: 1;'));
    assert.equal(t.titleSize, '22px');
    assert.equal(t.titleWeight, '500');
  });

  test('every knob set to its documented default equals the knob unset', async () => {
    const unset = await resolve();
    const set = await resolve(
      knobs(`--k-radius: 0; --k-weight-text: 400; --k-title-size: 18px; --k-title-weight: 560;
        --k-font-mono: 'Geist Mono', ui-monospace, monospace;`),
    );
    assert.deepEqual(set, unset);
  });

  test('the canvas keeps its old formula in both schemes, at a chroma above its cap', async () => {
    for (const [scheme, expected] of [
      ['light', 'oklch(0.985 min(0.02, 0.007) 265)'],
      ['dark', 'oklch(0.165 calc(0.02 * 0.9) 265)'],
    ]) {
      const t = await resolve(knobs('--k-chroma: 0.02;', scheme));
      assert.equal(t.canvas, await literal(expected), scheme);
    }
  });
});

describe('--k-radius', () => {
  test('1 gives controls 10, sheets 14, the pane 16 and marks 6', async () => {
    const { radius } = await resolve(knobs('--k-radius: 1;'));
    assert.equal(radius.control, '10px');
    assert.equal(radius.sheet, '14px');
    assert.equal(radius.pane, '16px');
    assert.equal(radius.mark, '6px');
  });
  test('the tokens the prototype leaves alone scale in proportion, and full stays', async () => {
    const { radius } = await resolve(knobs('--k-radius: 1;'));
    assert.equal(radius.check, '4.5px');
    assert.equal(radius.modal, '16px');
    assert.equal(radius.full, '999px');
  });
  test('0.5 is halfway', async () => {
    const { radius } = await resolve(knobs('--k-radius: 0.5;'));
    assert.equal(radius.control, '8px');
    assert.equal(radius.sheet, '11px');
  });
});

describe('type knobs', () => {
  test('--k-font-mono sets the mono face', async () => {
    const t = await resolve(knobs("--k-font-mono: 'Courier Prime', monospace;"));
    assert.match(t.mono, /^"?Courier Prime"?, monospace$/);
  });
  test('--k-title-size and --k-title-weight set the title, and the line height stays a token', async () => {
    const base = await resolve();
    const t = await resolve(knobs('--k-title-size: 22px; --k-title-weight: 600;'));
    assert.equal(t.titleSize, '22px');
    assert.equal(t.titleWeight, '600');
    assert.equal(t.titleLine, base.titleLine);
    assert.equal(t.titleTracking, base.titleTracking);
  });
  test('a title knob wins over the serif scale', async () => {
    const t = await resolve(
      knobs('--k-title-serif: 1; --k-title-size: 24px; --k-title-weight: 650;'),
    );
    assert.equal(t.titleSize, '24px');
    assert.equal(t.titleWeight, '650');
  });
  test('--k-weight-text sets the ui weight and nothing else', async () => {
    const base = await resolve();
    const t = await resolve(knobs('--k-weight-text: 420;'));
    assert.equal(t.weightUi, '420');
    assert.equal(t.weightStrong, base.weightStrong);
  });
});

describe('--k-canvas-chroma', () => {
  test('tints the canvas and the chrome on it, and no other surface or ink', async () => {
    const base = await resolve();
    const t = await resolve(knobs('--k-canvas-chroma: 0.018;'));
    assert.notEqual(t.canvas, base.canvas);
    assert.equal(t.chrome, t.canvas);
    assert.equal(t.canvas, await literal('oklch(0.985 0.018 265)'));
    assert.equal(t.raised, base.raised);
    assert.equal(t.ink, base.ink);
    assert.equal(t.muted, base.muted);
  });
  test('tints the dark canvas at the same 0.9 ratio as the neutrals', async () => {
    const t = await resolve(knobs('--k-canvas-chroma: 0.02;', 'dark'));
    assert.equal(t.canvas, await literal('oklch(0.165 0.018 265)'));
  });
  test('is independent of --k-chroma', async () => {
    const a = await resolve(knobs('--k-chroma: 0.003; --k-canvas-chroma: 0.018;'));
    const b = await resolve(knobs('--k-chroma: 0.012; --k-canvas-chroma: 0.018;'));
    assert.equal(a.canvas, b.canvas);
  });
});
