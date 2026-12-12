import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { DensityRow } from '../density.ts';
import type { History, RowHistory } from './model.ts';

type Row = DensityRow;
type PendingEntry = { gate: string; component: string; viewports: string[]; renderings?: string[] };
type Commit = { hash: string; files: { status: string; path: string }[] };
type Count = Pick<RowHistory, 'added' | 'edited' | 'fields'>;
type Churn = { added: number; removed: number };

const PATHSPEC = ['src/components/*/*.gates.ts', 'gates/pending.ts'];
const PENDING_FILE = 'gates/pending.ts';
const OVERRIDES = ['coarse', 'phone', 'themes'];

const git = (root: string, args: string[]) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });

/** The fields a row states as values to expect, flattened: overrides by their own names. */
function expectedOf(row: Row) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) {
    if (k === 'name' || k === 'selector') continue;
    const inner = OVERRIDES.includes(k) ? Object.entries(Object(v)) : [];
    if (inner.length === 0) out[k] = JSON.stringify(v);
    for (const [name, value] of inner) out[`${k}.${name}`] = JSON.stringify(value);
  }
  return out;
}

/** The fields, selector included, that differ between two versions of a row. */
function changed(before: Row, after: Row): string[] {
  const a = Object.assign(expectedOf(before), { selector: before.selector });
  const b = Object.assign(expectedOf(after), { selector: after.selector });
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].filter((k) => a[k] !== b[k]);
}

/** The commits that touched a gates file, oldest first, with the files each touched. */
function commitsOf(root: string): Commit[] {
  const log = git(root, [
    'log',
    '--reverse',
    '--no-merges',
    '--format=@%H',
    '--name-status',
    '--no-renames',
    '--',
    ...PATHSPEC,
  ]);
  const commits: Commit[] = [];
  for (const line of log.split('\n')) {
    if (line.startsWith('@')) commits.push({ hash: line.slice(1), files: [] });
    const [status, path] = line.split('\t');
    if (path) commits.at(-1)?.files.push({ status: status as string, path });
  }
  return commits;
}

const sameRow = (before: Row[], next: Row[], row: Row) =>
  before.find((b) => b.name === row.name) ??
  before.find((b) => b.selector === row.selector && !next.some((r) => r.name === b.name));

/** A row renamed in place carries its history to the new name. */
function carry(from: Count | undefined, to: Count) {
  if (!from) return;
  to.added += from.added;
  to.edited += from.edited;
  for (const [f, v] of Object.entries(from.fields)) to.fields[f] = (to.fields[f] ?? 0) + v;
}

/** Counts what a commit did to one row of a component. */
function countRow(
  counts: Map<string, Count>,
  component: string,
  before: Row[],
  next: Row[],
  row: Row,
) {
  const count = counts.get(`${component}|${row.name}`) ?? { added: 0, edited: 0, fields: {} };
  counts.set(`${component}|${row.name}`, count);
  const same = sameRow(before, next, row);
  if (!same) {
    count.added += 1;
    return;
  }
  if (same.name !== row.name) carry(counts.get(`${component}|${same.name}`), count);
  const fields = changed(same, row);
  if (fields.some((f) => f !== 'selector')) count.edited += 1;
  for (const f of fields) count.fields[f] = (count.fields[f] ?? 0) + 1;
}

const signature = (p: PendingEntry) =>
  `${p.component}|${p.gate}|${p.viewports.join(',')}|${(p.renderings ?? []).join(',')}`;

/** Counts the entries a commit added to the pending list and removed from it. */
function countPending(churn: Map<string, Churn>, before: PendingEntry[], next: PendingEntry[]) {
  const bump = (p: PendingEntry, field: keyof Churn) => {
    const key = `${p.component}|${p.gate}`;
    const entry = churn.get(key) ?? { added: 0, removed: 0 };
    entry[field] += 1;
    churn.set(key, entry);
  };
  const had = new Set(before.map(signature));
  const has = new Set(next.map(signature));
  for (const p of next) if (!had.has(signature(p))) bump(p, 'added');
  for (const p of before) if (!has.has(signature(p))) bump(p, 'removed');
}

type Loaded = { density?: Row[]; pending?: PendingEntry[] };

/** What the history reads from an imported gates file. */
type GatesModule = { default?: { density?: Row[] }; PENDING?: PendingEntry[] };

/** The boundary for an old version of a gates file: the rows or the pending list, whichever the file holds. */
function parseGatesModule(mod: GatesModule, isPending: boolean): Loaded {
  return isPending ? { pending: mod.PENDING ?? [] } : { density: mod.default?.density ?? [] };
}

/** Imports one version of a gates file, or says why it cannot be read. */
async function load(file: string, isPending: boolean): Promise<Loaded> {
  const mod: GatesModule = await import(pathToFileURL(file).href);
  return parseGatesModule(mod, isPending);
}

/** One version of a gates file, read from a commit. Null when it cannot be imported, with the reason pushed to unread. */
async function version(
  root: string,
  temp: string,
  n: number,
  hash: string,
  path: string,
  unread: string[],
) {
  const file = join(temp, `v${n}.ts`);
  writeFileSync(file, git(root, ['show', `${hash}:${path}`]));
  const read = await load(file, path === PENDING_FILE).catch((error: Error) => error);
  if (!(read instanceof Error)) return read;
  unread.push(`${hash.slice(0, 7)} ${path}: ${read.message.split('\n')[0]}`);
  return null;
}

type Walk = {
  root: string;
  temp: string;
  n: number;
  counts: Map<string, Count>;
  churn: Map<string, Churn>;
  unread: string[];
  last: Map<string, Loaded>;
};

/** Applies one file of one commit to the counts. */
async function walkFile(w: Walk, hash: string, { status, path }: Commit['files'][number]) {
  const next =
    status === 'D' ? {} : await version(w.root, w.temp, (w.n += 1), hash, path, w.unread);
  if (!next) return;
  const before = w.last.get(path) ?? {};
  if (path === PENDING_FILE) countPending(w.churn, before.pending ?? [], next.pending ?? []);
  else countFile(w.counts, path, before.density ?? [], next.density ?? []);
  w.last.set(path, next);
}

/** Walks the history of every gates file, oldest first, and counts what each commit did to each row. */
export async function readHistory(root: string): Promise<History> {
  const commits = commitsOf(root);
  const temp = mkdtempSync(join(tmpdir(), 'gate-history-'));
  const w: Walk = {
    root,
    temp,
    n: 0,
    counts: new Map(),
    churn: new Map(),
    unread: [],
    last: new Map(),
  };
  try {
    for (const { hash, files } of commits) for (const file of files) await walkFile(w, hash, file);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  const split = (key: string) => key.split('|') as [string, string];
  return {
    commits: commits.length,
    rows: [...w.counts].map(([key, c]) => ({ component: split(key)[0], row: split(key)[1], ...c })),
    pending: [...w.churn].map(([key, c]) => ({
      component: split(key)[0],
      gate: split(key)[1],
      ...c,
    })),
    unread: w.unread,
  };
}

function countFile(counts: Map<string, Count>, path: string, before: Row[], next: Row[]) {
  const component = /components\/([^/]+)\//.exec(path)?.[1] ?? path;
  for (const row of next) countRow(counts, component, before, next, row);
}
