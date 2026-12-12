import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { plan } from '../checks.ts';
import { PATHS, ROOT } from '../env.ts';
import { PENDING } from '../pending.ts';
import { discover, type Component } from '../registry.ts';
import { readHistory } from './history.ts';
import type { ComponentIn, Inputs } from './model.ts';

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** The os-* classes the module stylesheets of a component define: "root" is os-name, any other class os-name-x. */
function classesOf(name: string): string[] {
  const dir = join(PATHS.components, name);
  const found = new Set<string>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.module.css'))) {
    const base = kebab(file.replace(/\.module\.css$/, ''));
    const css = readFileSync(join(dir, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/url\([^)]*\)/g, '');
    for (const m of css.matchAll(/(?<![\w-])\.([a-zA-Z_][\w-]*)/g)) {
      const local = m[1] as string;
      found.add(local === 'root' ? `os-${base}` : `os-${base}-${kebab(local)}`);
    }
  }
  return [...found].sort();
}

const ROLES = new Set([
  'button',
  'link',
  'checkbox',
  'radio',
  'switch',
  'tab',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'combobox',
  'slider',
]);

/** Interactive elements and data-* attributes of a fixture page. */
export function readFixture(html: string): NonNullable<ComponentIn['fixture']> {
  const source = html.replace(/<!--[\s\S]*?-->/g, '');
  const attrs = new Map<string, { name: string; value: string }>();
  let interactive = 0;
  for (const m of source.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const tag = (m[1] as string).toLowerCase();
    const rest = m[2] as string;
    for (const a of rest.matchAll(/\s(data-[a-z0-9-]+)(?:="([^"]*)")?/g)) {
      const name = a[1] as string;
      const value = a[2] ?? '';
      attrs.set(`${name}=${value}`, { name, value });
    }
    const role = /\srole="([^"]*)"/.exec(rest)?.[1] ?? '';
    const tabindex = /\stabindex="(-?\d+)"/.exec(rest)?.[1];
    const hidden = /\saria-hidden="true"|\sdisabled\b|\stype="hidden"/.test(rest);
    const control =
      ['button', 'select', 'textarea', 'summary', 'input'].includes(tag) ||
      (tag === 'a' && /\shref=/.test(rest)) ||
      ROLES.has(role) ||
      (tabindex !== undefined && tabindex !== '-1');
    if (control && !hidden) interactive += 1;
  }
  return { interactive, attrs: [...attrs.values()] };
}

function describe(c: Component): ComponentIn {
  if (c.kind === 'broken') {
    return {
      name: c.name,
      kind: 'broken',
      problems: c.problems,
      rows: [],
      open: false,
      states: [],
      slots: [],
      hitAreaExceptions: [],
      guestExceptions: [],
      classes: classesOf(c.name),
    };
  }
  const g = c.gates;
  const fixture = c.kind === 'dual' ? readFixture(readFileSync(c.fixture, 'utf8')) : undefined;
  return {
    name: c.name,
    kind: c.kind,
    reason: c.kind === 'react-only' ? c.reason : undefined,
    rows: [...g.density],
    keyboard: g.keyboard,
    phoneKeyboard: g.phoneKeyboard,
    open: g.open !== undefined,
    states: [...(g.states ?? [])],
    slots: [...(g.slots ?? [])],
    parityCells: g.parityCells,
    hitAreaExceptions: [...(g.hitAreaExceptions ?? [])],
    guestExceptions: [...(g.guestExceptions ?? [])],
    fixture,
    classes: classesOf(c.name),
  };
}

/** Everything the map needs from the code, the fixtures and git: the plan, the components, the pending list and the history of the gates files. */
export async function collectInputs(): Promise<Inputs> {
  const all = await discover();
  const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
    cwd: ROOT,
    encoding: 'utf8',
  }).trim();
  return {
    head,
    generated: new Date().toISOString(),
    plan: plan(all),
    components: all.map(describe),
    pending: PENDING,
    history: existsSync(join(ROOT, '.git'))
      ? await readHistory(ROOT)
      : { commits: 0, rows: [], pending: [], unread: [] },
  };
}
