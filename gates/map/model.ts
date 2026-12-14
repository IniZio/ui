import { keyOf, type Check } from '../checks.ts';
import type { DensityRow, GuestException, HitAreaException, Sides } from '../density.ts';
import type {
  AxeData,
  ParityData,
  ContrastData,
  DensityData,
  GateData,
  GuestData,
  HitAreaData,
  KeyboardData,
  RowBoxes,
  SourceData,
} from '../gate-data.ts';
import type { KeyStep } from '../overlay.ts';
import type { Pending } from '../pending.ts';
import { GATE_KINDS, type GateKind } from './gate-kinds.ts';
import { checkOf, type CheckRun, type RunSummary } from './run.ts';

/** What the code and the fixtures say about one component, read once before the model is built. */
export type ComponentIn = {
  name: string;
  kind: 'dual' | 'react-only' | 'broken';
  reason?: string;
  problems?: string[];
  rows: DensityRow[];
  keyboard?: readonly KeyStep[];
  phoneKeyboard?: readonly KeyStep[];
  open: boolean;
  states: string[];
  slots: string[];
  parityCells?: string;
  hitAreaExceptions: HitAreaException[];
  guestExceptions: GuestException[];
  /** The fixture page: how many interactive elements it has and the data-* attributes it uses. */
  fixture?: { interactive: number; attrs: { name: string; value: string }[] };
  /** The os-* classes the component's stylesheet defines. */
  classes: string[];
};

/** How often a density row's expected values were edited, from git history. */
export type RowHistory = {
  component: string;
  row: string;
  added: number;
  edited: number;
  /** Edits by the property whose expected value changed. */
  fields: Record<string, number>;
};

export type History = {
  commits: number;
  rows: RowHistory[];
  pending: { component: string; gate: string; added: number; removed: number }[];
  /** Commits whose gates file could not be read, with the reason. */
  unread: string[];
};

export type Inputs = {
  head: string;
  generated: string;
  plan: Check[];
  components: ComponentIn[];
  pending: readonly Pending[];
  history: History;
};

export const VIEWPORTS = ['desktop', 'tablet', 'phone'] as const;
export type ViewportId = (typeof VIEWPORTS)[number];

export type CellState = 'pass' | 'fail' | 'pending' | 'notrun' | 'gap' | 'na';

export type Cell = {
  gate: string;
  viewport: ViewportId;
  state: CellState;
  planned: number;
  ran: number;
  failed: number;
  pending: number;
  seconds: number;
  /** Why the cell is empty, or what looks hollow in a cell that ran. */
  note?: string;
  /** The check ran but looked at nothing it should have. */
  hollow?: boolean;
};

export type Gap = { kind: string; text: string; how: string };

export type RowView = {
  index: number;
  name: string;
  selector: string;
  pseudo?: string;
  history?: RowHistory;
  at: ViewportId[];
  /** By viewport: what the default theme measured on each rendering. */
  seen: Partial<
    Record<
      ViewportId,
      {
        react?: DensityData['rows'][number];
        html?: DensityData['rows'][number];
        /** The colour read of the row, from the colour check, when the row names a token. */
        colour?: DensityData['rows'][number];
        ok: boolean | null;
        skipped: boolean;
      }
    >
  >;
};

export type Picture = {
  viewport: ViewportId;
  scheme: 'light' | 'dark';
  story?: string;
  fixture?: string;
  overlay: boolean;
  storyBoxes: RowBoxes[];
  fixtureBoxes: RowBoxes[];
  size: [number, number];
  fixtureSize: [number, number];
  ratio: number | null;
};

export type ComponentPage = {
  name: string;
  kind: ComponentIn['kind'];
  reason?: string;
  input: ComponentIn;
  cells: Cell[];
  rows: RowView[];
  pictures: Picture[];
  /** The worst differing ratio over every theme at a viewport. */
  worstRatio: Partial<Record<ViewportId, number>>;
  parityCells: Partial<Record<ViewportId, (number | null)[]>>;
  keyboard: { viewport: ViewportId; rendering: string; data: KeyboardData; failedRows: string[] }[];
  hit: { viewport: ViewportId; rendering: string; data: HitAreaData }[];
  axe: { viewport: ViewportId; rendering: string; data: AxeData; failed: boolean }[];
  guest: { rendering: string; data: GuestData; state: string }[];
  source: { what: string; data: SourceData; state: string }[];
  pending: { entry: Pending; found: Record<string, number | undefined>; ran: boolean }[];
  seconds: Record<string, number>;
  failures: { key: string; errors: string[] }[];
  gaps: Gap[];
};

export type GateSummary = GateKind & {
  planned: number;
  passed: number;
  failed: number;
  pending: number;
  notRun: number;
  seconds: number;
  viewports: ViewportId[];
};

export type Repeated = {
  property: string;
  value: number | string;
  rows: string[];
  components: number;
};

export type Model = {
  head: string;
  generated: string;
  runs: {
    id: string;
    start: string;
    wallSeconds: number;
    workers: number;
    tests: number;
    testSeconds: number;
  }[];
  scope: {
    planned: number;
    ran: number;
    notRun: number;
    extra: number;
    partial: boolean;
    components: { ran: string[]; notRun: string[] };
    byViewport: Record<ViewportId, { planned: number; ran: number }>;
  };
  gates: GateSummary[];
  columns: { gate: string; viewport: ViewportId }[];
  matrix: { name: string; kind: string; cells: Cell[] }[];
  components: ComponentPage[];
  contrast: {
    pairs: number;
    worst: { pair: string; ratio: number; min: number; scheme: string }[];
  } | null;
  cost: {
    rows: RowHistory[];
    repeated: Repeated[];
    commits: number;
    unread: string[];
    pendingChurn: History['pending'];
  };
  timing: {
    byGate: Record<string, number>;
    outside: number;
    testSeconds: number;
    wallSeconds: number;
  };
  gapCounts: Record<string, number>;
};

const gateId = (check: { gate: string }) => /^G\d+/.exec(check.gate)?.[0] ?? check.gate;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const same = <T>(a: T, b: T) => JSON.stringify(a) === JSON.stringify(b);

/** Latest run wins, check by check. */
function merge(runs: readonly RunSummary[]): Map<string, CheckRun> {
  const merged = new Map<string, CheckRun>();
  for (const run of runs) for (const c of run.checks) merged.set(c.key, c);
  return merged;
}

const pendingMatch = (pending: readonly Pending[], check: Check) =>
  pending.find(
    (p) =>
      p.gate === check.gate &&
      p.component === check.component &&
      (p.viewports as readonly string[]).includes(check.viewport) &&
      (p.renderings ?? [check.rendering]).includes(check.rendering),
  );

/** The viewports at which the plan puts a check of each gate kind. */
function gateViewports(plan: readonly Check[]) {
  const where = new Map<string, Set<ViewportId>>();
  for (const c of plan) {
    const id = gateId(c);
    where.set(id, (where.get(id) ?? new Set()).add(c.viewport as ViewportId));
  }
  return where;
}

const GUEST_GATES = ['G1', 'G2', 'G3', 'G8'];

type Absence = { state: 'na' | 'gap'; note: string };

/** Why the keyboard gate has no check for a component: the phone table is for overlays, the desktop one for interactive fixtures. */
function keyboardAbsence(c: ComponentIn, viewport: ViewportId): Absence {
  if (viewport === 'phone') {
    return c.keyboard && c.open
      ? {
          state: 'gap',
          note: 'an overlay is a bottom sheet at phone width, and has no phoneKeyboard table',
        }
      : { state: 'na', note: 'a phone table is for overlays whose keys differ as a sheet' };
  }
  const n = c.fixture?.interactive ?? 0;
  return n > 0
    ? {
        state: 'gap',
        note: `the fixture has ${n} interactive elements and the gates file no keyboard table`,
      }
    : { state: 'na', note: 'no interactive element in the fixture' };
}

/** Why a gate has no check for this component at this viewport. A gap is a place a check could apply. */
function absence(
  c: ComponentIn,
  gate: string,
  viewport: ViewportId,
  where: Map<string, Set<ViewportId>>,
): Absence {
  const at = where.get(gate);
  if (!at?.has(viewport)) {
    const list = at ? [...at].join(' and ') : 'nowhere';
    return { state: 'na', note: `by design: the plan puts ${gate} checks at ${list} only` };
  }
  if (gate === 'G4') return { state: 'na', note: 'checks tokens, not a component' };
  if (c.kind === 'broken') {
    return { state: 'gap', note: `component is broken: ${c.problems?.[0] ?? 'see G5'}` };
  }
  if (c.kind === 'react-only' && GUEST_GATES.includes(gate)) {
    return { state: 'gap', note: `no plain HTML fixture: ${c.reason}` };
  }
  if (gate === 'G6') return { state: 'gap', note: 'the gates file has no density row' };
  if (gate === 'G10') return { state: 'gap', note: 'the gates file has no align row' };
  if (gate === 'G7') return keyboardAbsence(c, viewport);
  return { state: 'gap', note: `no ${gate} check planned for this component` };
}

const worstOf = (states: CellState[]): CellState =>
  states.includes('fail') ? 'fail' : states.includes('pending') ? 'pending' : 'pass';

/** The cell of one component, gate kind and viewport. */
function cellOf(
  name: string,
  gate: string,
  viewport: ViewportId,
  plan: readonly Check[],
  ran: Map<string, CheckRun>,
  pending: readonly Pending[],
  fallback: () => { state: 'na' | 'gap'; note: string },
): Cell {
  const planned = plan.filter(
    (c) => c.component === name && gateId(c) === gate && c.viewport === viewport,
  );
  const done = planned.flatMap((c) => {
    const r = ran.get(keyOf(c));
    return r ? [r] : [];
  });
  const base = { gate, viewport, planned: planned.length, ran: done.length };
  if (planned.length === 0) {
    const { state, note } = fallback();
    return { ...base, state, note, failed: 0, pending: 0, seconds: 0 };
  }
  const onPending = planned.filter((c) => pendingMatch(pending, c)).length;
  if (done.length === 0) {
    return { ...base, state: 'notrun', failed: 0, pending: onPending, seconds: 0 };
  }
  const hollow = hollowNote(gate, done);
  return {
    ...base,
    state: worstOf(done.map((r) => r.state)),
    failed: done.filter((r) => r.state === 'fail').length,
    pending: done.filter((r) => r.state === 'pending').length,
    seconds: sum(done.map((r) => r.seconds)),
    note: hollow,
    hollow: hollow !== undefined,
  };
}

/** A check that ran and looked at nothing is hollow. */
function hollowNote(gate: string, done: CheckRun[]): string | undefined {
  const data = done.flatMap((r) => (r.data ? [r.data] : []));
  if (
    gate === 'G9' &&
    data.length > 0 &&
    data.every((d) => d.kind === 'hit-area' && d.targets.length === 0)
  ) {
    return 'the check found no target to measure';
  }
  if (
    gate === 'G6' &&
    data.length > 0 &&
    data.every((d) => d.kind === 'density' && d.rows.every((r) => r.skipped || r.count === 0))
  ) {
    return 'no row matched an element';
  }
  return undefined;
}

const dataOf = <K extends GateData['kind']>(
  ran: Map<string, CheckRun>,
  key: string,
  kind: K,
): Extract<GateData, { kind: K }> | undefined => {
  const d = ran.get(key)?.data;
  return d && d.kind === kind ? (d as Extract<GateData, { kind: K }>) : undefined;
};

const keyFor = (
  gate: string,
  component: string,
  rendering: string,
  theme: string,
  scheme: string,
  viewport: string,
) => [gate, component, rendering, theme, scheme, viewport].join(' | ');

const selectorWords = (rows: readonly DensityRow[]) => rows.map((r) => r.selector).join(' ');

/** Gaps in what a component's gates look at, each derived from the stylesheet, the fixture and the rows. */
function gapsOf(c: ComponentIn, page: Pick<ComponentPage, 'hit'>): Gap[] {
  if (c.kind === 'broken') return [];
  const gaps: Gap[] = [];
  const text = selectorWords(c.rows);
  const used = new Set(text.match(/\.os-[a-z0-9-]+/g) ?? []);
  const unselected = c.classes.filter((k) => !used.has(`.${k}`));
  if (unselected.length > 0 && c.rows.length > 0) {
    gaps.push({
      kind: 'class',
      text: `${unselected.length} of ${c.classes.length} classes in the stylesheet are in no density row selector: ${unselected.map((k) => '.' + k).join(', ')}`,
      how: 'the os-* classes the component module defines, minus the classes its row selectors name',
    });
  }
  const attrs = c.fixture?.attrs ?? [];
  const names = [...new Set(attrs.map((a) => a.name))];
  const unnamed = names.filter((n) => !text.includes(`[${n}`));
  if (unnamed.length > 0) {
    gaps.push({
      kind: 'attribute',
      text: `attributes in the fixture that no row names: ${unnamed.join(', ')}`,
      how: 'the data-* attributes in the fixture HTML, minus the attributes the row selectors name',
    });
  }
  const values = attrs.filter(
    (a) =>
      !unnamed.includes(a.name) &&
      !text.includes(`[${a.name}="${a.value}"`) &&
      !text.includes(`[${a.name}=${a.value}`) &&
      !text.includes(`[${a.name}]`),
  );
  const uniqueValues = [...new Set(values.map((a) => `${a.name}="${a.value}"`))];
  if (uniqueValues.length > 0) {
    gaps.push({
      kind: 'state value',
      text: `values used in the fixture whose attribute some row names, but not that value: ${uniqueValues.join(', ')}`,
      how: 'the data-* values in the fixture HTML, minus the values the row selectors name',
    });
  }
  const interactive = c.fixture?.interactive ?? 0;
  if (interactive > 0 && !c.keyboard) {
    gaps.push({
      kind: 'keyboard',
      text: `the fixture has ${interactive} interactive elements and the component has no keyboard table`,
      how: 'interactive tags in the fixture HTML (button, link, input, select, textarea, summary, tabindex, role) against the gates file',
    });
  }
  const touched = page.hit.length > 0;
  if (interactive > 0 && touched && page.hit.every((h) => h.data.targets.length === 0)) {
    gaps.push({
      kind: 'hit area',
      text: `the fixture has ${interactive} interactive elements and the hit-area gate measured no target`,
      how: 'interactive tags in the fixture HTML against the targets the hit-area gate recorded',
    });
  }
  return gaps;
}

/** The sizes of a row, or of one of its overrides, that a token change has to touch. */
type Stated = Pick<
  DensityRow,
  'height' | 'width' | 'fontSize' | 'lineHeight' | 'fontWeight' | 'bottom' | 'border' | 'padding'
>;

const SIZES = ['height', 'width', 'fontSize', 'lineHeight', 'fontWeight', 'bottom'] as const;
const SIDED = ['border', 'padding'] as const;

const isUniform = (sides: Sides): sides is number => Number.isFinite(sides);

/** Numbers stated by more than two rows, so a token change has to touch each. */
export function repeatedLiterals(components: readonly ComponentIn[]): Repeated[] {
  const found = new Map<
    string,
    { property: string; value: number; rows: string[]; components: Set<string> }
  >();
  const add = (
    label: string,
    property: string,
    value: number | undefined,
    c: string,
    row: string,
  ) => {
    if (value === undefined) return;
    const k = `${label}${property} ${value}`;
    const entry = found.get(k) ?? {
      property: label + property,
      value,
      rows: [],
      components: new Set<string>(),
    };
    entry.rows.push(`${c}: ${row}`);
    entry.components.add(c);
    found.set(k, entry);
  };
  const sizes = (label: string, c: string, row: string, set: Stated) => {
    for (const p of SIZES) add(label, p, set[p], c, row);
    for (const p of SIDED) {
      const sides = set[p];
      if (sides === undefined) continue;
      if (isUniform(sides)) add(label, p, sides, c, row);
      else for (const [side, n] of Object.entries(sides)) add(label, `${p}-${side}`, n, c, row);
    }
  };
  for (const c of components) {
    for (const row of c.rows) {
      sizes('', c.name, row.name, row);
      if (row.coarse) sizes('coarse ', c.name, row.name, row.coarse);
      if (row.phone) sizes('phone ', c.name, row.name, row.phone);
    }
  }
  return [...found.values()]
    .flatMap((e) =>
      e.rows.length > 2
        ? [{ property: e.property, value: e.value, rows: e.rows, components: e.components.size }]
        : [],
    )
    .sort((a, b) => b.rows.length - a.rows.length || a.property.localeCompare(b.property));
}

type Mine = CheckRun[];

const parts = (r: CheckRun) => checkOf(r.key);

function rowViewsOf(c: ComponentIn, history: RowHistory[], ran: Map<string, CheckRun>): RowView[] {
  return c.rows.map((row, index) => {
    const seen: RowView['seen'] = {};
    for (const v of VIEWPORTS) {
      const pick = (rendering: string) =>
        dataOf(ran, keyFor('G6 density', c.name, rendering, 'default', 'light', v), 'density')
          ?.rows[index];
      const react = pick('react');
      const html = pick('html');
      const any = react ?? html;
      if (!any) continue;
      const colourOf = (rendering: string) =>
        dataOf(
          ran,
          keyFor('G6 colour', c.name, rendering, 'default', 'light', v),
          'density',
        )?.rows.find(
          (r) => r.name === any.name && r.selector === any.selector && r.pseudo === any.pseudo,
        );
      const colour = colourOf('react') ?? colourOf('html');
      const good = (r: typeof react) =>
        !r || r.skipped || r.got.every((g) => same(g.values, r.want));
      seen[v] = {
        react,
        html,
        skipped: any.skipped === true,
        colour,
        ok: any.skipped ? null : good(react) && good(html) && good(colour),
      };
    }
    return {
      index,
      name: row.name,
      selector: row.selector,
      pseudo: row.pseudo,
      history: history.find((h) => h.row === row.name),
      at: [...(row.at ?? VIEWPORTS)] as ViewportId[],
      seen,
    };
  });
}

/** The picture of one default-theme parity check, with the boxes of the rows on it. */
function pictureOf(r: CheckRun, data: ParityData): Picture | undefined {
  const k = parts(r);
  if (k.theme !== 'default' || !r.images.story) return undefined;
  return {
    viewport: k.viewport as ViewportId,
    scheme: k.scheme as 'light' | 'dark',
    story: r.images.story,
    fixture: r.images.fixture,
    overlay: data.overlay,
    storyBoxes: data.boxes?.story ?? [],
    fixtureBoxes: data.boxes?.fixture ?? [],
    size: data.story,
    fixtureSize: data.fixture,
    ratio: data.ratio,
  };
}

function parityOf(mine: Mine) {
  const pictures: Picture[] = [];
  const worstRatio: ComponentPage['worstRatio'] = {};
  const parityCells: ComponentPage['parityCells'] = {};
  for (const r of mine) {
    const k = parts(r);
    if (k.gate !== 'G1 parity' || r.data?.kind !== 'parity') continue;
    const v = k.viewport as ViewportId;
    if (r.data.ratio !== null) worstRatio[v] = Math.max(worstRatio[v] ?? 0, r.data.ratio);
    if (k.theme === 'default' && k.scheme === 'light') parityCells[v] = r.data.cells;
    const picture = pictureOf(r, r.data);
    if (picture) pictures.push(picture);
  }
  return { pictures, worstRatio, parityCells };
}

const ofGate = (mine: Mine, gate: string) => mine.filter((r) => parts(r).gate === gate);

function keyboardOf(mine: Mine): ComponentPage['keyboard'] {
  return ofGate(mine, 'G7 keyboard').flatMap((r) => {
    const data = r.data;
    if (data?.kind !== 'keyboard') return [];
    const failedRows = data.rows
      .filter((row) => r.errors.some((e) => e.includes(`: ${row.name}`)))
      .map((row) => row.name);
    return [
      {
        viewport: parts(r).viewport as ViewportId,
        rendering: parts(r).rendering,
        data,
        failedRows,
      },
    ];
  });
}

function hitOf(mine: Mine): ComponentPage['hit'] {
  return ofGate(mine, 'G9 hit-area').flatMap((r) =>
    r.data?.kind === 'hit-area'
      ? [{ viewport: parts(r).viewport as ViewportId, rendering: parts(r).rendering, data: r.data }]
      : [],
  );
}

function axeOf(mine: Mine): ComponentPage['axe'] {
  return ofGate(mine, 'G2 axe')
    .filter((r) => parts(r).theme === 'default' && parts(r).scheme === 'light')
    .flatMap((r) =>
      r.data?.kind === 'axe'
        ? [
            {
              viewport: parts(r).viewport as ViewportId,
              rendering: parts(r).rendering,
              data: r.data,
              failed: r.state === 'fail',
            },
          ]
        : [],
    );
}

const guestOf = (mine: Mine): ComponentPage['guest'] =>
  ofGate(mine, 'G8 guest').flatMap((r) =>
    r.data?.kind === 'guest'
      ? [{ rendering: parts(r).rendering, data: r.data, state: r.state }]
      : [],
  );

const sourceOf = (mine: Mine): ComponentPage['source'] =>
  mine.flatMap((r) =>
    r.data?.kind === 'source' ? [{ what: r.data.what, data: r.data, state: r.state }] : [],
  );

function secondsOf(mine: Mine) {
  const seconds: Record<string, number> = {};
  for (const r of mine) seconds[gateId(parts(r))] = (seconds[gateId(parts(r))] ?? 0) + r.seconds;
  return seconds;
}

function pendingOf(
  c: ComponentIn,
  inputs: Inputs,
  ran: Map<string, CheckRun>,
): ComponentPage['pending'] {
  return inputs.pending
    .filter((p) => p.component === c.name)
    .map((entry) => {
      const found: Record<string, number | undefined> = {};
      for (const p of inputs.plan.filter(
        (p) => p.component === c.name && pendingMatch([entry], p),
      )) {
        const r = ran.get(keyOf(p));
        if (r) found[p.viewport] = r.found;
      }
      return { entry, found, ran: Object.keys(found).length > 0 };
    });
}

function pageOf(
  c: ComponentIn,
  inputs: Inputs,
  ran: Map<string, CheckRun>,
  where: Map<string, Set<ViewportId>>,
): ComponentPage {
  const cells = GATE_KINDS.flatMap((g) =>
    VIEWPORTS.map((v) =>
      cellOf(c.name, g.id, v, inputs.plan, ran, inputs.pending, () => absence(c, g.id, v, where)),
    ),
  );
  const mine = [...ran.values()].filter((r) => parts(r).component === c.name);
  const history = inputs.history.rows.filter((h) => h.component === c.name);
  const page = {
    name: c.name,
    kind: c.kind,
    reason: c.reason,
    input: c,
    cells,
    rows: rowViewsOf(c, history, ran),
    ...parityOf(mine),
    keyboard: keyboardOf(mine),
    hit: hitOf(mine),
    axe: axeOf(mine),
    guest: guestOf(mine),
    source: sourceOf(mine),
    pending: pendingOf(c, inputs, ran),
    seconds: secondsOf(mine),
    failures: mine.flatMap((r) => (r.state === 'fail' ? [{ key: r.key, errors: r.errors }] : [])),
    gaps: [],
  } satisfies ComponentPage;
  return { ...page, gaps: gapsOf(c, page) };
}

/** Turns a plan, the code's own facts and the finished runs into everything the pages show. */
export function buildModel(inputs: Inputs, runs: readonly RunSummary[]): Model {
  const ran = merge(runs);
  const planKeys = new Set(inputs.plan.map(keyOf));
  const where = gateViewports(inputs.plan);
  const covered = inputs.plan.filter((c) => ran.has(keyOf(c)));
  const columns = GATE_KINDS.flatMap((g) => VIEWPORTS.map((v) => ({ gate: g.id, viewport: v })));
  const pages = inputs.components.map((c) => pageOf(c, inputs, ran, where));

  const extraNames = [...new Set(inputs.plan.map((c) => c.component))].filter(
    (n) => !inputs.components.some((c) => c.name === n),
  );
  const extra = extraNames.map((name) => ({
    name: name === '-' ? 'tokens' : name,
    kind: 'suite',
    cells: GATE_KINDS.flatMap((g) =>
      VIEWPORTS.map((v) =>
        cellOf(name, g.id, v, inputs.plan, ran, inputs.pending, () => ({
          state: 'na' as const,
          note: 'a suite-wide check, not a component one',
        })),
      ),
    ),
  }));

  const gates: GateSummary[] = GATE_KINDS.map((g) => {
    const planned = inputs.plan.filter((c) => gateId(c) === g.id);
    const results = planned.flatMap((c) => {
      const r = ran.get(keyOf(c));
      return r ? [r] : [];
    });
    return {
      ...g,
      planned: planned.length,
      passed: results.filter((r) => r.state === 'pass').length,
      failed: results.filter((r) => r.state === 'fail').length,
      pending: planned.filter((c) => pendingMatch(inputs.pending, c)).length,
      notRun: planned.length - results.length,
      seconds: sum(results.map((r) => r.seconds)),
      viewports: [...(where.get(g.id) ?? [])],
    };
  });

  const byViewport = Object.fromEntries(
    VIEWPORTS.map((v) => [
      v,
      {
        planned: inputs.plan.filter((c) => c.viewport === v).length,
        ran: covered.filter((c) => c.viewport === v).length,
      },
    ]),
  ) as Model['scope']['byViewport'];
  const ranNames = new Set(covered.map((c) => c.component));

  const contrast = [...ran.values()].flatMap((r) =>
    r.data?.kind === 'contrast' ? [{ r, d: r.data as ContrastData }] : [],
  );
  const worst = contrast
    .flatMap(({ r, d }) =>
      d.pairs.map((p) => ({ ...p, scheme: checkOf(r.key).theme + '/' + checkOf(r.key).scheme })),
    )
    .sort((a, b) => a.ratio / a.min - b.ratio / b.min)
    .slice(0, 8);

  const outside = sum(runs.map((r) => r.byGate['outside steps'] ?? 0));
  const byGate: Record<string, number> = {};
  for (const r of runs)
    for (const [g, s] of Object.entries(r.byGate)) byGate[g] = (byGate[g] ?? 0) + s;

  return {
    head: inputs.head,
    generated: inputs.generated,
    runs: runs.map(({ id, start, wallSeconds, workers, tests, testSeconds }) => ({
      id,
      start,
      wallSeconds,
      workers,
      tests,
      testSeconds,
    })),
    scope: {
      planned: inputs.plan.length,
      ran: covered.length,
      notRun: inputs.plan.length - covered.length,
      extra: [...ran.keys()].filter((k) => !planKeys.has(k)).length,
      partial: covered.length < inputs.plan.length,
      components: {
        ran: inputs.components.filter((c) => ranNames.has(c.name)).map((c) => c.name),
        notRun: inputs.components.filter((c) => !ranNames.has(c.name)).map((c) => c.name),
      },
      byViewport,
    },
    gates,
    columns,
    matrix: [...pages.map((p) => ({ name: p.name, kind: p.kind, cells: p.cells })), ...extra],
    components: pages,
    contrast: contrast.length > 0 ? { pairs: contrast[0]?.d.pairs.length ?? 0, worst } : null,
    cost: {
      rows: [...inputs.history.rows].sort((a, b) => b.edited - a.edited || b.added - a.added),
      repeated: repeatedLiterals(inputs.components),
      commits: inputs.history.commits,
      unread: inputs.history.unread,
      pendingChurn: inputs.history.pending,
    },
    timing: {
      byGate,
      outside,
      testSeconds: sum(runs.map((r) => r.testSeconds)),
      wallSeconds: sum(runs.map((r) => r.wallSeconds)),
    },
    gapCounts: Object.fromEntries(
      [...new Set(pages.flatMap((p) => p.gaps.map((g) => g.kind)))].map((k) => [
        k,
        pages.filter((p) => p.gaps.some((g) => g.kind === k)).length,
      ]),
    ),
  };
}
