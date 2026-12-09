import { copyFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import console from 'node:console';
import { dirname, join } from 'node:path';
import { URL, fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const dist = fileURLToPath(new URL('../dist/', import.meta.url));

// One variable text face covers every weight the language uses (400 to 650). The mono face needs one weight.
const FACES = [
  {
    family: 'Figtree',
    pkg: '@fontsource-variable/figtree',
    file: 'figtree-latin-wght-normal.woff2',
    weight: '300 900',
  },
  {
    family: 'JetBrains Mono',
    pkg: '@fontsource/jetbrains-mono',
    file: 'jetbrains-mono-latin-400-normal.woff2',
    weight: '400',
  },
];

const blocks = [];
for (const { family, pkg, file, weight } of FACES) {
  const source = join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file);
  await copyFile(source, join(dist, file));
  blocks.push(
    [
      '@font-face {',
      `  font-family: '${family}';`,
      '  font-style: normal;',
      '  font-display: swap;',
      `  font-weight: ${weight};`,
      `  src: url('./${file}') format('woff2');`,
      '}',
    ].join('\n'),
  );
}
await writeFile(join(dist, 'fonts.css'), blocks.join('\n') + '\n');
console.log(`dist/fonts.css: ${FACES.length} faces`);
