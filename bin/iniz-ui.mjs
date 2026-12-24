#!/usr/bin/env node
// iniz-ui: eject a component with a version stamp, show what changed upstream, merge it.
// Node built-ins only. diff and upgrade shell out to git, which every product has.
import { Buffer } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, posix, relative, resolve } from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const PACKAGE_ROOT = fileURLToPath(new URL('..', import.meta.url));
const PACKAGE = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8'));
const PUBLIC_ENTRY = PACKAGE.name;
const MANIFEST = 'iniz-ui.json';
/** The release tag a version's tarball hangs on: v1.2.3, or pr-42 and main for build tarballs. */
function releaseTag(v) {
  const build = /-(pr)\.(\d+)\.g[0-9a-f]+$|-(main)\.g[0-9a-f]+$/.exec(v);
  if (!build) return `v${v}`;
  return build[1] ? `pr-${build[2]}` : 'main';
}
const releaseUrl = (v) =>
  `https://github.com/IniZio/ui/releases/download/${releaseTag(v)}/iniz-ui-${v}.tgz`;
const registryUrl = (v) => `https://registry.npmjs.org/${PUBLIC_ENTRY}/-/ui-${v}.tgz`;
/** The class every element of a React copy also carries, so the element defaults in scope.css reach it. */
const SCOPE_CLASS = 'os-scope';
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
const isUrl = (s) => /^https?:/.test(s);

// Versions, compared as semver. Build tarballs of one release name a branch and a commit, not an order.

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
const BUILD = /^(pr\.\d+|main)\.g[0-9a-f]+$/;

function parseVersion(v) {
  const m = SEMVER.exec(v);
  if (!m) throw new UsageError(`${v} is not a semver version.`);
  return { core: m.slice(1, 4).map(Number), pre: m[4] ?? '' };
}

function compareIdentifiers(a, b) {
  const [na, nb] = [/^\d+$/.test(a), /^\d+$/.test(b)];
  if (na && nb) return Math.sign(Number(a) - Number(b));
  if (na !== nb) return na ? -1 : 1;
  return a < b ? -1 : Number(a > b);
}

/** -1, 0 or 1 as a is lower, equal or higher in semver precedence than b. */
function compareVersions(a, b) {
  const [x, y] = [parseVersion(a), parseVersion(b)];
  for (let i = 0; i < 3; i++) if (x.core[i] !== y.core[i]) return Math.sign(x.core[i] - y.core[i]);
  if (!x.pre || !y.pre) return Number(!x.pre) - Number(!y.pre);
  return comparePrereleases(x.pre.split('.'), y.pre.split('.'));
}

/** Prerelease identifiers left to right; a shorter list that matches so far is lower. */
function comparePrereleases(xs, ys) {
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    const order = compareIdentifiers(xs[i], ys[i]);
    if (order) return order;
  }
  return Math.sign(xs.length - ys.length);
}

/** How the installed package stands to a stamped version: same, newer, older or unordered. */
function installedAgainst(stamp) {
  if (stamp === PACKAGE.version) return 'same';
  const [x, y] = [parseVersion(PACKAGE.version), parseVersion(stamp)];
  const sameCore = x.core.join('.') === y.core.join('.');
  if (sameCore && BUILD.test(x.pre) && BUILD.test(y.pre)) return 'unordered';
  return compareVersions(PACKAGE.version, stamp) < 0 ? 'older' : 'newer';
}

const olderAdvice = (stamp) =>
  `Install ${stamp} or newer (the lockfile may be behind ${MANIFEST}: run the package manager's install), then run it again.`;

// What a component is made of, and how a copy is rendered. Pure functions of file contents.

const MODULE_EXTENSIONS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];
const RELATIVE_IMPORT = /(\bfrom\s+|\bimport\s+)(['"])(\.\.?\/[^'"]+)\2/g;

/** The package path of the module a relative import names, or undefined. */
const moduleAt = (root, target) =>
  MODULE_EXTENSIONS.map((ext) => target + ext).find(
    (path) => existsSync(join(root, path)) && statSync(join(root, path)).isFile(),
  );

/** The modules of the component's own folder that one file imports. */
function ownImports(root, dir, from) {
  if (from.endsWith('.css')) return [];
  return [...readFileSync(join(root, from), 'utf8').matchAll(RELATIVE_IMPORT)]
    .map((found) => posix.join(posix.dirname(from), found[3]))
    .filter((target) => target.startsWith(`${dir}/`))
    .flatMap((target) => moduleAt(root, target) ?? []);
}

/** A React component's first files, and every file of its own folder that they import, directly or through another. */
function ownFiles(root, dir, first) {
  const plan = first.map((to) => ({ from: `${dir}/${to}`, to }));
  for (const { from } of plan) {
    for (const found of ownImports(root, dir, from))
      if (!plan.some((file) => file.from === found))
        plan.push({ from: found, to: posix.relative(dir, found) });
  }
  return plan;
}

/** The files eject copies for one rendering, as a package path and a name in the product folder. */
function planFiles(root, name, rendering) {
  const dir = `src/components/${name}`;
  if (!existsSync(join(root, dir, `${name}.tsx`))) {
    throw new UsageError(`No component named ${name}. Run iniz-ui list --available.`);
  }
  if (rendering === 'react') {
    return ownFiles(root, dir, [`${name}.tsx`, `${name}.module.css`]);
  }
  const behaviour = `src/behaviour/${BEHAVIOUR_OF[name] ?? kebab(name)}.ts`;
  return [
    { from: `${dir}/${name}.module.css`, to: `${name}.css` },
    { from: `${dir}/${name}.html`, to: `${name}.html` },
    { from: behaviour, to: posix.basename(behaviour) },
  ].filter((file) => existsSync(join(root, file.from)));
}

/** Relative imports that leave the copied files point at the package's public entry instead. */
function rewriteImports(code, from, plan) {
  const here = plan.find((file) => file.from === from)?.to ?? '';
  return code.replace(RELATIVE_IMPORT, (_, keyword, quote, spec) => {
    const target = posix.join(posix.dirname(from), spec);
    const copied = plan.find((file) => MODULE_EXTENSIONS.some((ext) => file.from === target + ext));
    if (!copied) return keyword + quote + PUBLIC_ENTRY + quote;
    const path = posix.relative(posix.dirname(here), copied.to).replace(/\.tsx?$/, '');
    return keyword + quote + (path.startsWith('.') ? path : './' + path) + quote;
  });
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

/** A React copy's CSS Module with every local class composing the scope class, which the bundler adds beside the hashed name. */
function optIn(css) {
  const rules = [...moduleLocals(css).classes].map(
    (local) => `.${local} {\n  composes: ${SCOPE_CLASS} from global;\n}\n`,
  );
  return rules.join('') + '\n' + css;
}

/** In an HTML copy's markup, a class attribute naming this component's classes and no os-* class gains the scope class. */
function optInMarkup(html, prefix, name) {
  const own = new RegExp(
    String.raw`(?<![\w-])${escapeRegExp(scoped(prefix, name, 'root'))}(?![\w])`,
  );
  return html.replace(/\bclass="([^"]*)"/g, (whole, list) =>
    own.test(list) && !/(^|\s)os-/.test(list) ? `class="${SCOPE_CLASS} ${list}"` : whole,
  );
}

/** The text of every planned file as it lands in the product. */
async function render(root, plan, name, rendering, prefix) {
  const source = new Map();
  for (const file of plan) source.set(file.from, await readFile(join(root, file.from), 'utf8'));
  if (rendering === 'react') {
    const one = (f) =>
      f.to.endsWith('.module.css')
        ? optIn(source.get(f.from))
        : rewriteImports(source.get(f.from), f.from, plan);
    return new Map(plan.map((f) => [f.to, one(f)]));
  }
  const css = source.get(`src/components/${name}/${name}.module.css`) ?? '';
  const one = (f) => {
    const text = source.get(f.from);
    if (f.to.endsWith('.css')) return prefixCss(text, name, prefix);
    const named = prefixNames(text, name, prefix, css);
    if (f.to.endsWith('.html')) return optInMarkup(named, prefix, name);
    return f.to.endsWith('.ts') ? rewriteImports(named, f.from, plan) : named;
  };
  return new Map(plan.map((f) => [f.to, one(f)]));
}

// The product: its root, its manifest, and where an older version's source is found.

/**
 * The product is the nearest folder at or above the start that holds iniz-ui.json. The search stops at the
 * repository root. With none, it is the nearest folder holding package.json, where eject creates the manifest.
 */
function findProduct(start) {
  let packageDir = null;
  for (let dir = start; ; dir = dirname(dir)) {
    if (existsSync(join(dir, MANIFEST))) return { root: dir, start, found: true };
    packageDir ??= existsSync(join(dir, 'package.json')) ? dir : null;
    if (existsSync(join(dir, '.git')) || dirname(dir) === dir) {
      if (!packageDir) {
        throw new UsageError(
          `No package.json in ${start} or any folder above it. Run iniz-ui inside a product, or pass --cwd <product folder>.`,
        );
      }
      return { root: packageDir, start, found: false, stop: dir };
    }
  }
}

const SKIP = new Set(['node_modules', 'dist', 'build']);

/** Folders up to four levels below dir that hold a manifest, for a hint. */
async function manifestsBelow(dir, depth = 4) {
  if (depth === 0) return [];
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
    const sub = join(dir, entry.name);
    if (existsSync(join(sub, MANIFEST))) found.push(sub);
    found.push(...(await manifestsBelow(sub, depth - 1)));
  }
  return found;
}

/** The product's manifest, or a message that says where it looked and where manifests are. */
async function requireManifest(product) {
  if (product.found) return readManifest(product.root);
  const where =
    product.stop === product.start
      ? product.start
      : `${product.start} or any folder above it up to ${product.stop}`;
  const below = (await manifestsBelow(product.start)).slice(0, 5);
  const lines = [`No ${MANIFEST} in ${where}, so nothing is ejected here.`];
  if (below.length) {
    lines.push('Found:', ...below.map((d) => '  ' + relative(product.start, join(d, MANIFEST))));
    lines.push(`Run iniz-ui in that folder, or pass --cwd ${relative(product.start, below[0])}.`);
  } else {
    lines.push('iniz-ui eject <Component> creates it.');
  }
  throw new UsageError(lines.join('\n'));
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

/**
 * Where the product installs the package from, when every machine can fetch it there: an http(s) URL.
 * A registry install or a local tarball records nothing; the version locates the release, and eject fills the cache.
 */
function portableSource(root) {
  const path = join(root, 'package.json');
  const pkg = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const spec = pkg.dependencies?.[PUBLIC_ENTRY] ?? pkg.devDependencies?.[PUBLIC_ENTRY] ?? '';
  return isUrl(spec) ? spec : undefined;
}

function cacheRoot() {
  if (process.env.INIZ_UI_CACHE) return process.env.INIZ_UI_CACHE;
  return join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'iniz-ui');
}

/** Keeps the untouched package files of the installed version, so a later upgrade needs no network. */
async function remember(plan) {
  for (const file of plan) {
    const to = join(cacheRoot(), PACKAGE.version, file.from);
    await mkdir(dirname(to), { recursive: true });
    await writeFile(to, await readFile(join(PACKAGE_ROOT, file.from)));
  }
}

/** Unpacks the package tarball at a URL or path into the cache folder. Resolves null, or why it could not. */
/** Downloads a URL to a file. Resolves null, or why it could not. */
async function download(url, path) {
  let response;
  try {
    response = await globalThis.fetch(url, { signal: globalThis.AbortSignal.timeout(30_000) });
  } catch (error) {
    return `could not fetch (${error.cause?.code ?? error.message})`;
  }
  if (!response.ok) return `HTTP ${response.status}`;
  await writeFile(path, Buffer.from(await response.arrayBuffer()));
  return null;
}

function unpackInto(place, version, cached) {
  return inScratch(async (dir) => {
    const path = isUrl(place) ? join(dir, 'package.tgz') : resolve(place);
    const missing = isUrl(place)
      ? await download(place, path)
      : !existsSync(path) && 'no such file';
    if (missing) return missing;
    const into = join(dir, 'package');
    await mkdir(into);
    const tar = spawnSync('tar', ['-xzf', path, '-C', into, '--strip-components=1'], {
      encoding: 'utf8',
    });
    if (tar.status !== 0) return 'not a gzipped tarball';
    const pkg = join(into, 'package.json');
    const found = existsSync(pkg) ? JSON.parse(await readFile(pkg, 'utf8')) : {};
    if (found.name !== PUBLIC_ENTRY || found.version !== version) {
      const held = found.name ? `${found.name} ${found.version}` : 'no package';
      return `it holds ${held}, not ${version}`;
    }
    await rm(cached, { recursive: true, force: true });
    await mkdir(dirname(cached), { recursive: true });
    await cp(into, cached, { recursive: true });
    return null;
  });
}

/** Where any machine can fetch a stamped version: the URL the product installs from, the release, the registry. */
function remotePlaces(entry) {
  const registry = parseVersion(entry.version).pre ? null : registryUrl(entry.version);
  return [...new Set([entry.source, releaseUrl(entry.version), registry].filter(Boolean))];
}

/** A folder holding the package source of the stamped version: installed, cached, or unpacked. */
async function baseRoot(entry, plan, override) {
  if (entry.version === PACKAGE.version && !override) return PACKAGE_ROOT;
  const cached = join(cacheRoot(), entry.version);
  if (!override && plan.every((file) => existsSync(join(cached, file.from)))) return cached;
  const tried = override ? [] : [`${cached}: not in the cache`];
  for (const place of override ? [override] : remotePlaces(entry)) {
    const why = await unpackInto(place, entry.version, cached);
    if (!why) return cached;
    tried.push(`${place}: ${why}`);
  }
  throw new UsageError(
    [
      `Could not find ${PUBLIC_ENTRY} ${entry.version}, the version the copy is stamped at. Tried:`,
      ...tried.map((line) => '  ' + line),
      `Pass --base <tarball or URL of ${PUBLIC_ENTRY} ${entry.version}>, such as the tarball it was installed from.`,
    ].join('\n'),
  );
}

/** The product's own Prettier as (text, path) => text, or the identity when the product has none. */
async function productFormatter(root) {
  let prettier;
  try {
    const found = createRequire(join(root, 'package.json')).resolve('prettier');
    const mod = await import(pathToFileURL(found).href);
    prettier = mod.default ?? mod;
  } catch {
    return async (text) => text;
  }
  const ignorePath = join(root, '.prettierignore');
  return async (text, path) => {
    const info = await prettier.getFileInfo(path, { ignorePath });
    if (info.ignored || !info.inferredParser) return text;
    const options = (await prettier.resolveConfig(path)) ?? {};
    return prettier.format(text, { ...options, filepath: path });
  };
}

/** Every rendered file as the product's formatter writes it in the copy's folder. */
async function formatted(format, dir, files) {
  const out = new Map();
  for (const [name, text] of files) out.set(name, await format(text, join(dir, name)));
  return out;
}

// git, for the diff and the three-way merge.

function git(args, cwd) {
  const run = spawnSync('git', args, { encoding: 'utf8', cwd });
  if (run.error) throw new UsageError('iniz-ui needs git on the PATH: ' + run.error.message);
  return run;
}

async function writeTree(dir, files) {
  await mkdir(dir, { recursive: true });
  for (const [name, text] of files) {
    await mkdir(dirname(join(dir, name)), { recursive: true });
    await writeFile(join(dir, name), text);
  }
}

async function inScratch(work) {
  const dir = await mkdtemp(join(tmpdir(), 'iniz-ui-'));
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

async function eject(product, name, options) {
  const { root } = product;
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
      `${name} is already ejected from ${existing.version} in ${existing.dir}. Run iniz-ui upgrade ${name}.`,
    );
  }
  const rendering = options.html ? 'html' : 'react';
  const plan = planFiles(PACKAGE_ROOT, name, rendering);
  const dir = posix.join(options.to ?? 'src/ui', name);
  const clash = plan.find((f) => existsSync(join(root, dir, f.to)));
  if (clash) throw new UsageError(`${dir}/${clash.to} exists. Move it or pick another --to.`);
  const format = await productFormatter(root);
  const rendered = await formatted(
    format,
    join(root, dir),
    await render(PACKAGE_ROOT, plan, name, rendering, prefix),
  );
  await writeTree(join(root, dir), rendered);
  await remember(plan);
  manifest.prefix = prefix;
  manifest.components[name] = {
    version: PACKAGE.version,
    source: portableSource(root),
    rendering,
    dir,
    files: stampFiles(plan, rendered),
  };
  await writeManifest(root, manifest);
  for (const f of plan) console.log(`wrote ${dir}/${f.to}`);
  const at = relative(product.start, join(root, MANIFEST));
  console.log(`stamped ${name} at ${PACKAGE.version} in ${at}`);
}

function entryOf(manifest, name) {
  const entry = manifest.components[name];
  if (!entry) throw new UsageError(`${name} is not ejected. Run iniz-ui eject ${name}.`);
  return entry;
}

/** The copy as the stamped version renders it, and as the installed version renders it, both in the product's format. */
async function sides(root, manifest, name, entry, override) {
  const format = await productFormatter(root);
  const folder = join(root, entry.dir);
  const basePlan = Object.entries(entry.files).map(([to, f]) => ({ from: f.from, to }));
  const from = await baseRoot(entry, basePlan, override);
  const base = await render(from, basePlan, name, entry.rendering, manifest.prefix);
  const nextPlan = planFiles(PACKAGE_ROOT, name, entry.rendering);
  const next = await render(PACKAGE_ROOT, nextPlan, name, entry.rendering, manifest.prefix);
  return {
    base: await formatted(format, folder, base),
    next: await formatted(format, folder, next),
    nextPlan,
  };
}

async function upstreamDiff(root, manifest, name, entry, override) {
  const { base, next } = await sides(root, manifest, name, entry, override);
  return inScratch(async (dir) => {
    const [from, to] = [entry.version, PACKAGE.version];
    await writeTree(join(dir, from), base);
    await writeTree(join(dir, to), next);
    return git(['diff', '--no-index', '--no-color', '--no-prefix', from, to], dir).stdout;
  });
}

async function diff(product, name, options) {
  const { root } = product;
  const manifest = await requireManifest(product);
  for (const each of name ? [name] : Object.keys(manifest.components)) {
    const entry = entryOf(manifest, each);
    const edits = await localEdits(root, entry);
    const here = edits.length ? `changed here: ${edits.join(', ')}` : 'unchanged here';
    const standing = installedAgainst(entry.version);
    if (standing === 'older') {
      console.log(
        `${each}: stamped ${entry.version}, installed ${PACKAGE.version}, which is older than the stamp, ${here}. ${olderAdvice(entry.version)}`,
      );
      process.exitCode = 1;
      continue;
    }
    console.log(`${each}: stamped ${entry.version}, installed ${PACKAGE.version}, ${here}`);
    if (standing === 'same') continue;
    const out = await upstreamDiff(root, manifest, each, entry, options.base);
    console.log(out || `no upstream change to ${each}`);
  }
}

const CONFLICT = /^(<{7}|\|{7}|={7}|>{7})( |$)/m;

/** One file's three-way merge, with the base shown in conflicts, as merged text and a conflict count. */
function mergeFile(dir, labels, ours, base, next) {
  return inScratch(async () => {
    await writeTree(dir, [
      ['ours', ours],
      ['base', base],
      ['next', next],
    ]);
    const args = ['merge-file', '-p', '--diff3', '-L', 'yours', '-L', labels[0], '-L', labels[1]];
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
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, next.get(to));
    return `${to}: added upstream`;
  }
  const merged = await mergeFile(join(dir, to), labels, ours, base.get(to) ?? '', next.get(to));
  await writeFile(path, merged.text);
  return merged.conflicts ? `${to}: ${merged.conflicts} conflict(s)` : `${to}: merged`;
}

async function mergeAll(root, manifest, name, entry, options) {
  const both = await sides(root, manifest, name, entry, options.base);
  const labels = [`iniz-ui ${entry.version}`, `iniz-ui ${PACKAGE.version}`];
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
  const format = await productFormatter(root);
  const upstream = await formatted(
    format,
    join(root, entry.dir),
    await render(PACKAGE_ROOT, plan, name, entry.rendering, manifest.prefix),
  );
  await remember(plan);
  const rest = { ...entry };
  delete rest.pending;
  manifest.components[name] = {
    ...rest,
    version: PACKAGE.version,
    source: portableSource(root),
    files: stampFiles(plan, upstream),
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

async function upgrade(product, name, options) {
  const { root } = product;
  const manifest = await requireManifest(product);
  const entry = entryOf(manifest, name);
  const plan = planFiles(PACKAGE_ROOT, name, entry.rendering);
  if (entry.pending === PACKAGE.version) {
    const marked = await stillMarked(root, entry);
    if (marked.length)
      throw new UsageError(`Resolve the conflict markers in ${marked.join(', ')}.`);
    return advance(root, manifest, name, entry, plan);
  }
  const standing = installedAgainst(entry.version);
  if (standing === 'same') {
    console.log(
      `${name} is stamped at ${PACKAGE.version}, the installed version. Nothing to merge.`,
    );
    return;
  }
  if (standing === 'older') {
    throw new UsageError(
      `${name} is stamped at ${entry.version}, but the installed ${PUBLIC_ENTRY} is ${PACKAGE.version}, which is older. Merging would revert the changes between them, so nothing changed. ${olderAdvice(entry.version)}`,
    );
  }
  if (standing === 'unordered') {
    console.log(
      `iniz-ui cannot tell whether ${PACKAGE.version} is newer than ${entry.version}: build tarballs of one release carry no order. Merging as an upgrade.`,
    );
  }
  const merged = await mergeAll(root, manifest, name, entry, options);
  if (!merged.conflicted) return advance(root, manifest, name, entry, merged.plan);
  manifest.components[name] = { ...entry, pending: PACKAGE.version };
  await writeManifest(root, manifest);
  console.log(
    `${name} stays stamped at ${entry.version}. Resolve the markers, then run iniz-ui upgrade ${name} again.`,
  );
  process.exitCode = 1;
}

async function listAvailable() {
  for (const name of (await readdir(join(PACKAGE_ROOT, 'src/components'))).sort()) {
    console.log(name);
  }
}

const STANDING = {
  same: () => 'current',
  newer: () => `${PACKAGE.version} installed`,
  unordered: () => `${PACKAGE.version} installed`,
  older: () => `${PACKAGE.version} installed, older than the stamp`,
};

async function list(product) {
  const { root } = product;
  const manifest = await requireManifest(product);
  const entries = Object.entries(manifest.components);
  if (!entries.length) console.log(`Nothing ejected. The installed package is ${PACKAGE.version}.`);
  for (const [name, entry] of entries) {
    const edited = (await localEdits(root, entry)).length ? 'changed here' : 'unchanged here';
    const installed = STANDING[installedAgainst(entry.version)]();
    const pending = entry.pending ? `, merge to ${entry.pending} unresolved` : '';
    console.log(
      [name, `${entry.version} (${installed}${pending})`, entry.rendering, entry.dir, edited].join(
        '\t',
      ),
    );
  }
}

const USAGE = [
  'usage: iniz-ui <command> [--cwd dir]',
  '',
  '  eject <Component> [--to dir] [--html] [--prefix p]  copy a component with a version stamp',
  '  diff [Component] [--base tarball|url]                what changed upstream since the stamp',
  '  upgrade <Component> [--base tarball|url]             three-way merge of the upstream change',
  '  list [--available]                                   ejected components, or every component',
  '',
  '  The manifest is the nearest iniz-ui.json at or above the folder, up to the repository root.',
  '  --cwd runs as if started in dir.',
].join('\n');

function componentName(name) {
  if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name)) {
    throw new UsageError('Name a component in PascalCase, such as Button.');
  }
  return name;
}

const COMMANDS = {
  eject: (product, name, options) => eject(product(), componentName(name), options),
  diff: (product, name, options) => diff(product(), name && componentName(name), options),
  upgrade: (product, name, options) => upgrade(product(), componentName(name), options),
  list: (product, _, options) => (options.available ? listAvailable() : list(product())),
};

function startFolder(cwd) {
  const dir = resolve(cwd ?? process.cwd());
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    throw new UsageError(`--cwd ${cwd} is not a folder.`);
  }
  return dir;
}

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
      cwd: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, name] = positionals;
  if (values.help) return console.log(USAGE);
  if (!Object.hasOwn(COMMANDS, command ?? '')) throw new UsageError(USAGE);
  if (values.prefix !== undefined && !/^[a-z][a-z0-9-]*$/.test(values.prefix)) {
    throw new UsageError('A prefix is lower case letters, digits and hyphens, such as app.');
  }
  const start = startFolder(values.cwd);
  await COMMANDS[command](() => findProduct(start), name, values);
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
