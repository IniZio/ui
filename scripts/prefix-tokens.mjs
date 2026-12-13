// Renames the package's semantic custom properties to --os-<name> and its cascade layers to
// sub-layers of os. Theme knobs (--k-*) and every other string are left alone. Safe to rerun.
//   node scripts/prefix-tokens.mjs            rewrite the tree
//   node scripts/prefix-tokens.mjs FILE...    rewrite only these files
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import console from 'node:console';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SELF = fileURLToPath(import.meta.url);

const TARGETS = [
  { dir: 'src', ext: /\.(css|ts|tsx|mdx|html|md)$/ },
  { dir: 'fixtures', ext: /\.(css|html)$/ },
  { dir: 'gates', ext: /\.ts$/ },
  { dir: 'docs', ext: /\.md$/ },
  { dir: '.storybook', ext: /\.(ts|tsx)$/ },
  { dir: 'scripts', ext: /\.mjs$/ },
];
const FILES = ['README.md', 'public-api.lock'];
const SKIP = new Set(['node_modules', '.out', 'dist', 'storybook-static']);

const LAYERS = { reset: 'os.base', tokens: 'os.tokens', components: 'os.components' };

async function walk(dir, ext) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const found = await Promise.all(
    entries.map((e) => {
      const path = join(dir, e.name);
      if (e.isDirectory()) return SKIP.has(e.name) ? [] : walk(path, ext);
      return ext.test(e.name) && path !== SELF ? [path] : [];
    }),
  );
  return found.flat();
}

/** Every custom property src's CSS declares or reads, without --, without os-, knobs left out. */
async function tokenNames() {
  const names = new Set();
  for (const path of await walk(join(root, 'src'), /\.css$/)) {
    const css = await readFile(path, 'utf8');
    for (const m of css.matchAll(/(?:^|[\s{;(,])--([a-z][a-z0-9-]*)(?=\s*[:,)])/g)) {
      const name = m[1].replace(/^os-/, '');
      if (!/^(k-|lightningcss-)/.test(name) && name !== 'os') names.add(name);
    }
  }
  return names;
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function rewrite(text, names) {
  const sorted = [...names].sort((a, b) => b.length - a.length).map(escape);
  const token = new RegExp(`(?<![\\w-])--(${sorted.join('|')})(?![\\w-])`, 'g');
  return text
    .replace(token, '--os-$1')
    .replace(
      /@layer\s+(reset|tokens|components)(\s*\{)/g,
      (_, l, brace) => `@layer ${LAYERS[l]}${brace}`,
    );
}

const names = await tokenNames();
if (names.size === 0) {
  console.error('no custom properties found in src');
  process.exit(1);
}
const args = process.argv.slice(2);
const paths =
  args.length > 0
    ? args
    : [
        ...(await Promise.all(TARGETS.map((t) => walk(join(root, t.dir), t.ext)))).flat(),
        ...FILES.map((f) => join(root, f)),
      ];
let changed = 0;
for (const path of paths) {
  const before = await readFile(path, 'utf8');
  const after = rewrite(before, names);
  if (after !== before) {
    await writeFile(path, after);
    changed += 1;
    console.log(`rewrote ${relative(root, path) || path}`);
  }
}
console.log(`${names.size} token names, ${changed} files changed`);
