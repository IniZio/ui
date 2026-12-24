import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { after, before, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const BIN = join(root, 'bin/iniz-ui.mjs');

let scratch;
before(async () => {
  scratch = await mkdtemp(join(tmpdir(), 'eject-test-'));
});
after(() => rm(scratch, { recursive: true, force: true }));

/** Runs a package's bin in a product folder, with its own empty cache. */
function run(bin, cwd, args, cache = join(cwd, '.cache')) {
  const out = spawnSync(process.execPath, [bin, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, INIZ_UI_CACHE: cache },
  });
  return { code: out.status, out: out.stdout + out.stderr };
}

async function product(dir) {
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'package.json'), '{"name":"product","private":true}\n');
  return dir;
}

/** A package of one version holding Button only, edited by `change`. */
async function fakePackage(version, change = (text) => text) {
  const dir = join(scratch, 'pkg-' + version);
  await mkdir(join(dir, 'bin'), { recursive: true });
  await cp(BIN, join(dir, 'bin/iniz-ui.mjs'));
  await writeFile(join(dir, 'package.json'), JSON.stringify({ name: '@iniz/ui', version }));
  const from = join(root, 'src/components/Button');
  const to = join(dir, 'src/components/Button');
  await mkdir(to, { recursive: true });
  for (const name of ['Button.tsx', 'Button.module.css', 'Button.html']) {
    const text = await readFile(join(from, name), 'utf8');
    await writeFile(join(to, name), name === 'Button.tsx' ? change(text) : text);
  }
  return { dir, bin: join(dir, 'bin/iniz-ui.mjs') };
}

const manifestOf = async (dir) => JSON.parse(await readFile(join(dir, 'iniz-ui.json'), 'utf8'));
const buttonIn = (dir) => join(dir, 'src/ui/Button/Button.tsx');
const replaceIn = async (path, from, to) => {
  const text = await readFile(path, 'utf8');
  assert.ok(text.includes(from), from);
  await writeFile(path, text.replace(from, to));
};

const PRODUCT_EDIT = ["type = 'button',", "type = 'submit',"];
const UPSTREAM_EDIT = ['name="status-run"', 'name="spinner"'];

test('every component ejects for React and the copies type-check against the public entry', async () => {
  const dir = join(root, 'node_modules/.cache/eject-check');
  await rm(dir, { recursive: true, force: true });
  await product(dir);
  await mkdir(join(dir, 'node_modules/@iniz'), { recursive: true });
  await symlink(root, join(dir, 'node_modules/@iniz/ui'));
  const names = run(BIN, dir, ['list', '--available']).out.trim().split('\n');
  assert.ok(names.includes('Button') && names.length > 40);
  assert.ok(
    !names.includes('Scope'),
    'a component named Scope would take os-scope from ejected copies',
  );
  for (const name of names) assert.equal(run(BIN, dir, ['eject', name]).code, 0, name);
  const compilerOptions = JSON.parse(
    await readFile(join(root, 'tsconfig.json'), 'utf8'),
  ).compilerOptions;
  await writeFile(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { ...compilerOptions, types: ['vite/client'] },
      include: ['src'],
    }),
  );
  const tsc = spawnSync(join(root, 'node_modules/.bin/tsc'), ['-p', dir], { encoding: 'utf8' });
  assert.equal(tsc.status, 0, tsc.stdout);
  const ejected = await readFile(join(dir, 'src/ui/Button/Button.tsx'), 'utf8');
  assert.match(ejected, /from '@iniz\/ui'/);
  assert.doesNotMatch(ejected, /from '\.\.\//);
  const model = await readFile(join(dir, 'src/ui/DataTable/engine/model.ts'), 'utf8');
  assert.match(model, /from '\.\/types'/);
  assert.doesNotMatch(model, /@iniz\/ui/);
  await rm(dir, { recursive: true, force: true });
});

test('an HTML eject renames the component classes and keyframes to the product prefix', async () => {
  const dir = await product(join(scratch, 'html'));
  const result = run(BIN, dir, ['eject', 'Button', '--html', '--prefix', 'acme']);
  assert.equal(result.code, 0, result.out);
  assert.deepEqual((await readdir(join(dir, 'src/ui/Button'))).sort(), [
    'Button.css',
    'Button.html',
  ]);
  const css = await readFile(join(dir, 'src/ui/Button/Button.css'), 'utf8');
  const html = await readFile(join(dir, 'src/ui/Button/Button.html'), 'utf8');
  assert.match(css, /\.acme-button\[data-variant/);
  assert.match(css, /@keyframes acme-button-turn/);
  assert.match(css, /animation: acme-button-turn /);
  assert.doesNotMatch(css, /\.(root|glyph|keys)\b/);
  assert.match(html, /class="os-icon acme-button-glyph"/);
  assert.doesNotMatch(html, /os-button/);
  const menu = run(BIN, dir, ['eject', 'Menu', '--html']);
  assert.equal(menu.code, 0, menu.out);
  assert.match(await readFile(join(dir, 'src/ui/Menu/menu.ts'), 'utf8'), /from '@iniz\/ui'/);
  assert.equal(run(BIN, dir, ['eject', 'Tabs', '--prefix', 'other']).code, 2);
});

test('eject refuses a component twice, a name the package lacks, and a file it would overwrite', async () => {
  const dir = await product(join(scratch, 'refuse'));
  assert.equal(run(BIN, dir, ['eject', 'Button']).code, 0);
  assert.match(run(BIN, dir, ['eject', 'Button']).out, /already ejected/);
  assert.equal(run(BIN, dir, ['eject', 'Nope']).code, 2);
  await mkdir(join(dir, 'src/ui/Badge'), { recursive: true });
  await writeFile(join(dir, 'src/ui/Badge/Badge.tsx'), 'mine');
  assert.equal(run(BIN, dir, ['eject', 'Badge']).code, 2);
  assert.equal(await readFile(join(dir, 'src/ui/Badge/Badge.tsx'), 'utf8'), 'mine');
});

test('diff shows only the upstream change, and upgrade merges it with the product change', async () => {
  const one = await fakePackage('1.0.0');
  const two = await fakePackage('2.0.0', (t) => t.replace(...UPSTREAM_EDIT));
  const dir = await product(join(scratch, 'clean'));
  assert.equal(run(one.bin, dir, ['eject', 'Button']).code, 0);
  await replaceIn(buttonIn(dir), ...PRODUCT_EDIT);

  const listed = run(two.bin, dir, ['list']).out;
  assert.match(
    listed,
    /Button\t1\.0\.0 \(2\.0\.0 installed\)\treact\tsrc\/ui\/Button\tchanged here/,
  );
  const diff = run(two.bin, dir, ['diff', 'Button']);
  assert.equal(diff.code, 0, diff.out);
  assert.match(diff.out, /^--- 1\.0\.0\/Button\.tsx\n\+\+\+ 2\.0\.0\/Button\.tsx$/m);
  assert.match(diff.out, /^-.*name="status-run".*\n\+.*name="spinner"/m);
  assert.doesNotMatch(diff.out, /submit/);

  const upgrade = run(two.bin, dir, ['upgrade', 'Button']);
  assert.equal(upgrade.code, 0, upgrade.out);
  const merged = await readFile(buttonIn(dir), 'utf8');
  assert.ok(merged.includes("type = 'submit',") && merged.includes('name="spinner"'));
  assert.equal((await manifestOf(dir)).components.Button.version, '2.0.0');
  assert.match(run(two.bin, dir, ['upgrade', 'Button']).out, /Nothing to merge/);
  assert.match(
    run(two.bin, dir, ['list']).out,
    /Button\t2\.0\.0 \(current\)\treact\tsrc\/ui\/Button\tchanged here/,
  );
});

test('a conflicting upgrade leaves markers and the old stamp until the product resolves it', async () => {
  const one = await fakePackage('1.0.0');
  const three = await fakePackage('3.0.0', (t) => t.replace(PRODUCT_EDIT[0], "type = 'reset',"));
  const dir = await product(join(scratch, 'conflict'));
  assert.equal(run(one.bin, dir, ['eject', 'Button']).code, 0);
  await replaceIn(buttonIn(dir), ...PRODUCT_EDIT);

  const upgrade = run(three.bin, dir, ['upgrade', 'Button']);
  assert.equal(upgrade.code, 1, upgrade.out);
  const marked = await readFile(buttonIn(dir), 'utf8');
  assert.match(
    marked,
    /<{7} yours\n {2}type = 'submit',\n\|{7} iniz-ui 1\.0\.0\n {2}type = 'button',\n={7}\n {2}type = 'reset',\n>{7} iniz-ui 3\.0\.0/,
  );
  let stamp = (await manifestOf(dir)).components.Button;
  assert.deepEqual([stamp.version, stamp.pending], ['1.0.0', '3.0.0']);
  assert.equal(run(three.bin, dir, ['upgrade', 'Button']).code, 2);

  await writeFile(buttonIn(dir), marked.replace(/<{7}[^]*?>{7}[^\n]*\n/, "  type = 'submit',\n"));
  assert.equal(run(three.bin, dir, ['upgrade', 'Button']).code, 0);
  stamp = (await manifestOf(dir)).components.Button;
  assert.deepEqual([stamp.version, stamp.pending], ['3.0.0', undefined]);
});

test('with an empty cache the stamped source comes from a tarball, with no network', async () => {
  const one = await fakePackage('1.0.0');
  const two = await fakePackage('2.0.0', (t) => t.replace(...UPSTREAM_EDIT));
  const tarball = join(scratch, 'one.tgz');
  const staged = join(scratch, 'staged');
  await rm(staged, { recursive: true, force: true });
  await cp(one.dir, join(staged, 'package'), { recursive: true });
  execFileSync('tar', ['-czf', tarball, '-C', staged, 'package']);

  const dir = await product(join(scratch, 'tarball'));
  assert.equal(run(one.bin, dir, ['eject', 'Button'], join(scratch, 'cache-a')).code, 0);
  const empty = join(scratch, 'cache-b');
  assert.equal(run(two.bin, dir, ['diff', 'Button'], empty).code, 2);
  const diff = run(two.bin, dir, ['diff', 'Button', '--base', tarball], empty);
  assert.equal(diff.code, 0, diff.out);
  assert.match(diff.out, /^\+.*name="spinner"/m);
});

test('upgrade refuses a downgrade, and diff and list say the installed version is older', async () => {
  const one = await fakePackage('1.0.0');
  const two = await fakePackage('2.0.0', (t) => t.replace(...UPSTREAM_EDIT));
  const dir = await product(join(scratch, 'downgrade'));
  assert.equal(run(two.bin, dir, ['eject', 'Button']).code, 0);
  await replaceIn(buttonIn(dir), ...PRODUCT_EDIT);
  const before = await readFile(buttonIn(dir), 'utf8');

  const upgrade = run(one.bin, dir, ['upgrade', 'Button']);
  assert.equal(upgrade.code, 2, upgrade.out);
  assert.match(upgrade.out, /stamped at 2\.0\.0/);
  assert.match(upgrade.out, /installed @iniz\/ui is 1\.0\.0, which is older/);
  assert.match(upgrade.out, /Install 2\.0\.0 or newer/);
  assert.doesNotMatch(upgrade.out, /merged/);
  assert.equal(await readFile(buttonIn(dir), 'utf8'), before);
  assert.equal((await manifestOf(dir)).components.Button.version, '2.0.0');

  const diff = run(one.bin, dir, ['diff', 'Button']);
  assert.equal(diff.code, 1, diff.out);
  assert.match(diff.out, /installed 1\.0\.0, which is older than the stamp/);
  assert.doesNotMatch(diff.out, /^[-+]/m);
  assert.match(
    run(one.bin, dir, ['list']).out,
    /2\.0\.0 \(1\.0\.0 installed, older than the stamp\)/,
  );
});

test('versions compare as semver, prerelease tags included', async () => {
  const release = await fakePackage('4.0.0');
  const rc1 = await fakePackage('4.0.0-rc.1');
  const rc2 = await fakePackage('4.0.0-rc.2');
  const rc10 = await fakePackage('4.0.0-rc.10');
  const dir = await product(join(scratch, 'semver'));
  assert.equal(run(release.bin, dir, ['eject', 'Button']).code, 0);
  const behind = run(rc1.bin, dir, ['upgrade', 'Button']);
  assert.equal(behind.code, 2, behind.out);
  assert.match(behind.out, /4\.0\.0-rc\.1, which is older/);

  const pre = await product(join(scratch, 'semver-pre'));
  assert.equal(run(rc2.bin, pre, ['eject', 'Button']).code, 0);
  const ahead = run(rc10.bin, pre, ['upgrade', 'Button']);
  assert.equal(ahead.code, 0, ahead.out);
  assert.equal((await manifestOf(pre)).components.Button.version, '4.0.0-rc.10');
});

test('two build tarballs of one release have no order, so upgrade says so and merges', async () => {
  const later = await fakePackage('5.0.0-main.gbbbbbbb');
  const earlier = await fakePackage('5.0.0-pr.7.gaaaaaaa', (t) => t.replace(...UPSTREAM_EDIT));
  const dir = await product(join(scratch, 'builds'));
  assert.equal(run(later.bin, dir, ['eject', 'Button']).code, 0);
  const upgrade = run(earlier.bin, dir, ['upgrade', 'Button']);
  assert.equal(upgrade.code, 0, upgrade.out);
  assert.match(
    upgrade.out,
    /cannot tell whether 5\.0\.0-pr\.7\.gaaaaaaa is newer than 5\.0\.0-main\.gbbbbbbb/,
  );
});

test('the manifest records a portable source only, never a local path', async () => {
  const one = await fakePackage('1.0.0');
  const local = await product(join(scratch, 'source-local'));
  await writeFile(
    join(local, 'package.json'),
    JSON.stringify({ name: 'product', dependencies: { '@iniz/ui': 'file:../one.tgz' } }),
  );
  assert.equal(run(one.bin, local, ['eject', 'Button']).code, 0);
  const text = await readFile(join(local, 'iniz-ui.json'), 'utf8');
  assert.ok(!text.includes(scratch), text);
  assert.equal(JSON.parse(text).components.Button.source, undefined);

  const url = 'https://example.com/iniz-ui-1.0.0.tgz';
  const remote = await product(join(scratch, 'source-url'));
  await writeFile(
    join(remote, 'package.json'),
    JSON.stringify({ name: 'product', dependencies: { '@iniz/ui': url } }),
  );
  assert.equal(run(one.bin, remote, ['eject', 'Button']).code, 0);
  assert.equal((await manifestOf(remote)).components.Button.source, url);
});

test('a missing base names the version, the places tried and --base', async () => {
  const one = await fakePackage('1.0.0');
  const two = await fakePackage('2.0.0', (t) => t.replace(...UPSTREAM_EDIT));
  const dir = await product(join(scratch, 'no-base'));
  assert.equal(run(one.bin, dir, ['eject', 'Button'], join(scratch, 'no-base-a')).code, 0);
  const empty = join(scratch, 'no-base-b');
  const diff = run(two.bin, dir, ['diff', 'Button'], empty);
  assert.equal(diff.code, 2, diff.out);
  assert.match(diff.out, /Could not find @iniz\/ui 1\.0\.0/);
  assert.ok(diff.out.includes(join(empty, '1.0.0')), diff.out);
  assert.match(diff.out, /releases\/download\/v1\.0\.0\/iniz-ui-1\.0\.0\.tgz/);
  assert.match(diff.out, /--base/);
  assert.doesNotMatch(diff.out, /tar \(child\)/);

  const missing = run(two.bin, dir, ['upgrade', 'Button', '--base', 'nope.tgz'], empty);
  assert.equal(missing.code, 2, missing.out);
  assert.match(missing.out, /nope\.tgz: no such file/);
  assert.doesNotMatch(missing.out, /tar \(child\)/);

  const staged = join(scratch, 'staged-two');
  await cp(two.dir, join(staged, 'package'), { recursive: true });
  const wrong = join(scratch, 'two.tgz');
  execFileSync('tar', ['-czf', wrong, '-C', staged, 'package']);
  const mismatch = run(two.bin, dir, ['diff', 'Button', '--base', wrong], empty);
  assert.equal(mismatch.code, 2, mismatch.out);
  assert.match(mismatch.out, /holds @iniz\/ui 2\.0\.0, not 1\.0\.0/);
});

test('the manifest is found above the working folder, and a root with none says where it looked', async () => {
  const one = await fakePackage('1.0.0');
  const mono = await product(join(scratch, 'mono'));
  const app = await product(join(mono, 'packages/app'));
  assert.equal(run(one.bin, app, ['eject', 'Button']).code, 0);

  const fromRoot = run(one.bin, mono, ['list']);
  assert.equal(fromRoot.code, 2, fromRoot.out);
  assert.ok(fromRoot.out.includes('No iniz-ui.json in ' + mono), fromRoot.out);
  assert.match(fromRoot.out, /packages\/app\/iniz-ui\.json/);
  assert.match(fromRoot.out, /--cwd packages\/app/);

  const flagged = run(one.bin, mono, ['list', '--cwd', 'packages/app']);
  assert.equal(flagged.code, 0, flagged.out);
  assert.match(flagged.out, /^Button\t1\.0\.0/m);

  const nested = await product(join(app, 'e2e'));
  const below = run(one.bin, nested, ['list']);
  assert.equal(below.code, 0, below.out);
  assert.match(below.out, /^Button\t1\.0\.0/m);
});

const PRETTIER = join(root, 'node_modules/prettier');
const withPrettier = async (dir, config) => {
  await mkdir(join(dir, 'node_modules'), { recursive: true });
  await symlink(PRETTIER, join(dir, 'node_modules/prettier'));
  await writeFile(join(dir, '.prettierrc'), JSON.stringify(config));
};

test("eject formats the copy with the product's own Prettier", async () => {
  const one = await fakePackage('1.0.0');
  const dir = await product(join(scratch, 'format-eject'));
  await withPrettier(dir, { singleQuote: false, printWidth: 100 });
  const result = run(one.bin, dir, ['eject', 'Button']);
  assert.equal(result.code, 0, result.out);
  const copy = await readFile(buttonIn(dir), 'utf8');
  assert.match(copy, /type = "button",/);
  assert.match(copy, /from "@iniz\/ui"/);
  assert.match(run(one.bin, dir, ['list']).out, /unchanged here/);
});

test('a quote-style reformat plus one real edit upgrades cleanly across an upstream change', async () => {
  const one = await fakePackage('1.0.0');
  const quoted = [
    "data-icon-only={iconOnly ? '' : undefined}",
    "data-icon-only={iconOnly ? 'yes' : undefined}",
  ];
  const two = await fakePackage('2.0.0', (t) => {
    assert.ok(t.includes(quoted[0]));
    return t.replace(...quoted).replace(...UPSTREAM_EDIT);
  });
  const dir = await product(join(scratch, 'format-upgrade'));
  assert.equal(run(one.bin, dir, ['eject', 'Button']).code, 0);
  assert.match(await readFile(buttonIn(dir), 'utf8'), /type = 'button',/);
  await withPrettier(dir, { singleQuote: false, printWidth: 100 });
  execFileSync(join(root, 'node_modules/.bin/prettier'), ['--write', 'src/ui/Button'], {
    cwd: dir,
  });
  await replaceIn(buttonIn(dir), 'type = "button",', 'type = "submit",');

  const upgrade = run(two.bin, dir, ['upgrade', 'Button']);
  assert.equal(upgrade.code, 0, upgrade.out);
  assert.match(upgrade.out, /Button\.tsx: merged/);
  const merged = await readFile(buttonIn(dir), 'utf8');
  assert.ok(merged.includes('type = "submit",'), merged);
  assert.ok(merged.includes('name="spinner"'), merged);
  assert.ok(merged.includes('data-icon-only={iconOnly ? "yes" : undefined}'), merged);
  assert.match(merged, /from "@iniz\/ui"/);
  assert.doesNotMatch(merged, /^(<{7}|>{7})/m);
});
