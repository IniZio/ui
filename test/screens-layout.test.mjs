import assert from 'node:assert/strict';
import { test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { checkScreens, cssProblems, storyProblems } from '../scripts/check-screens.mjs';

test('the screens use only package components and layout classes', async () => {
  const { problems, files } = await checkScreens(fileURLToPath(new URL('..', import.meta.url)));
  assert.ok(files > 0);
  assert.deepEqual(problems, []);
});

test('screens.css cannot write a colour, type size, edge, shadow or raw gap', () => {
  const css = `.scr-a { color: #fff; font-size: 12px; border: 1px solid; border-radius: 4px;
    box-shadow: 0 0 1px red; background: oklch(0.5 0 0); gap: 8px; margin: 0 0 12px 0; }
  .os-button { color: var(--os-text); }`;
  const found = cssProblems(css).join('\n');
  for (const word of [
    'hex colour',
    'type size',
    'border',
    'shadow',
    'colour function',
    'gap',
    'package component',
  ]) {
    assert.match(found, new RegExp(word));
  }
  assert.deepEqual(
    cssProblems('.scr-a { gap: var(--os-screen-gap-2); color: var(--os-muted); margin: 0; }'),
    [],
  );
});

test('a screen story cannot carry a foreign class, a dynamic class or a style', () => {
  const allowed = new Set(['scr-stack-1', 'os-button']);
  const bad = '<div className="scr-stack-1 hand-made" style={{}} /><b className={x} class="y" />';
  const found = storyProblems(bad, allowed).join('\n');
  assert.match(found, /hand-made/);
  assert.match(found, /not a plain string/);
  assert.match(found, /style attribute/);
  assert.match(found, /class attribute/);
  assert.deepEqual(storyProblems('<div className="scr-stack-1 os-button" />', allowed), []);
});
