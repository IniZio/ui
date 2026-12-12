import { writeFile, copyFile } from 'node:fs/promises';
import console from 'node:console';
import { URL, fileURLToPath } from 'node:url';
import { GLYPHS, GLYPH_NAMES, GRID } from '../src/icons/glyphs.ts';

const out = fileURLToPath(new URL('../dist/icons.svg', import.meta.url));
const notices = fileURLToPath(new URL('../THIRD-PARTY-NOTICES.md', import.meta.url));
const symbols = GLYPH_NAMES.map(
  (name) => `  <symbol id="${name}" viewBox="0 0 ${GRID} ${GRID}">${GLYPHS[name].body}</symbol>`,
);
const sprite = [
  '<svg xmlns="http://www.w3.org/2000/svg">',
  '  <!-- Most glyphs are from Lucide, ISC License. See THIRD-PARTY-NOTICES.md. -->',
  ...symbols,
  '</svg>',
  '',
].join('\n');
await writeFile(out, sprite);
await copyFile(notices, fileURLToPath(new URL('../dist/THIRD-PARTY-NOTICES.md', import.meta.url)));
console.log(`dist/icons.svg: ${GLYPH_NAMES.length} glyphs`);
