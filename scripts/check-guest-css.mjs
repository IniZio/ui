// Gate for dist/os.css as a guest stylesheet: every selector matches only a package element
// (an os- class), something inside one, or :root. A :root rule declares custom properties only,
// unless an attribute such as [data-scheme] opts the page in.
import { readFile } from 'node:fs/promises';
import console from 'node:console';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

const root = fileURLToPath(new URL('..', import.meta.url));
const CSS_PATH = root + (process.argv[2] ?? 'dist/os.css');

const isPackageClass = (node) =>
  (node.type === 'class' && node.value.startsWith('os-')) ||
  (node.type === 'attribute' &&
    node.attribute === 'class' &&
    ((node.operator === '^=' && node.value.startsWith('os-')) ||
      (node.operator === '*=' && node.value.startsWith(' os-'))));

const isRoot = (node) =>
  node.type === 'pseudo' &&
  (node.value === ':root' ||
    (node.value === ':where' &&
      node.nodes.length > 0 &&
      node.nodes.every((inner) => inner.nodes.length === 1 && isRoot(inner.nodes[0]))));

/** :is() or :where() whose every argument needs a package element. */
const isPackageGroup = (node) =>
  node.type === 'pseudo' &&
  [':is', ':where'].includes(node.value) &&
  node.nodes.length > 0 &&
  node.nodes.every((inner) => scopeOf(inner) === 'package');

/** 'package' when the compound needs a package element, 'root' when it needs :root, else null. */
function anchorOf(compound) {
  if (compound.some((n) => isPackageClass(n) || isPackageGroup(n))) return 'package';
  return compound.some(isRoot) ? 'root' : null;
}

/** A selector is scoped when an anchored compound is the subject or its next step goes inside it. */
function scopeOf(selector) {
  const compounds = [[]];
  const combinators = [];
  for (const node of selector.nodes) {
    if (node.type === 'combinator') {
      combinators.push(node.value.trim() || ' ');
      compounds.push([]);
    } else if (node.type !== 'comment') compounds.at(-1).push(node);
  }
  let scope = null;
  compounds.forEach((compound, i) => {
    const anchor = anchorOf(compound);
    const next = combinators[i];
    if (anchor && (next === undefined || next === ' ' || next === '>') && scope !== 'package')
      scope = anchor;
  });
  return scope;
}

const insideKeyframes = (rule) => /keyframes$/i.test(rule.parent?.name ?? '');
const errors = [];
postcss.parse(await readFile(CSS_PATH, 'utf8'), { from: CSS_PATH }).walkRules((rule) => {
  if (insideKeyframes(rule)) return;
  const at = `os.css:${rule.source?.start?.line}`;
  selectorParser((selectors) => {
    for (const selector of selectors.nodes) {
      const scope = scopeOf(selector);
      const text = selector.toString().trim();
      if (scope === null) errors.push(`${at}: "${text}" can match outside a package element`);
      const optedIn = selector.nodes.some((n) => n.type === 'attribute');
      if (scope === 'root' && !optedIn) {
        rule.walkDecls((d) => {
          if (!d.prop.startsWith('--'))
            errors.push(`${at}: "${text}" sets ${d.prop} on the host page`);
        });
      }
    }
  }).processSync(rule.selector);
});
if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
console.log('os.css matches only package elements and :root');
