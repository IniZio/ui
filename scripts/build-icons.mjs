import { writeFile } from 'node:fs/promises';
import console from 'node:console';
import { URL, fileURLToPath } from 'node:url';
import { GLYPH_NAMES, glyphMarkup } from '../src/icons/glyphs.ts';

const out = fileURLToPath(new URL('../dist/icons.svg', import.meta.url));
const symbols = GLYPH_NAMES.map(
  (name) => `  <symbol id="${name}" viewBox="0 0 16 16">${glyphMarkup(name)}</symbol>`,
);
const sprite = ['<svg xmlns="http://www.w3.org/2000/svg">', ...symbols, '</svg>', ''].join('\n');
await writeFile(out, sprite);
console.log(`dist/icons.svg: ${GLYPH_NAMES.length} glyphs`);
