// Gate for fixtures/themes/*.css: a theme sets at most MAX_DECLARATIONS knobs, every
// knob is in public-api.lock, and every declaration sits inside "@layer os.tokens".
import { readFile, readdir } from 'node:fs/promises';
import console from 'node:console';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import postcss from 'postcss';
import { readLock } from './lib/public-api-lock.mjs';

const MAX_DECLARATIONS = 15;
const root = fileURLToPath(new URL('..', import.meta.url));
const themesDir = root + 'fixtures/themes/';

const inTokensLayer = (decl) => {
  for (let node = decl.parent; node; node = node.parent) {
    if (node.type === 'atrule' && node.name === 'layer' && node.params.trim() === 'os.tokens') {
      return true;
    }
  }
  return false;
};

const { knobs } = await readLock(root + 'public-api.lock');
const files = (await readdir(themesDir)).filter((f) => f.endsWith('.css')).sort();
if (files.length === 0) {
  console.error(`no theme files found in ${themesDir}`);
  process.exit(1);
}

const errors = [];
for (const name of files) {
  const path = themesDir + name;
  const decls = [];
  postcss.parse(await readFile(path, 'utf8'), { from: path }).walkDecls((d) => decls.push(d));
  const at = (d) => `fixtures/themes/${name}:${d.source.start.line}`;

  if (decls.length > MAX_DECLARATIONS) {
    errors.push(
      `fixtures/themes/${name}: ${decls.length} declarations, at most ${MAX_DECLARATIONS} allowed`,
    );
  }
  for (const d of decls) {
    if (!d.prop.startsWith('--k-')) {
      errors.push(`${at(d)}: ${d.prop} is not a --k-* knob; a theme sets knobs only`);
    } else if (!knobs.has(d.prop)) {
      errors.push(`${at(d)}: ${d.prop} is not a knob in public-api.lock`);
    }
    if (!inTokensLayer(d)) {
      errors.push(`${at(d)}: ${d.prop} is outside @layer os.tokens`);
    }
  }
}

if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
console.log(`${files.length} themes ok`);
