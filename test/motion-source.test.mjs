import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { URL, fileURLToPath, pathToFileURL } from 'node:url';
import postcss from 'postcss';

// Laws 4, 8 and 9 of the Motion table in docs/design-language.md, read from the stylesheets in src/:
//
//   4  Exit is shorter than enter: for every --os-dur-<kind>-exit token, the --os-dur-<kind> token beside it.
//   5  A change never waits for its animation: no script under src/ listens for transitionend or
//      animationend, or reads an animation's finished promise or onfinish.
//   8  An overlay moves only opacity and movement: its transitions name only opacity, transform, translate,
//      scale, overlay, display and visibility, and the @keyframes it uses set only opacity and movement.
//   9  No rule uses `transition: all`.
//
// An overlay is a component whose <Name>.gates.ts declares an open step, found by reading those files, so a
// new overlay is covered the day it declares one. OVERLAYS_WITHOUT_AN_OPEN_STEP lists the others, with why.

const SRC = fileURLToPath(new URL('../src/', import.meta.url));

const SIZED_BY_THE_WINDOW = [
  {
    file: 'components/Popover/Popover.module.css',
    selector: '.popup',
    reason:
      'max-width: calc(100vw - 16px) never applies: wider than 640px the 320px popup is narrower than it, and below 640px the sheet rule sets max-width: none. In React the popup sits in a positioner that shrinks to it, so a percentage would shrink the popup',
  },
  {
    file: 'components/SaveBar/SaveBar.module.css',
    selector: '.root',
    reason:
      'below 640px the bar spans the window from inside a padded column with calc(50% - 50vw); no containing-block length reaches the window from there',
  },
  {
    file: 'components/SaveBar/SaveBar.module.css',
    selector: ".root[data-variant='selection']",
    reason: 'the selection form spans the window on a phone as the bar does',
  },
];

const OVERLAYS_WITHOUT_AN_OPEN_STEP = {
  AppShell:
    'its drawer below 1024px is a Modal class overlay, opened by the nav toggle rather than a button the gates press',
};

const STATE_CHANGES_IN_AN_OVERLAY = [
  {
    file: 'components/Toast/Toast.module.css',
    selector: '.action, .close',
    reason:
      'the action and close buttons fade their colour on hover, a State class change inside the toast',
  },
];

const MOVES = ['opacity', 'transform', 'translate', 'scale'];
const ALLOWED_TRANSITIONS = [...MOVES, 'overlay', 'display', 'visibility'];

const cssFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
const parse = (path) => postcss.parse(readFileSync(path, 'utf8'), { from: path });
const where = (path) => relative(SRC, path);

const PAREN = { '(': 1, ')': -1 };

/** Splits a value at the separator outside any parentheses. */
function split(value, separator) {
  let depth = 0;
  const parts = [''];
  for (const char of value) {
    depth += PAREN[char] ?? 0;
    if (depth === 0 && separator.test(char)) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.filter(Boolean);
}

const NOT_A_PROPERTY = new Set([
  'ease',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'linear',
  'step-start',
  'step-end',
  'allow-discrete',
  'normal',
  'initial',
  'inherit',
  'unset',
  'revert',
]);
const TIME = /^-?[\d.]+m?s$/;

/** The properties a transition shorthand or transition-property declaration names, one per comma item. */
function transitioned(decl) {
  return split(decl.value, /,/).flatMap((item) => {
    if (decl.prop === 'transition-property') return [item.trim()];
    const word = split(item, /\s/).find(
      (token) => !token.includes('(') && !TIME.test(token) && !NOT_A_PROPERTY.has(token),
    );
    return word ? [word] : [];
  });
}

const transitions = (root) => {
  const found = [];
  root.walkDecls(/^transition(-property)?$/, (decl) => {
    for (const property of transitioned(decl)) {
      if (property !== 'none') found.push({ property, decl });
    }
  });
  return found;
};

const selectorOf = (decl) => (decl.parent.selector ?? '').replace(/\s+/g, ' ').trim();
const at = (decl) =>
  `${where(decl.source.input.file)}:${decl.source.start.line} ${selectorOf(decl)}`;

const seconds = (value) =>
  value.endsWith('ms') ? Number.parseFloat(value) : Number.parseFloat(value) * 1000;

const durations = new Map();
parse(join(SRC, 'styles/tokens.css')).walkDecls(/^--os-dur-/, (decl) => {
  const rule = decl.parent;
  if (!durations.has(rule)) durations.set(rule, {});
  durations.get(rule)[decl.prop] = { ms: seconds(decl.value.trim()), value: decl.value.trim() };
});
const tokenSets = [...durations.values()];
const exits = tokenSets.flatMap((set) =>
  Object.keys(set).flatMap((name) =>
    name.endsWith('-exit') ? [{ set, exit: name, enter: name.slice(0, -'-exit'.length) }] : [],
  ),
);

for (const kind of ['pop', 'tip', 'modal', 'toast', 'rail', 'rail-label', 'fold']) {
  test(`law 4 exit-shorter: --os-dur-${kind}-exit is declared beside --os-dur-${kind}`, () => {
    assert.ok(
      exits.some((pair) => pair.exit === `--os-dur-${kind}-exit`),
      `tokens.css declares no --os-dur-${kind}-exit`,
    );
  });
}

for (const { set, exit, enter } of exits) {
  test(`law 4 exit-shorter: ${exit} is shorter than ${enter}`, () => {
    assert.ok(set[enter], `${exit} has no ${enter} beside it`);
    assert.ok(
      set[exit].ms < set[enter].ms,
      `${exit} is ${set[exit].value}, ${enter} is ${set[enter].value}`,
    );
  });
}

const scripts = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return scripts(path);
    return /\.tsx?$/.test(entry.name) && !/\.(stories|gates)\.tsx?$/.test(entry.name) ? [path] : [];
  });
const WAITS = /transitionend|animationend|\.finished\b|onfinish/i;

test('law 5 no-wait: no script under src/ waits for an animation to end', () => {
  const files = scripts(SRC);
  assert.ok(files.length > 50, `found only ${files.length} scripts`);
  const found = files.flatMap((path) =>
    readFileSync(path, 'utf8')
      .split('\n')
      .flatMap((line, i) => (WAITS.test(line) ? [`${where(path)}:${i + 1} ${line.trim()}`] : [])),
  );
  assert.deepEqual(found, []);
});

const overlayDirs = async () => {
  const dirs = readdirSync(join(SRC, 'components'), { withFileTypes: true }).filter((e) =>
    e.isDirectory(),
  );
  const found = [];
  for (const dir of dirs) {
    const gates = join(SRC, 'components', dir.name, `${dir.name}.gates.ts`);
    const mod = await import(pathToFileURL(gates).href).catch(() => null);
    if (mod?.default?.open) found.push(dir.name);
  }
  return [...found, ...Object.keys(OVERLAYS_WITHOUT_AN_OPEN_STEP)].sort();
};
const overlays = await overlayDirs();

test('law 8 overlay-motion: the scan finds the overlays the Motion table names', () => {
  for (const name of [
    'Dialog',
    'Menu',
    'Popover',
    'SearchSelect',
    'Sheet',
    'Toast',
    'Tooltip',
    'AppShell',
  ]) {
    assert.ok(overlays.includes(name), `${name} is not among ${overlays.join(', ')}`);
  }
});

const allKeyframes = new Map();
for (const path of cssFiles(SRC)) {
  parse(path).walkAtRules('keyframes', (rule) => allKeyframes.set(rule.params, rule));
}

for (const name of overlays) {
  const folder = join(SRC, 'components', name);
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.module.css'))) {
    const path = join(folder, file);
    test(`law 8 overlay-motion: ${name}/${file} moves only opacity and movement`, () => {
      const root = parse(path);
      const exempt = (decl) =>
        STATE_CHANGES_IN_AN_OVERLAY.some(
          (s) => s.file === where(path) && s.selector === selectorOf(decl),
        );
      const stray = transitions(root).flatMap(({ property, decl }) =>
        ALLOWED_TRANSITIONS.includes(property) || exempt(decl)
          ? []
          : [`${at(decl)} transitions ${property}`],
      );
      assert.deepEqual(stray, []);
      const animated = [];
      root.walkDecls(/^animation(-name)?$/, (decl) => {
        for (const word of split(decl.value, /[\s,]/)) {
          if (allKeyframes.has(word))
            animated.push({ decl, keyframes: allKeyframes.get(word), word });
        }
      });
      const moved = animated.flatMap(({ decl, keyframes, word }) => {
        const props = new Set();
        keyframes.walkDecls((d) => props.add(d.prop));
        return [...props].flatMap((prop) =>
          MOVES.includes(prop) ? [] : [`${at(decl)} animates ${prop} in @keyframes ${word}`],
        );
      });
      assert.deepEqual(moved, []);
    });
  }
}

const everyStylesheet = cssFiles(SRC);
const partStylesheets = everyStylesheet.filter((path) => !where(path).startsWith('storybook/'));
const VIEWPORT_WIDTH = /(?<![\w-])-?[\d.]+[dsl]?v[wi]\b/;

test('law 3 page-still: no part sizes or places itself with a viewport-width unit', () => {
  const found = partStylesheets.flatMap((path) => {
    const uses = [];
    parse(path).walkDecls((decl) => {
      if (VIEWPORT_WIDTH.test(decl.value)) uses.push({ decl, selector: selectorOf(decl) });
    });
    return uses;
  });
  assert.ok(
    found.length > 0,
    'the scan found no viewport-width unit at all, not even the allowed ones',
  );
  const allowed = ({ decl, selector }) =>
    SIZED_BY_THE_WINDOW.some(
      (a) => a.file === where(decl.source.input.file) && a.selector === selector,
    );
  assert.deepEqual(
    found.flatMap((use) =>
      allowed(use) ? [] : [`${at(use.decl)} ${use.decl.prop}: ${use.decl.value}`],
    ),
    [],
  );
});

test('law 9 no-transition-all: no rule under src/ transitions all', () => {
  assert.ok(everyStylesheet.length > 20, `found only ${everyStylesheet.length} stylesheets`);
  const sawTransitions = everyStylesheet.flatMap((path) => transitions(parse(path)));
  assert.ok(sawTransitions.length > 50, `parsed only ${sawTransitions.length} transitions`);
  assert.deepEqual(
    sawTransitions.flatMap(({ property, decl }) =>
      property === 'all' ? [`${at(decl)} transitions all`] : [],
    ),
    [],
  );
});
