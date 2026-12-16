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
      accent: read('background-color', 'var(--os-accent)'),
      accentFill: read('background-color', 'var(--os-accent-fill)'),
      onAccent: read('color', 'var(--os-on-accent)'),
      focus: read('color', 'var(--os-focus)'),
      halo: read('color', 'var(--os-halo)'),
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
      knobs(`--k-radius: 0; --k-weight-text: 400; --k-weight-strong: 480; --k-accent-chroma: 0.19; --k-title-size: 18px; --k-title-weight: 560;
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

describe('--k-accent-chroma', () => {
  test('0.19 is the default, so the accent tokens are as they were in both schemes', async () => {
    for (const scheme of ['light', 'dark']) {
      const unset = await resolve(knobs('', scheme));
      const set = await resolve(knobs('--k-accent-chroma: 0.19;', scheme));
      assert.deepEqual(set, unset, scheme);
    }
  });
  test('a muted chroma moves every accent token, and the dark arms keep the 0.15 to 0.19 ratio', async () => {
    const light = await resolve(knobs('--k-accent-chroma: 0.11;'));
    assert.equal(light.accent, await literal('oklch(0.45 0.11 255)'));
    assert.equal(light.accentFill, await literal('oklch(0.45 0.11 255)'));
    assert.equal(light.focus, await literal('oklch(0.54 0.11 255)'));
    assert.equal(light.halo, await literal('oklch(0.54 0.11 255 / 0.2)'));
    const dark = await resolve(knobs('--k-accent-chroma: 0.19;', 'dark'));
    assert.equal(dark.focus, await literal('oklch(0.7 0.15 255)'));
    const mutedDark = await resolve(knobs('--k-accent-chroma: 0.095;', 'dark'));
    assert.equal(mutedDark.accent, await literal('oklch(0.7 0.075 255)'));
    assert.equal(mutedDark.halo, await literal('oklch(0.7 0.075 255 / 0.3)'));
  });
  test('white text keeps 4.5:1 on the accent fill from chroma 0.08 to 0.19, at any hue', async () => {
    for (const hue of [30, 85, 150, 255, 318]) {
      for (const chroma of [0.08, 0.11, 0.15, 0.19]) {
        await resolve(knobs(`--k-accent-hue: ${hue}; --k-accent-chroma: ${chroma};`));
        const value = await page.evaluate(() => {
          const rgb = (v) => {
            const c = document.createElement('canvas').getContext('2d');
            c.fillStyle = v;
            c.fillRect(0, 0, 1, 1);
            return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)];
          };
          const lum = ([r, g, b]) => {
            const lin = (x) => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
            return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
          };
          const read = (property, v) => {
            const el = document.createElement('i');
            el.style.setProperty(property, v);
            document.body.append(el);
            const out = getComputedStyle(el).getPropertyValue(property);
            el.remove();
            return out;
          };
          const fill = lum(rgb(read('background-color', 'var(--os-accent-fill)')));
          const on = lum(rgb(read('color', 'var(--os-on-accent)')));
          return (Math.max(fill, on) + 0.05) / (Math.min(fill, on) + 0.05);
        });
        assert.ok(value >= 4.5, `hue ${hue} chroma ${chroma} is ${value.toFixed(2)}:1`);
      }
    }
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
  test('--k-weight-strong sets the strong weight and nothing else, 480 by default', async () => {
    const base = await resolve();
    assert.equal(base.weightStrong, '480');
    const t = await resolve(knobs('--k-weight-strong: 560;'));
    assert.equal(t.weightStrong, '560');
    assert.equal(t.weightUi, base.weightUi);
    assert.equal(t.titleWeight, base.titleWeight);
  });
  test('--k-weight-text sets the ui weight and nothing else', async () => {
    const base = await resolve();
    const t = await resolve(knobs('--k-weight-text: 420;'));
    assert.equal(t.weightUi, '420');
    assert.equal(t.weightStrong, base.weightStrong);
  });
});

describe('--k-canvas-chroma', () => {
  test('the light canvas falls in lightness by 1.1 per unit of chroma, and unset stays 0.985', async () => {
    const light = async (declarations) => (await resolve(knobs(declarations))).canvas;
    assert.equal(await light('--k-canvas-chroma: 0.01;'), await literal('oklch(0.974 0.01 265)'));
    assert.equal(await light('--k-canvas-chroma: 0;'), await literal('oklch(0.985 0 265)'));
    assert.equal(await light(''), await literal('oklch(0.985 0.003 265)'));
  });
  test('the dark canvas keeps its lightness at any chroma', async () => {
    const t = await resolve(knobs('--k-canvas-chroma: 0.018;', 'dark'));
    assert.equal(t.canvas, await literal('oklch(0.165 calc(0.018 * 0.9) 265)'));
  });
  test('text, links and the chrome steps keep their contrast on a 0.018 canvas, in both schemes', async () => {
    for (const scheme of ['light', 'dark']) {
      await resolve(knobs('--k-canvas-chroma: 0.018;', scheme));
      const ratios = await page.evaluate(() => {
        const rgb = (value) => {
          const c = document.createElement('canvas').getContext('2d');
          c.fillStyle = '#000';
          c.fillStyle = value;
          c.fillRect(0, 0, 1, 1);
          return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        };
        const lum = ([r, g, b]) => {
          const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
        };
        const read = (property, value) => {
          const el = document.createElement('i');
          el.style.setProperty(property, value);
          document.body.append(el);
          const out = getComputedStyle(el).getPropertyValue(property);
          el.remove();
          return out;
        };
        const paint = (name, prop = 'background-color') =>
          lum(rgb(read(prop, `var(--os-${name})`)));
        const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const bg = paint('bg');
        return Object.fromEntries(
          [
            ['ink', bg],
            ['text', bg],
            ['muted', bg],
            ['faint', bg],
            ['accent', bg],
            ['ink', paint('chrome-hover')],
            ['ink', paint('chrome-current')],
          ].map(([name, under], i) => [`${i}:${name}`, ratio(paint(name, 'color'), under)]),
        );
      });
      for (const [name, value] of Object.entries(ratios)) {
        assert.ok(value >= 4.5, `${scheme} ${name} is ${value.toFixed(2)}:1`);
      }
    }
  });
  test('tints the canvas and the chrome on it, and no other surface or ink', async () => {
    const base = await resolve();
    const t = await resolve(knobs('--k-canvas-chroma: 0.018;'));
    assert.notEqual(t.canvas, base.canvas);
    assert.equal(t.chrome, t.canvas);
    assert.equal(t.canvas, await literal('oklch(0.9652 0.018 265)'));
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
