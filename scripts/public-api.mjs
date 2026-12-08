// Extracts the public API (class names and custom properties) from dist/os.css and
// compares it with, or writes it to, public-api.lock.
//   node scripts/public-api.mjs check    exit 1 on any difference
//   node scripts/public-api.mjs update   rewrite the lock
import { readFile, writeFile } from 'node:fs/promises';
import console from 'node:console';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';
import { SECTIONS, formatLock, parseLock } from './lib/public-api-lock.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const CSS_PATH = root + 'dist/os.css';
const LOCK_PATH = root + 'public-api.lock';

const isKeyframes = (node) => node?.type === 'atrule' && /^(-\w+-)?keyframes$/i.test(node.name);

/** The custom property a node declares (a declaration or an @property rule), else null. */
function declaredCustomProperty(node) {
  if (node.type === 'decl' && node.prop.startsWith('--')) return node.prop;
  if (node.type === 'atrule' && node.name === 'property') return node.params.trim();
  return null;
}

function extractApi(css, from = 'os.css') {
  const classes = new Set();
  const customProps = new Set();
  const addClasses = selectorParser((selectors) =>
    selectors.walkClasses((node) => classes.add(node.value)),
  );

  postcss.parse(css, { from }).walk((node) => {
    if (node.type === 'rule' && !isKeyframes(node.parent)) {
      addClasses.processSync(node.selector);
    }
    const prop = declaredCustomProperty(node);
    if (prop) customProps.add(prop);
  });

  const isKnob = (name) => name.startsWith('--k-');
  return {
    classes,
    tokens: new Set([...customProps].filter((n) => !isKnob(n))),
    knobs: new Set([...customProps].filter(isKnob)),
  };
}

const LABELS = { classes: 'class', tokens: 'token', knobs: 'knob' };

/** Names in `from` missing from `to`, labelled with their section, sorted. */
function missing(from, to) {
  return SECTIONS.flatMap((section) =>
    [...from[section]]
      .filter((name) => !to[section].has(name))
      .sort()
      .map((name) => `${LABELS[section]} ${name}`),
  );
}

function diffApi(locked, built) {
  return { removed: missing(locked, built), added: missing(built, locked) };
}

async function update(built) {
  await writeFile(LOCK_PATH, formatLock(built));
  const counts = SECTIONS.map((s) => `${built[s].size} ${s}`).join(', ');
  console.log(`public-api.lock updated: ${counts}`);
  return 0;
}

async function check(built) {
  const locked = parseLock(await readFile(LOCK_PATH, 'utf8'));
  const { removed, added } = diffApi(locked, built);
  if (removed.length + added.length === 0) {
    console.log('public API matches public-api.lock');
    return 0;
  }
  for (const name of removed) console.error(`BREAKING: removed ${name}`);
  for (const name of added) console.error(`added ${name}`);
  console.error('Public API differs from public-api.lock.');
  console.error(
    'If the change is intended, run "make update-public-api" and commit public-api.lock.',
  );
  return 1;
}

const commands = { check, update };
const command = commands[process.argv[2]];
if (!command) {
  console.error('usage: node scripts/public-api.mjs check|update');
  process.exit(2);
}
process.exitCode = await command(extractApi(await readFile(CSS_PATH, 'utf8'), CSS_PATH));
