import { readFile, writeFile } from 'node:fs/promises';
import console from 'node:console';
import { URL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = await readFile(root + 'src/styles/tokens.css', 'utf8');
await writeFile(root + 'dist/tokens.css', '@layer os.base, os.tokens, os.components;\n\n' + source);
console.log('dist/tokens.css: ' + source.split('\n').length + ' lines');
