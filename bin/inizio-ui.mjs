#!/usr/bin/env node
// inizio-ui: eject a component with a version stamp, show what changed upstream, merge it.
// Node built-ins only. diff and upgrade shell out to git, which every product has.
import { Buffer } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, posix, resolve } from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const PACKAGE_ROOT = fileURLToPath(new URL('..', import.meta.url));
const PACKAGE = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8'));
const PUBLIC_ENTRY = PACKAGE.name;
const MANIFEST = 'inizio-ui.json';
const releaseUrl = (v) => `https://github.com/IniZio/ui/releases/download/v${v}/inizio-ui-${v}.tgz`;
/** Behaviour scripts whose file name is not the component's name in kebab case. */
const BEHAVIOUR_OF = {
  FilterBar: 'filter',
  FilterChip: 'filter',
  Table: 'table-select',
  ToggleChips: 'toggle-chip',
};

class UsageError extends Error {}

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const escapeRegExp = (s) => s.replace(/[.*+?^$|()[\]{}\\]/g, '\\$&');

// What a component is made of, and how a copy is rendered. Pure functions of file contents.

/** The files eject copies for one rendering, as a package path and a name in the product folder. */
function planFiles(root, name, rendering) {
  const dir = `src/components/${name}`;
  if (!existsSync(join(root, dir, `${name}.tsx`))) {
    throw new UsageError(`No component named ${name}. Run inizio-ui list --available.`);
  }
  if (rendering === 'react') {
    return [
      { from: `${dir}/${name}.tsx`, to: `${name}.tsx` },
      { from: `${dir}/${name}.module.css`, to: `${name}.module.css` },
    ];
  }
  const behaviour = `src/behaviour/${BEHAVIOUR_OF[name] ?? kebab(name)}.ts`;
  return [
    { from: `${dir}/${name}.module.css`, to: `${name}.css` },
    { from: `${dir}/${name}.html`, to: `${name}.html` },
    { from: behaviour, to: posix.basename(behaviour) },
  ].filter((file) => existsSync(join(root, file.from)));
}

const MODULE_EXTENSIONS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

/** Relative imports that leave the copied files point at the package's public entry instead. */
function rewriteImports(code, from, plan) {
  return code.replace(
    /(\bfrom\s+|\bimport\s+)(['"])(\.\.?\/[^'"]+)\2/g,
    (_, keyword, quote, spec) => {
      const target = posix.join(posix.dirname(from), spec);
      const copied = plan.find((file) =>
        MODULE_EXTENSIONS.some((ext) => file.from === target + ext),
      );
      return keyword + quote + (copied ? './' + copied.to : PUBLIC_ENTRY) + quote;
    },
  );
}

const CLASS = /(?<![\w-])\.([A-Za-z_][\w-]*)/g;

/** The local class and keyframes names a CSS Module defines. */
function moduleLocals(css) {
  const classes = new Set([...css.matchAll(CLASS)].map((m) => m[1]));
  const keyframes = new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));
  return { classes, keyframes };
}

/** The build's naming rule with any prefix: root is <prefix>-<name>, x is <prefix>-<name>-x. */
const scoped = (prefix, name, local) =>
  local === 'root' ? `${prefix}-${kebab(name)}` : `${prefix}-${kebab(name)}-${kebab(local)}`;

/** A CSS Module as a plain stylesheet whose classes and keyframes carry the product prefix. */
function prefixCss(css, name, prefix) {
  const { classes, keyframes } = moduleLocals(css);
  let out = css.replace(CLASS, (whole, local) =>
    classes.has(local) ? '.' + scoped(prefix, name, local) : whole,
  );
  for (const frame of keyframes) {
    const word = new RegExp(
      String.raw`(@keyframes\s+|animation(?:-name)?:[^;]*?)(?<![\w-])${escapeRegExp(frame)}(?![\w-])`,
      'g',
    );
    out = out.replace(word, (_, head) => head + scoped(prefix, name, frame));
  }
  return out;
}

/** In markup or a script, this component's os-* names take the product prefix. Other os-* names stay. */
function prefixNames(text, name, prefix, css) {
  const pairs = [...moduleLocals(css).classes].map((local) => [
    scoped('os', name, local),
    scoped(prefix, name, local),
  ]);
  if (!pairs.length) return text;
  pairs.sort((a, b) => b[0].length - a[0].length);
  const lookup = new Map(pairs);
  const alternatives = pairs.map(([os]) => escapeRegExp(os)).join('|');
  return text.replace(new RegExp(String.raw`(?<![\w-])(?:${alternatives})(?![\w-])`, 'g'), (os) =>
    lookup.get(os),
  );
}

/** The text of every planned file as it lands in the product. */
async function render(root, plan, name, rendering, prefix) {
  const source = new Map();
  for (const file of plan) source.set(file.from, await readFile(join(root, file.from), 'utf8'));
  if (rendering === 'react') {
    return new Map(plan.map((f) => [f.to, rewriteImports(source.get(f.from), f.from, plan)]));
  }
  const css = source.get(`src/components/${name}/${name}.module.css`) ?? '';
  const one = (f) => {
    const text = source.get(f.from);
    if (f.to.endsWith('.css')) return prefixCss(text, name, prefix);
    const named = prefixNames(text, name, prefix, css);
    return f.to.endsWith('.ts') ? rewriteImports(named, f.from, plan) : named;
  };
  return new Map(plan.map((f) => [f.to, one(f)]));
}

// The product: its root, its manifest, and where an older version's source is found.

function productRoot() {
  let dir = process.cwd();
  while (!existsSync(join(dir, 'package.json'))) {
    const up = dirname(dir);
    if (up === dir)
      throw new UsageError('Run inizio-ui inside a product, beside its package.json.');
    dir = up;
  }
  return dir;
}

async function readManifest(root) {
  const path = join(root, MANIFEST);
  if (!existsSync(path)) return { package: PUBLIC_ENTRY, prefix: null, components: {} };
  return JSON.parse(await readFile(path, 'utf8'));
}

function writeManifest(root, manifest) {
  manifest.components = Object.fromEntries(Object.entries(manifest.components).sort());
  return writeFile(join(root, MANIFEST), JSON.stringify(manifest, null, 2) + '\n');
}

/** Where the product's package.json installs the package from, when that is a tarball. */
function installSource(root) {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const spec = pkg.dependencies?.[PUBLIC_ENTRY] ?? pkg.devDependencies?.[PUBLIC_ENTRY] ?? '';
  if (/^https?:/.test(spec)) return spec;
  if (spec.endsWith('.tgz')) return resolve(root, spec.replace(/^file:/, ''));
  return null;
}

function cacheRoot() {
  if (process.env.INIZIO_UI_CACHE) return process.env.INIZIO_UI_CACHE;
  return join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'inizio-ui');
}

/** Keeps the untouched package files of the installed version, so a later upgrade needs no network. */
async function remember(plan) {
  for (const file of plan) {
    const to = join(cacheRoot(), PACKAGE.version, file.from);
    await mkdir(dirname(to), { recursive: true });
    await writeFile(to, await readFile(join(PACKAGE_ROOT, file.from)));
  }
}

async function unpack(source, into) {
  let path = source;
  if (/^https?:/.test(source)) {
    const response = await globalThis.fetch(source);
    if (!response.ok) throw new UsageError(`Could not fetch ${source}: HTTP ${response.status}`);
    path = join(into, 'package.tgz');
    await writeFile(path, Buffer.from(await response.arrayBuffer()));
  }
  const tar = spawnSync('tar', ['-xzf', path, '-C', into, '--strip-components=1'], {
    encoding: 'utf8',
  });
  if (tar.status !== 0) throw new UsageError(`Could not unpack ${source}: ${tar.stderr}`);
}

/** A folder holding the package source of the stamped version: installed, cached, or unpacked. */
async function baseRoot(entry, plan, override) {
  if (entry.version === PACKAGE.version && !override) return PACKAGE_ROOT;
  const cached = join(cacheRoot(), entry.version);
  if (!override && plan.every((file) => existsSync(join(cached, file.from)))) return cached;
  const source = override ?? entry.source ?? releaseUrl(entry.version);
  await mkdir(cached, { recursive: true });
  await unpack(/^https?:/.test(source) ? source : resolve(source), cached);
  return cached;
}

// git, for the diff and the three-way merge.

function git(args, cwd) {
  const run = spawnSync('git', args, { encoding: 'utf8', cwd });
  if (run.error) throw new UsageError('inizio-ui needs git on the PATH: ' + run.error.message);
  return run;
}

async function writeTree(dir, files) {
  await mkdir(dir, { recursive: true });
  for (const [name, text] of files) await writeFile(join(dir, name), text);
}

async function inScratch(work) {
  const dir = await mkdtemp(join(tmpdir(), 'inizio-ui-'));
  try {
    return await work(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// Commands.

const fileIn = (root, entry, name) => join(root, entry.dir, name);
const readIfThere = async (path) => (existsSync(path) ? readFile(path, 'utf8') : null);

async function localEdits(root, entry) {
  const edited = [];
  for (const [name, file] of Object.entries(entry.files)) {
    const text = await readIfThere(fileIn(root, entry, name));
    if (text === null || sha256(text) !== file.sha256) edited.push(name);
  }
  return edited;
}

const stampFiles = (plan, texts) =>
  Object.fromEntries(plan.map((f) => [f.to, { from: f.from, sha256: sha256(texts.get(f.to)) }]));

async function eject(name, options) {
  const root = productRoot();
  const manifest = await readManifest(root);
  const prefix = options.prefix ?? manifest.prefix ?? 'app';
  if (manifest.prefix && manifest.prefix !== prefix) {
    throw new UsageError(
      `This product's prefix is ${manifest.prefix}. A product keeps one prefix.`,
    );
  }
  const existing = manifest.components[name];
  if (existing) {
    throw new UsageError(
      `${name} is already ejected from ${existing.version} in ${existing.dir}. Run inizio-ui upgrade ${name}.`,
    );
  }
  const rendering = options.html ? 'html' : 'react';
  const plan = planFiles(PACKAGE_ROOT, name, rendering);
  const dir = posix.join(options.to ?? 'src/ui', name);
  const clash = plan.find((f) => existsSync(join(root, dir, f.to)));
  if (clash) throw new UsageError(`${dir}/${clash.to} exists. Move it or pick another --to.`);
  const rendered = await render(PACKAGE_ROOT, plan, name, rendering, prefix);
  await writeTree(join(root, dir), rendered);
  await remember(plan);
  manifest.prefix = prefix;
  manifest.components[name] = {
    version: PACKAGE.version,
    source: installSource(root),
    rendering,
    dir,
    files: stampFiles(plan, rendered),
  };
  await writeManifest(root, manifest);
  for (const f of plan) console.log(`wrote ${dir}/${f.to}`);
  console.log(`stamped ${name} at ${PACKAGE.version} in ${MANIFEST}`);
}

function entryOf(manifest, name) {
  const entry = manifest.components[name];
  if (!entry) throw new UsageError(`${name} is not ejected. Run inizio-ui eject ${name}.`);
  return entry;
}

/** The copy as the stamped version renders it, and as the installed version renders it. */
async function sides(manifest, name, entry, override) {
  const basePlan = Object.entries(entry.files).map(([to, f]) => ({ from: f.from, to }));
  const from = await baseRoot(entry, basePlan, override);
  const base = await render(from, basePlan, name, entry.rendering, manifest.prefix);
  const nextPlan = planFiles(PACKAGE_ROOT, name, entry.rendering);
  const next = await render(PACKAGE_ROOT, nextPlan, name, entry.rendering, manifest.prefix);
  return { base, next, nextPlan };
}

async function upstreamDiff(manifest, name, entry, override) {
  const { base, next } = await sides(manifest, name, entry, override);
  return inScratch(async (dir) => {
    await writeTree(join(dir, 'a'), base);
    await writeTree(join(dir, 'b'), next);
    const prefixes = [`--src-prefix=${entry.version}/`, `--dst-prefix=${PACKAGE.version}/`];
    return git(['diff', '--no-index', '--no-color', ...prefixes, 'a', 'b'], dir).stdout;
  });
}

async function diff(name, options) {
  const root = productRoot();
  const manifest = await readManifest(root);
  for (const each of name ? [name] : Object.keys(manifest.components)) {
    const entry = entryOf(manifest, each);
    const edits = await localEdits(root, entry);
    const here = edits.length ? `changed here: ${edits.join(', ')}` : 'unchanged here';
    console.log(`${each}: stamped ${entry.version}, installed ${PACKAGE.version}, ${here}`);
    if (entry.version === PACKAGE.version) continue;
    const out = await upstreamDiff(manifest, each, entry, options.base);
    console.log(out || `no upstream change to ${each}`);
  }
}

const CONFLICT = /^(<{7}|={7}|>{7})( |$)/m;

/** One file's three-way merge, as merged text and a conflict count. */
function mergeFile(dir, labels, ours, base, next) {
  return inScratch(async () => {
    await writeTree(dir, [
      ['ours', ours],
      ['base', base],
      ['next', next],
    ]);
    const args = ['merge-file', '-p', '-L', 'yours', '-L', labels[0], '-L', labels[1]];
    const run = git([...args, 'ours', 'base', 'next'], dir);
    if (run.status < 0 || run.status > 127) throw new Error('git merge-file failed: ' + run.stderr);
    return { text: run.stdout, conflicts: run.status };
  });
}

async function mergeOne(path, to, sidesOf, labels, dir) {
  const ours = await readIfThere(path);
  const { base, next } = sidesOf;
  if (ours === null) {
    if (base.has(to)) return `${to}: deleted here, left deleted`;
    await writeFile(path, next.get(to));
    return `${to}: added upstream`;
  }
  const merged = await mergeFile(join(dir, to), labels, ours, base.get(to) ?? '', next.get(to));
  await writeFile(path, merged.text);
  return merged.conflicts ? `${to}: ${merged.conflicts} conflict(s)` : `${to}: merged`;
}

async function mergeAll(root, manifest, name, entry, options) {
  const both = await sides(manifest, name, entry, options.base);
  const labels = [`inizio-ui ${entry.version}`, `inizio-ui ${PACKAGE.version}`];
  const results = await inScratch(async (dir) => {
    const lines = [];
    for (const to of both.next.keys()) {
      lines.push(await mergeOne(fileIn(root, entry, to), to, both, labels, dir));
    }
    return lines;
  });
  for (const to of both.base.keys()) {
    if (!both.next.has(to)) results.push(`${to}: removed upstream, kept here`);
  }
  for (const line of results) console.log(line);
  return { conflicted: results.some((line) => line.endsWith('conflict(s)')), plan: both.nextPlan };
}

async function advance(root, manifest, name, entry, plan) {
  const texts = new Map();
  for (const f of plan) {
    const text = await readIfThere(fileIn(root, entry, f.to));
    if (text !== null) texts.set(f.to, text);
  }
  await remember(plan);
  const rest = { ...entry };
  delete rest.pending;
  manifest.components[name] = {
    ...rest,
    version: PACKAGE.version,
    source: installSource(root),
    files: stampFiles(
      plan.filter((f) => texts.has(f.to)),
      texts,
    ),
  };
  await writeManifest(root, manifest);
  console.log(`stamped ${name} at ${PACKAGE.version}`);
}

async function stillMarked(root, entry) {
  const marked = [];
  for (const name of Object.keys(entry.files)) {
    const text = await readIfThere(fileIn(root, entry, name));
    if (text !== null && CONFLICT.test(text)) marked.push(name);
  }
  return marked;
}

async function upgrade(name, options) {
  const root = productRoot();
  const manifest = await readManifest(root);
  const entry = entryOf(manifest, name);
  const plan = planFiles(PACKAGE_ROOT, name, entry.rendering);
  if (entry.pending === PACKAGE.version) {
    const marked = await stillMarked(root, entry);
    if (marked.length)
      throw new UsageError(`Resolve the conflict markers in ${marked.join(', ')}.`);
    return advance(root, manifest, name, entry, plan);
  }
  if (entry.version === PACKAGE.version) {
    console.log(
      `${name} is stamped at ${PACKAGE.version}, the installed version. Nothing to merge.`,
    );
    return;
  }
  const merged = await mergeAll(root, manifest, name, entry, options);
  if (!merged.conflicted) return advance(root, manifest, name, entry, merged.plan);
  manifest.components[name] = { ...entry, pending: PACKAGE.version };
  await writeManifest(root, manifest);
  console.log(
    `${name} stays stamped at ${entry.version}. Resolve the markers, then run inizio-ui upgrade ${name} again.`,
  );
  process.exitCode = 1;
}

async function listAvailable() {
  for (const name of (await readdir(join(PACKAGE_ROOT, 'src/components'))).sort()) {
    console.log(name);
  }
}

async function list(options) {
  if (options.available) return listAvailable();
  const root = productRoot();
  const manifest = await readManifest(root);
  const entries = Object.entries(manifest.components);
  if (!entries.length) console.log(`Nothing ejected. The installed package is ${PACKAGE.version}.`);
  for (const [name, entry] of entries) {
    const edited = (await localEdits(root, entry)).length ? 'changed here' : 'unchanged here';
    const installed =
      entry.version === PACKAGE.version ? 'current' : `${PACKAGE.version} installed`;
    const pending = entry.pending ? `, merge to ${entry.pending} unresolved` : '';
    console.log(
      [name, `${entry.version} (${installed}${pending})`, entry.rendering, entry.dir, edited].join(
        '\t',
      ),
    );
  }
}

const USAGE = [
  'usage: inizio-ui <command>',
  '',
  '  eject <Component> [--to dir] [--html] [--prefix p]  copy a component with a version stamp',
  '  diff [Component] [--base tarball]                    what changed upstream since the stamp',
  '  upgrade <Component> [--base tarball]                 three-way merge of the upstream change',
  '  list [--available]                                   ejected components, or every component',
].join('\n');

function componentName(name) {
  if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name)) {
    throw new UsageError('Name a component in PascalCase, such as Button.');
  }
  return name;
}

const COMMANDS = {
  eject: (name, options) => eject(componentName(name), options),
  diff: (name, options) => diff(name && componentName(name), options),
  upgrade: (name, options) => upgrade(componentName(name), options),
  list: (_, options) => list(options),
};

async function main(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      to: { type: 'string' },
      html: { type: 'boolean' },
      prefix: { type: 'string' },
      base: { type: 'string' },
      available: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, name] = positionals;
  if (values.help) return console.log(USAGE);
  if (!Object.hasOwn(COMMANDS, command ?? '')) throw new UsageError(USAGE);
  if (values.prefix !== undefined && !/^[a-z][a-z0-9-]*$/.test(values.prefix)) {
    throw new UsageError('A prefix is lower case letters, digits and hyphens, such as app.');
  }
  await COMMANDS[command](name, values);
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof UsageError) && !String(error?.code).startsWith('ERR_PARSE_ARGS')) {
    throw error;
  }
  console.error(error.message);
  process.exitCode = 2;
}
