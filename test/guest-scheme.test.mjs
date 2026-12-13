import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import { build } from 'vite';

const OS_CSS = fileURLToPath(import.meta.resolve('@inizio/ui/os.css'));
let dir;
let lowered;

/** os.css as a product's Vite build at its default settings emits it: Lightning CSS lowers light-dark(). */
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'os-guest-scheme-'));
  await writeFile(join(dir, 'entry.js'), `import ${JSON.stringify(OS_CSS)};\n`);
  const out = await build({
    root: dir,
    configFile: false,
    logLevel: 'silent',
    build: { write: false, rollupOptions: { input: join(dir, 'entry.js') } },
  });
  const css = out.output.find((o) => o.fileName.endsWith('.css'));
  lowered = postcss.parse(String(css.source));
});
after(() => rm(dir, { recursive: true, force: true }));

const SWITCHES = ['--lightningcss-light', '--lightningcss-dark'];

/** The switch values a rule sets, or null when it sets none. */
function switchesOf(rule) {
  const set = {};
  rule.each((d) => {
    if (d.type === 'decl' && SWITCHES.includes(d.prop)) set[d.prop] = d.value.trim();
  });
  return Object.keys(set).length > 0 ? set : null;
}

function ruleSetting(match) {
  let found = null;
  lowered.walkRules((rule) => {
    if (!found && match(rule) && switchesOf(rule)) found = rule;
  });
  assert.ok(found, 'no rule sets the switches');
  return found;
}

/** A value as the browser computes it: a switch that is unset or initial takes the var() fallback. */
function resolve(value, switches) {
  const at = value.indexOf('var(--lightningcss-');
  if (at < 0) return value.replace(/\s+/g, ' ').trim();
  const comma = value.indexOf(',', at);
  const name = value.slice(at + 4, comma).trim();
  let depth = 1;
  let end = comma + 1;
  for (; depth > 0; end += 1) {
    if (value[end] === '(') depth += 1;
    if (value[end] === ')') depth -= 1;
  }
  const set = switches[name];
  const arm = set === undefined || set === 'initial' ? value.slice(comma + 1, end - 1) : set;
  return resolve(value.slice(0, at) + arm + value.slice(end), switches);
}

function switchedTokens() {
  const tokens = new Map();
  lowered.walkDecls(/^--os-/, (d) => {
    if (
      d.parent.selector === ':root' &&
      d.value.includes('var(--lightningcss-') &&
      !tokens.has(d.prop)
    )
      tokens.set(d.prop, d.value);
  });
  return tokens;
}

test('a default Vite build lowers light-dark() in os.css, so the guest defaults matter', () => {
  assert.ok(switchedTokens().size > 50, 'expected Lightning CSS to lower the tokens');
});

test('a guest page that declares no color-scheme resolves every token to its light arm', () => {
  const guest = switchesOf(
    ruleSetting(
      (r) =>
        /:root/.test(r.selector) &&
        !/\[/.test(r.selector) &&
        !r.some((d) => d.prop === 'color-scheme'),
    ),
  );
  const light = switchesOf(ruleSetting((r) => /data-scheme=["']?light/.test(r.selector)));
  const dark = switchesOf(ruleSetting((r) => /data-scheme=["']?dark/.test(r.selector)));
  for (const [token, value] of switchedTokens()) {
    assert.equal(
      resolve(value, guest),
      resolve(value, light),
      `${token} differs from data-scheme=light`,
    );
    assert.notEqual(
      resolve(value, guest),
      resolve(value, dark),
      `${token} has one value in light and dark`,
    );
  }
});

test('the guest defaults lose to any color-scheme rule: zero specificity in the lowest layer', () => {
  const rule = ruleSetting((r) => !r.some((d) => d.prop === 'color-scheme'));
  assert.equal(rule.selector, ':where(:root)');
  assert.equal(rule.parent.type === 'atrule' && rule.parent.params, 'os.base');
});
