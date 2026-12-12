import { copyFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import console from 'node:console';
import { dirname, join } from 'node:path';
import { URL, fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const dist = fileURLToPath(new URL('../dist/', import.meta.url));

const FACES = [
  {
    family: 'Inter',
    pkg: '@fontsource-variable/inter',
    file: 'inter-latin-opsz-normal.woff2',
    weight: '100 900',
  },
  {
    family: 'Geist Mono',
    pkg: '@fontsource-variable/geist-mono',
    file: 'geist-mono-latin-wght-normal.woff2',
    weight: '100 900',
  },
  {
    family: 'Newsreader',
    pkg: '@fontsource-variable/newsreader',
    file: 'newsreader-latin-opsz-normal.woff2',
    weight: '200 800',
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
