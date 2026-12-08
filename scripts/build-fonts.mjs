import { copyFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import console from 'node:console';
import { dirname, join } from 'node:path';
import { URL, fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const dist = fileURLToPath(new URL('../dist/', import.meta.url));

const FACES = [
  { family: 'IBM Plex Sans', pkg: '@fontsource/ibm-plex-sans', weight: 400 },
  { family: 'IBM Plex Sans', pkg: '@fontsource/ibm-plex-sans', weight: 500 },
  { family: 'IBM Plex Sans', pkg: '@fontsource/ibm-plex-sans', weight: 600 },
  { family: 'IBM Plex Mono', pkg: '@fontsource/ibm-plex-mono', weight: 400 },
];

const blocks = [];
for (const { family, pkg, weight } of FACES) {
  const file = `${pkg.split('/')[1]}-latin-${weight}-normal.woff2`;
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
