// Gate for built output: it must not embed the absolute path of the machine that built it.
// Usage: node scripts/check-built-paths.mjs [dir ...]   (default: storybook-static)
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import console from 'node:console';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
const LEAKS = [
  { name: 'repository path', test: (text) => text.includes(root) },
  { name: 'home directory', test: (text) => /\/(?:home|Users)\/[^/\s"'`]+\//.test(text) },
  { name: 'Windows user directory', test: (text) => /[A-Za-z]:\\+Users\\+/.test(text) },
];

async function* files(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else yield path;
  }
}

const dirs = process.argv.length > 2 ? process.argv.slice(2) : ['storybook-static'];
const found = [];
let scanned = 0;
for (const dir of dirs) {
  for await (const path of files(resolve(root, dir))) {
    scanned += 1;
    const text = (await readFile(path)).toString('latin1');
    for (const leak of LEAKS)
      if (leak.test(text)) found.push(`${relative(root, path)}: ${leak.name}`);
  }
}

if (found.length > 0) {
  console.error(`${found.length} leaked path(s) in built output:\n${found.join('\n')}`);
  process.exit(1);
}
console.log(`no absolute paths in ${scanned} files under ${dirs.join(', ')}`);
