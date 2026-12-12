import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { GEOMETRY_PAIRS, KNOBS, SCHEMES } from '../gates/env.ts';
import { readLock } from '../scripts/lib/public-api-lock.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const themesDir = root + 'fixtures/themes/';

const themes = readdirSync(themesDir)
  .filter((f) => f.endsWith('.css'))
  .map((f) => {
    const css = readFileSync(themesDir + f, 'utf8');
    return {
      name: /data-theme='([^']+)'/.exec(css)?.[1],
      knobs: [...css.matchAll(/(--k-[a-z-]+)\s*:/g)].map((m) => m[1]),
    };
  });

const geometry = KNOBS.geometry;

test('every knob in the lock is classed as geometry or colour', async () => {
  const { knobs } = await readLock(root + 'public-api.lock');
  const classed = new Set([...KNOBS.geometry, ...KNOBS.colour]);
  assert.deepEqual(
    [...knobs].filter((k) => !classed.has(k)),
    [],
  );
});

test('a theme that sets a geometry knob is measured in every scheme', () => {
  const movers = themes.filter((t) => t.knobs.some((k) => geometry.includes(k)));
  assert.ok(movers.length > 0);
  for (const { name } of movers) {
    for (const scheme of SCHEMES) {
      assert.ok(
        GEOMETRY_PAIRS.some((p) => p.theme === name && p.scheme === scheme),
        `${name}/${scheme} sets a geometry knob but is not in GEOMETRY_PAIRS`,
      );
    }
  }
});

test('the default theme is measured, and no pair names a theme that moves nothing but the default', () => {
  assert.ok(GEOMETRY_PAIRS.some((p) => p.theme === 'default' && p.scheme === 'light'));
  const movers = new Set(
    themes.filter((t) => t.knobs.some((k) => geometry.includes(k))).map((t) => t.name),
  );
  for (const { theme } of GEOMETRY_PAIRS) {
    assert.ok(
      theme === 'default' || movers.has(theme),
      `${theme} is in GEOMETRY_PAIRS and moves no geometry`,
    );
  }
});
