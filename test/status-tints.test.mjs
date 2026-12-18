import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Banner } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

/** Every tint as the default theme painted it before the tints were mixed from their marks. */
const TODAY = {
  light: {
    'ok-surface': [0.55, 0.14, 150, 0.1],
    'warn-surface': [0.62, 0.14, 65, 0.1],
    'bad-surface': [0.52, 0.2, 27, 0.1],
    'info-surface': [0.55, 0.16, 255, 0.1],
    'ok-line': [0.55, 0.14, 150, 0.24],
    'warn-line': [0.62, 0.14, 65, 0.28],
    'bad-line': [0.52, 0.2, 27, 0.24],
    'info-line': [0.55, 0.16, 255, 0.24],
  },
  dark: {
    'ok-surface': [0.74, 0.15, 150, 0.16],
    'warn-surface': [0.8, 0.14, 75, 0.16],
    'bad-surface': [0.7, 0.17, 25, 0.16],
    'info-surface': [0.72, 0.13, 250, 0.16],
    'ok-line': [0.74, 0.15, 150, 0.3],
    'warn-line': [0.8, 0.14, 75, 0.3],
    'bad-line': [0.7, 0.17, 25, 0.3],
    'info-line': [0.72, 0.13, 250, 0.3],
  },
};

/** An oklch colour as linear sRGB channels and alpha, so two spellings of one colour compare. */
const channels = ([l, c, hue, alpha]) => {
  const a = c * Math.cos((hue * Math.PI) / 180);
  const b = c * Math.sin((hue * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
    alpha,
  ];
};

const parse = (value) => {
  const [lch, alpha = '1'] = value.match(/^oklch\(([^)]*)\)$/)[1].split('/');
  const [l, c, hue] = lch.trim().split(/\s+/).map(Number);
  return [l, c, hue, Number(alpha)];
};

const same = (got, want, why) => {
  const [g, w] = [channels(parse(got)), channels(want)];
  g.forEach((v, n) =>
    assert.ok(Math.abs(v - w[n]) <= 0.002, `${why}: ${got} vs ${want}, channel ${n}`),
  );
};

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

for (const scheme of ['light', 'dark']) {
  test(`the default theme paints the eight tints as it did, in ${scheme}`, async () => {
    const page = await open(browser, '<i></i>', { scheme });
    for (const [name, want] of Object.entries(TODAY[scheme])) {
      same(await token(page, name), want, `${scheme} ${name}`);
    }
  });
}

const BAD = [0.5, 0.12, 40];

test('a theme that sets a status mark moves its tint and its ring with it', async () => {
  const page = await open(browser, '<i></i>');
  await page.evaluate(() =>
    globalThis.document.documentElement.style.setProperty('--os-bad', 'oklch(0.5 0.12 40)'),
  );
  same(await token(page, 'bad-surface'), [...BAD, 0.1], 'surface at 10%');
  same(await token(page, 'bad-line'), [...BAD, 0.24], 'line at 24%');
  same(await token(page, 'ok-surface'), TODAY.light['ok-surface'], 'another tone stays');
});

test('a bad Banner paints its surface from the themed mark', async () => {
  const page = await open(browser, renderToStaticMarkup(h(Banner, { tone: 'bad' }, 'Sync failed')));
  await page.evaluate(() =>
    globalThis.document.documentElement.style.setProperty('--os-bad', 'oklch(0.5 0.12 40)'),
  );
  const { backgroundColor } = await style(page, '[data-tone="bad"]', ['backgroundColor']);
  same(backgroundColor, [...BAD, 0.1], 'banner surface');
});
