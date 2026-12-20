import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

test('every rule that draws in the mono face turns ligatures off', () => {
  const missing = [];
  let count = 0;
  postcss.parse(css).walkDecls('font-family', (decl) => {
    if (!decl.value.includes('--os-font-mono')) return;
    count += 1;
    const off = decl.parent.some(
      (node) => node.prop === 'font-variant-ligatures' && node.value === 'none',
    );
    if (!off) missing.push(decl.parent.selector);
  });
  assert.ok(count > 0, 'no rule in os.css uses --os-font-mono');
  assert.deepEqual(missing, []);
});
