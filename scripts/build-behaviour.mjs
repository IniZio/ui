// Bundles src/behaviour into dist/os.js, one minified classic script for plain-HTML pages.
import { readFile } from 'node:fs/promises';
import console from 'node:console';
import { URL, fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
await build({
  root,
  configFile: false,
  logLevel: 'warn',
  build: {
    lib: {
      entry: 'src/behaviour/index.ts',
      formats: ['iife'],
      name: 'os',
      fileName: () => 'os.js',
    },
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    minify: true,
    target: 'es2022',
  },
});
const code = await readFile(root + 'dist/os.js');
console.log(`dist/os.js: ${code.length} B min, ${gzipSync(code, { level: 9 }).length} B min+gzip`);
