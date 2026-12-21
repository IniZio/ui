import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import console from 'node:console';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';

const NAME = '--os-([a-z][a-z0-9-]*[a-z0-9]|[a-z])(?![\\w-])';
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

async function walk(dir, ext) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const found = await Promise.all(
    entries.map((e) => {
      const path = join(dir, e.name);
      if (e.isDirectory()) return walk(path, ext);
      return ext.test(e.name) ? [path] : [];
    }),
  );
  return found.flat();
}

async function sourceFiles(root) {
  const lists = await Promise.all([
    walk(join(root, 'src'), /\.(css|ts|tsx|mdx|html)$/),
    walk(join(root, 'fixtures'), /\.css$/),
    walk(join(root, 'docs'), /\.md$/),
  ]);
  const extra = ['README.md', 'scripts/new-component.mjs'].map((f) => join(root, f));
  return [...lists.flat(), ...extra];
}

const declaredIn = (path, text) => {
  const re = /\.css$/.test(path)
    ? new RegExp(`(?<![\\w-])${NAME}\\s*:|@position-try\\s+${NAME}\\s*\\{`, 'g')
    : /\.tsx?$/.test(path)
      ? new RegExp(`['"]${NAME}['"]\\s*:`, 'g')
      : null;
  if (!re || (path.includes('/fixtures/') && !/\.css$/.test(path))) return [];
  return [...text.matchAll(re)].map((m) => '--os-' + (m[1] ?? m[2]));
};

/** The literal strings of the array a run-time name iterates, or null when the file does not show one. */
function iterated(text, ident) {
  const id = ident.replace(/\$/g, '\\$');
  const loop = new RegExp(
    `for\\s*\\(\\s*(?:const|let)\\s+${id}\\s+of\\s+([A-Za-z_$][\\w$]*|\\[[^\\]]*\\])|([A-Za-z_$][\\w$]*|\\[[^\\]]*\\])\\s*\\.(?:map|forEach|flatMap)\\(\\s*\\(?\\s*${id}\\b`,
  );
  const m = loop.exec(text);
  let source = m && (m[1] ?? m[2]);
  if (!source) return null;
  if (!source.startsWith('[')) {
    const decl = new RegExp(
      `(?:const|let|var)\\s+${source.replace(/\$/g, '\\$')}\\b[^=]*=\\s*(\\[[^\\]]*\\])`,
    ).exec(text);
    source = decl?.[1];
  }
  if (!source) return null;
  const items = [...source.matchAll(/(['"])([^'"]*)\1/g)].map((s) => s[2]);
  const bare = source.replace(/(['"])[^'"]*\1/g, '').replace(/[\s[\],]/g, '');
  return bare === '' && items.length > 0 ? items : null;
}

function staticRefs(path, text) {
  const isCss = /\.css$/.test(path);
  const refs = [];
  for (const m of text.matchAll(new RegExp(`(?<![\\w-])${NAME}`, 'g'))) {
    const rest = text.slice(m.index + m[0].length);
    if (isCss && /^\s*:/.test(rest)) continue;
    const viaVar = /var\(\s*$/.test(text.slice(Math.max(0, m.index - 12), m.index));
    refs.push({ name: '--os-' + m[1], index: m.index, viaVar });
  }
  return refs;
}

function dynamicRefs(text) {
  return [...text.matchAll(/--os-\$\{\s*([A-Za-z_$][\w$]*)\s*\}([\w-]*)/g)].map((m) => {
    const items = iterated(text, m[1]);
    return { expr: m[0], index: m.index, names: items && items.map((i) => '--os-' + i + m[2]) };
  });
}

export async function checkTokenRefs(root) {
  const files = await sourceFiles(root);
  const texts = await Promise.all(files.map((f) => readFile(f, 'utf8').catch(() => '')));
  const declared = new Set(files.flatMap((f, i) => declaredIn(f, texts[i])));
  const result = { declared, checked: 0, viaVar: 0, missing: [], uncovered: [] };
  files.forEach((path, i) => {
    const text = texts[i];
    const file = relative(root, path);
    const note = (name, index) => {
      result.checked += 1;
      if (!declared.has(name)) result.missing.push({ file, line: lineOf(text, index), name });
    };
    for (const ref of staticRefs(path, text)) {
      note(ref.name, ref.index);
      if (ref.viaVar) result.viaVar += 1;
    }
    for (const ref of dynamicRefs(text)) {
      if (!ref.names)
        result.uncovered.push({ file, line: lineOf(text, ref.index), expr: ref.expr });
      else ref.names.forEach((name) => note(name, ref.index));
    }
  });
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const r = await checkTokenRefs(root);
  for (const m of r.missing) console.error(`${m.file}:${m.line}: ${m.name} is not declared`);
  for (const u of r.uncovered) console.log(`not covered: ${u.file}:${u.line} ${u.expr}`);
  const bad = r.missing.length;
  console.log(
    `token refs: ${r.checked} checked (${r.viaVar} in var()), ${r.declared.size} declared, ` +
      `${bad} unresolved, ${r.uncovered.length} not covered`,
  );
  process.exit(bad === 0 ? 0 : 1);
}
