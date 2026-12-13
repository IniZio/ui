import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/components/', import.meta.url));

test('every exported component function declares a short return type in its d.ts', async () => {
  const long = [];
  for (const name of await readdir(dist)) {
    const dts = await readFile(`${dist}${name}/${name}.d.ts`, 'utf8').catch(() => '');
    for (const [line] of dts.matchAll(/^export declare function [A-Z].*$/gm)) {
      const returned = line.slice(line.lastIndexOf('):') + 2).trim();
      if (!returned.endsWith(';') || returned.length > 40)
        long.push(`${name}: ${returned.slice(0, 60)}`);
    }
  }
  assert.deepEqual(long, []);
});
