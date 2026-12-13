import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { after, before, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const BIN = join(root, 'bin/inizio-ui.mjs');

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
    env: { ...process.env, INIZIO_UI_CACHE: cache },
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
  await cp(BIN, join(dir, 'bin/inizio-ui.mjs'));
  await writeFile(join(dir, 'package.json'), JSON.stringify({ name: '@inizio/ui', version }));
  const from = join(root, 'src/components/Button');
  const to = join(dir, 'src/components/Button');
  await mkdir(to, { recursive: true });
  for (const name of ['Button.tsx', 'Button.module.css', 'Button.html']) {
    const text = await readFile(join(from, name), 'utf8');
    await writeFile(join(to, name), name === 'Button.tsx' ? change(text) : text);
  }
  return { dir, bin: join(dir, 'bin/inizio-ui.mjs') };
}

const manifestOf = async (dir) => JSON.parse(await readFile(join(dir, 'inizio-ui.json'), 'utf8'));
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
  await mkdir(join(dir, 'node_modules/@inizio'), { recursive: true });
  await symlink(root, join(dir, 'node_modules/@inizio/ui'));
  const names = run(BIN, dir, ['list', '--available']).out.trim().split('\n');
  assert.ok(names.includes('Button') && names.length > 40);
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
  assert.match(ejected, /from '@inizio\/ui'/);
  assert.doesNotMatch(ejected, /from '\.\.\//);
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
  assert.match(await readFile(join(dir, 'src/ui/Menu/menu.ts'), 'utf8'), /from '@inizio\/ui'/);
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
    /<{7} yours\n {2}type = 'submit',\n={7}\n {2}type = 'reset',\n>{7} inizio-ui 3\.0\.0/,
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
