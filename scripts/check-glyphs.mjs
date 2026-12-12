import { readFile } from 'node:fs/promises';
import console from 'node:console';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import { GLYPHS, GLYPH_NAMES, GRID, STROKE } from '../src/icons/glyphs.ts';
import { glyphProblems } from './lib/glyph-rules.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const errors = [];

for (const name of GLYPH_NAMES) {
  for (const p of glyphProblems(name, GLYPHS[name], { grid: GRID, stroke: STROKE })) {
    errors.push(`src/icons/glyphs.ts: ${name}: ${p}`);
  }
}

const css = await readFile(root + 'src/components/Icon/Icon.module.css', 'utf8');
for (const [prop, value] of [
  ['stroke-width', String(STROKE)],
  ['stroke-linecap', 'round'],
  ['stroke-linejoin', 'round'],
]) {
  const found = [...css.matchAll(new RegExp(`${prop}:\\s*([^;]+);`, 'g'))].map((m) => m[1].trim());
  if (found.length !== 1 || found[0] !== value) {
    errors.push(`Icon.module.css: ${prop} is [${found}], expected exactly ${value}`);
  }
}

const sprite = await readFile(root + 'dist/icons.svg', 'utf8').catch(() => '');
const symbols = [...sprite.matchAll(/<symbol id="([^"]+)" viewBox="([^"]+)">(.*?)<\/symbol>/g)];
if (symbols.length !== GLYPH_NAMES.length) {
  errors.push(
    `dist/icons.svg: ${symbols.length} symbols, expected ${GLYPH_NAMES.length}. Run make build first.`,
  );
}
for (const [, id, viewBox, body] of symbols) {
  if (viewBox !== `0 0 ${GRID} ${GRID}`)
    errors.push(`dist/icons.svg: ${id} has viewBox "${viewBox}"`);
  if (GLYPHS[id]?.body !== body)
    errors.push(`dist/icons.svg: ${id} differs from src/icons/glyphs.ts`);
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} glyph problem(s)`);
  process.exit(1);
}
console.log(`glyphs: ${GLYPH_NAMES.length} on a ${GRID} grid, stroke ${STROKE}, all obey the rule`);
