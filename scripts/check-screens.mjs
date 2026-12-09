import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import console from 'node:console';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import postcss from 'postcss';

const SCREENS = 'src/storybook/screens';
const COLOUR_PROPS = /^(color|background|background-color|fill|stroke|outline-color)$/;
const SPACING_PROPS = /^(gap|row-gap|column-gap|margin(-[a-z-]+)?|padding(-[a-z-]+)?)$/;
const TOKEN_COLOUR = /^(var\(--os-[a-z0-9-]+\)|transparent|inherit|currentcolor)$/i;
const CLASS_IN_SELECTOR = /\.(-?[_a-zA-Z][\w-]*)/g;

/** What screens.css may not do: style a package part, or write a colour, type size, edge or raw gap. */
export function cssProblems(css) {
  const problems = [];
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (/\.os-|\[class/.test(rule.selector)) {
      problems.push(
        `line ${rule.source?.start?.line}: ${rule.selector} styles a package component`,
      );
    }
    for (const [, name] of rule.selector.matchAll(CLASS_IN_SELECTOR)) {
      if (!name.startsWith('scr-') && !name.startsWith('os-')) {
        problems.push(
          `line ${rule.source?.start?.line}: class .${name} is not a layout class (scr-)`,
        );
      }
    }
  });
  root.walkDecls((decl) => {
    const at = `line ${decl.source?.start?.line}: ${decl.prop}: ${decl.value}`;
    if (/^font(-size)?$/.test(decl.prop)) problems.push(`${at} sets a type size`);
    if (/^border(-|$)/.test(decl.prop)) problems.push(`${at} draws a border or radius`);
    if (decl.prop === 'box-shadow') problems.push(`${at} draws a shadow`);
    if (/#[0-9a-f]{3,8}\b/i.test(decl.value)) problems.push(`${at} writes a hex colour`);
    if (/\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i.test(decl.value)) {
      problems.push(`${at} writes a colour function`);
    }
    if (COLOUR_PROPS.test(decl.prop) && !TOKEN_COLOUR.test(decl.value.trim())) {
      problems.push(`${at} is a colour that is not an --os-* token`);
    }
    if (SPACING_PROPS.test(decl.prop) && /(^|[^\w.-])[1-9]\d*(\.\d+)?px/.test(decl.value)) {
      problems.push(`${at} is a gap written in px, not from a token`);
    }
  });
  return problems;
}

/** What a screen story may not do: carry a class that is neither a layout class nor a package class, or a style. */
export function storyProblems(source, allowed, file = 'story') {
  const problems = [];
  const at = (index) => `${file}:${source.slice(0, index).split('\n').length}`;
  for (const m of source.matchAll(/\bclassName=(\{[^}]*\}|"[^"]*"|'[^']*')/g)) {
    const value = m[1];
    if (value.startsWith('{')) {
      problems.push(`${at(m.index)}: className ${value} is not a plain string`);
      continue;
    }
    for (const name of value.slice(1, -1).split(/\s+/).filter(Boolean)) {
      if (!allowed.has(name)) {
        problems.push(
          `${at(m.index)}: class "${name}" is neither a package class nor in screens.css`,
        );
      }
    }
  }
  for (const m of source.matchAll(/\b(style|class)=/g)) {
    problems.push(`${at(m.index)}: ${m[1]} attribute`);
  }
  return problems;
}

const classesOf = (css) => new Set([...css.matchAll(CLASS_IN_SELECTOR)].map((m) => m[1]));

export async function checkScreens(root) {
  const dist = join(root, 'dist/os.css');
  if (!existsSync(dist)) throw new Error('dist/os.css is missing. Run make build first.');
  const dir = join(root, SCREENS);
  const layoutCss = await readFile(join(dir, 'screens.css'), 'utf8');
  const allowed = new Set([
    ...[...classesOf(layoutCss)].filter((n) => n.startsWith('scr-')),
    ...[...classesOf(await readFile(dist, 'utf8'))].filter((n) => n.startsWith('os-')),
  ]);
  const files = (await readdir(dir)).filter((f) => /\.tsx?$/.test(f)).sort();
  const problems = cssProblems(layoutCss).map((p) => `screens.css ${p}`);
  for (const file of files) {
    const source = await readFile(join(dir, file), 'utf8');
    problems.push(...storyProblems(source, allowed, file));
  }
  return { problems, files: files.length, classes: allowed.size };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const { problems, files } = await checkScreens(root);
  for (const p of problems) console.error(p);
  console.log(`screens: ${files} files, ${problems.length} problems`);
  process.exit(problems.length === 0 ? 0 : 1);
}
