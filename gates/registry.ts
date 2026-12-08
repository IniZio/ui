import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PATHS } from './env.ts';

/** One directory under src/components, classified by what the gates can run on it. */
export type Component =
  | { kind: 'dual'; name: string; storyId: string; fixture: string }
  | { kind: 'react-only'; name: string; reason: string }
  | { kind: 'broken'; name: string; problems: string[] };

export type Dual = Extract<Component, { kind: 'dual' }>;

type IndexEntry = { id: string; type: string; importPath: string; exportName?: string };

export const fixturePath = (name: string) => join(PATHS.components, name, `${name}.html`);

type StorybookIndexFile = { entries?: Record<string, IndexEntry> };
type ReactOnlyFile = Record<string, string>;

function readJson<T>(path: string, hint: string): T {
  if (!existsSync(path)) throw new Error(`${path} is missing. ${hint}`);
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function readIndex(): IndexEntry[] {
  const { entries } = readJson<StorybookIndexFile>(
    join(PATHS.storybook, 'index.json'),
    'Run make storybook-build first.',
  );
  if (!entries) throw new Error('storybook-static/index.json has no entries');
  return Object.values(entries);
}

function readReactOnly(): Map<string, string> {
  const raw = readJson<ReactOnlyFile>(
    PATHS.reactOnly,
    'It lists the components with no plain-HTML rendering.',
  );
  const map = new Map<string, string>();
  for (const [name, reason] of Object.entries(raw)) {
    if (String(reason).trim() === '') {
      throw new Error(`gates/react-only.json: ${name} needs a non-empty reason string`);
    }
    map.set(name, reason);
  }
  return map;
}

export function findStory(index: IndexEntry[], name: string, exportName: string) {
  const dir = `./src/components/${name}/`;
  return index.find(
    (e) => e.type === 'story' && e.importPath.startsWith(dir) && e.exportName === exportName,
  )?.id;
}

function classify(name: string, index: IndexEntry[], reactOnly: Map<string, string>): Component {
  const hasFixture = existsSync(fixturePath(name));
  const reason = reactOnly.get(name);
  if (reason !== undefined) {
    return hasFixture
      ? {
          kind: 'broken',
          name,
          problems: [`${name}.html exists, so remove ${name} from gates/react-only.json`],
        }
      : { kind: 'react-only', name, reason };
  }
  const problems: string[] = [];
  if (!hasFixture) {
    problems.push(
      `no fixture src/components/${name}/${name}.html (add it, or list ${name} in gates/react-only.json with a reason)`,
    );
  }
  const storyId = findStory(index, name, 'AllVariants');
  if (!storyId) problems.push(`no AllVariants story in storybook-static/index.json`);
  if (problems.length > 0 || !storyId) return { kind: 'broken', name, problems };
  return { kind: 'dual', name, storyId, fixture: fixturePath(name) };
}

export function discover(): Component[] {
  const index = readIndex();
  const reactOnly = readReactOnly();
  const dirs = readdirSync(PATHS.components, { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? [d.name] : []))
    .sort();
  const found = dirs.map((name) => classify(name, index, reactOnly));
  const stale = [...reactOnly.keys()].flatMap<Component>((name) =>
    dirs.includes(name)
      ? []
      : [
          {
            kind: 'broken',
            name,
            problems: [
              `gates/react-only.json lists ${name}, but src/components/${name} does not exist`,
            ],
          },
        ],
  );
  return [...found, ...stale];
}

export const duals = (all: Component[]): Dual[] => all.filter((c): c is Dual => c.kind === 'dual');

export function storyIdOf(name: string, exportName: string): string {
  const id = findStory(readIndex(), name, exportName);
  if (!id) throw new Error(`no ${exportName} story for ${name} in storybook-static/index.json`);
  return id;
}
