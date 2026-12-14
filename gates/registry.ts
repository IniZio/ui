import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { scopeOf } from './align.ts';
import type { ComponentGates } from './density.ts';
import { PATHS } from './env.ts';

/** One directory under src/components, classified by what the gates can run on it. */
export type Component =
  | { kind: 'dual'; name: string; storyId: string; fixture: string; gates: ComponentGates }
  | { kind: 'react-only'; name: string; storyId: string; reason: string; gates: ComponentGates }
  | { kind: 'broken'; name: string; problems: string[] };

export type Dual = Extract<Component, { kind: 'dual' }>;
export type Gated = Exclude<Component, { kind: 'broken' }>;

type IndexEntry = { id: string; type: string; importPath: string; exportName?: string };
type StorybookIndexFile = { entries?: Record<string, IndexEntry> };

const REQUIRED_STORIES = ['Default', 'AllVariants'] as const;

export const fixturePath = (name: string) => join(PATHS.components, name, `${name}.html`);
const gatesPath = (name: string) => join(PATHS.components, name, `${name}.gates.ts`);
export const exportLine = (name: string) => `export * from './components/${name}';`;

function readIndex(): IndexEntry[] {
  const path = join(PATHS.storybook, 'index.json');
  if (!existsSync(path)) throw new Error(`${path} is missing. Run make storybook-build first.`);
  const { entries } = JSON.parse(readFileSync(path, 'utf8')) as StorybookIndexFile;
  if (!entries) throw new Error('storybook-static/index.json has no entries');
  return Object.values(entries);
}

export function findStory(index: IndexEntry[], name: string, exportName: string) {
  const dir = `./src/components/${name}/`;
  return index.find(
    (e) => e.type === 'story' && e.importPath.startsWith(dir) && e.exportName === exportName,
  )?.id;
}

type Loaded = { ok: true; gates: ComponentGates } | { ok: false; problem: string };

async function loadGates(name: string): Promise<Loaded> {
  const path = gatesPath(name);
  if (!existsSync(path)) {
    return {
      ok: false,
      problem: `no ${name}.gates.ts (copy the shape from Button/Button.gates.ts)`,
    };
  }
  const mod = (await import(pathToFileURL(path).href)) as { default?: ComponentGates };
  if (!mod.default || !Array.isArray(mod.default.density)) {
    return { ok: false, problem: `${name}.gates.ts has no default export with a density array` };
  }
  return { ok: true, gates: mod.default };
}

function structureProblems(name: string, index: IndexEntry[], entry: string): string[] {
  const problems: string[] = [];
  if (!existsSync(join(PATHS.components, name, 'index.ts'))) {
    problems.push(`no src/components/${name}/index.ts with the public exports`);
  }
  if (!entry.split('\n').includes(exportLine(name))) {
    problems.push(`src/index.ts lacks the line: ${exportLine(name)}`);
  }
  for (const story of REQUIRED_STORIES) {
    if (!findStory(index, name, story)) problems.push(`no ${story} story in storybook-static`);
  }
  return problems;
}

function fixtureProblems(name: string, gates: ComponentGates, hasFixture: boolean): string[] {
  const reason = gates.reactOnly;
  if (reason === undefined) {
    return hasFixture
      ? []
      : [`no fixture ${name}.html (add it, or set reactOnly with a reason in ${name}.gates.ts)`];
  }
  if (reason.trim() === '') return [`${name}.gates.ts: reactOnly needs a non-empty reason`];
  return hasFixture ? [`${name}.html exists, so remove reactOnly from ${name}.gates.ts`] : [];
}

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** A selector without the component's class would also measure a component nested in its story. */
function densityProblems(name: string, gates: ComponentGates): string[] {
  const scope = `.os-${kebab(name)}`;
  return [
    ...gates.density
      .filter((row) => !row.selector.includes(scope))
      .map((row) => `${name}.gates.ts: density row "${row.name}" selector must contain ${scope}`),
    ...(gates.align ?? [])
      .filter((row) => !scopeOf(row).includes(scope))
      .map((row) => `${name}.gates.ts: align row "${row.name}" selector must contain ${scope}`),
  ];
}

async function classify(name: string, index: IndexEntry[], entry: string): Promise<Component> {
  const loaded = await loadGates(name);
  const hasFixture = existsSync(fixturePath(name));
  const problems = structureProblems(name, index, entry);
  if (!loaded.ok) return { kind: 'broken', name, problems: [loaded.problem, ...problems] };
  const { gates } = loaded;
  problems.push(...fixtureProblems(name, gates, hasFixture), ...densityProblems(name, gates));
  const storyId = findStory(index, name, 'AllVariants');
  if (problems.length > 0 || !storyId) return { kind: 'broken', name, problems };
  return gates.reactOnly === undefined
    ? { kind: 'dual', name, storyId, fixture: fixturePath(name), gates }
    : { kind: 'react-only', name, storyId, reason: gates.reactOnly, gates };
}

/** Every component folder, with the gate data its own <Name>.gates.ts declares. */
export async function discover(): Promise<Component[]> {
  const index = readIndex();
  const entry = readFileSync(PATHS.index, 'utf8');
  const dirs = readdirSync(PATHS.components, { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? [d.name] : []))
    .sort();
  return Promise.all(dirs.map((name) => classify(name, index, entry)));
}

export const duals = (all: Component[]): Dual[] => all.filter((c): c is Dual => c.kind === 'dual');
export const gated = (all: Component[]): Gated[] =>
  all.filter((c): c is Gated => c.kind !== 'broken');

export function storyIdOf(name: string, exportName: string): string {
  const id = findStory(readIndex(), name, exportName);
  if (!id) throw new Error(`no ${exportName} story for ${name} in storybook-static/index.json`);
  return id;
}
