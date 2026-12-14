import {
  pairsAt,
  VIEWPORTS,
  type PairScope,
  type Scheme,
  type Theme,
  type Viewport,
  type ViewportName,
} from './env.ts';
import { readsColour } from './density.ts';
import { GUEST_ORDERS, type GuestOrder } from './guest.ts';
import type { Component, Dual } from './registry.ts';

export const GATES = [
  'G1 parity',
  'G2 axe',
  'G2 colour',
  'G3 csp-source',
  'G3 csp-story',
  'G3 csp-load',
  'G4 contrast',
  'G5 coverage',
  'G6 density',
  'G6 colour',
  'G7 keyboard',
  'G8 guest',
  'G9 hit-area',
  'G10 align',
] as const;
export type Gate = (typeof GATES)[number];

export const RENDERINGS = [
  'react',
  'html',
  'react+html',
  'html inserted',
  'guest host-first',
  'guest os-first',
  'guest slot host-first',
  'guest slot os-first',
  '-',
] as const;
export type Rendering = (typeof RENDERINGS)[number];

/**
 * One thing the suite verifies at one viewport. A pair of '-' means the check does not depend on
 * theme or scheme.
 */
export type Check = {
  gate: Gate;
  component: string;
  rendering: Rendering;
  theme: Theme | '-';
  scheme: Scheme | '-';
  viewport: ViewportName;
};

/** A check as a spec names it. The viewport is the Playwright project that runs the spec. */
export type CheckAt = Omit<Check, 'viewport'>;

export const keyOf = (c: Check) =>
  [c.gate, c.component, c.rendering, c.theme, c.scheme, c.viewport].join(' | ');

/** The tag every assertion message carries, so a red line names gate, component, rendering, pair and viewport. */
export const tagOf = (c: Check) =>
  `${c.gate} | ${c.component} | ${c.rendering} | ${c.theme}/${c.scheme} | ${c.viewport}`;

export const ANNOTATION = 'check';

/**
 * The pairs each gate walks. Geometry does not change with the theme, so the gates that measure it
 * walk the pairs that cover every geometry knob. Colour changes with every theme and scheme, so
 * the gates that read it walk every pair. A gate not listed here does not walk pairs.
 */
export const PAIR_SCOPE = {
  'G1 parity': 'geometry',
  'G2 axe': 'geometry',
  'G2 colour': 'every',
  'G3 csp-load': 'geometry',
  'G4 contrast': 'every',
  'G6 density': 'geometry',
  'G6 colour': 'every',
  'G10 align': 'geometry',
} as const satisfies Partial<Record<Gate, PairScope>>;
export type PairGate = keyof typeof PAIR_SCOPE;

const NONE = { theme: '-', scheme: '-' } as const;
const FIRST = { theme: 'default', scheme: 'light' } as const;

type At = Pick<Check, 'theme' | 'scheme'>;

const onPairs = (
  gate: PairGate,
  viewport: Viewport,
  component: string,
  rendering: Rendering,
): CheckAt[] =>
  pairsAt(viewport, PAIR_SCOPE[gate]).map((at) => make(gate, component, rendering, at));

const make = (gate: Gate, component: string, rendering: Rendering, at: At): CheckAt => ({
  gate,
  component,
  rendering,
  ...at,
});

const renderingsOf = (c: Exclude<Component, { kind: 'broken' }>) =>
  c.kind === 'dual' ? (['react', 'html'] as const) : (['react'] as const);

/** A density row that names a token reads a colour, so the colour of those rows is checked on every pair. */
const readsColourOf = (c: Exclude<Component, { kind: 'broken' }>) =>
  c.gates.density.some(readsColour);

function pairChecks(c: Exclude<Component, { kind: 'broken' }>, viewport: Viewport): CheckAt[] {
  const dual = c.kind === 'dual';
  const each = (gate: PairGate) =>
    renderingsOf(c).flatMap((r) => onPairs(gate, viewport, c.name, r));
  return [
    ...(dual
      ? [
          ...onPairs('G1 parity', viewport, c.name, 'react+html'),
          ...onPairs('G3 csp-load', viewport, c.name, 'html'),
          ...each('G2 axe'),
          ...each('G2 colour'),
        ]
      : []),
    ...(c.gates.density.length > 0 ? each('G6 density') : []),
    ...(readsColourOf(c) ? each('G6 colour') : []),
    ...((c.gates.align ?? []).length > 0 ? each('G10 align') : []),
  ];
}

/** The renderings the keyboard gate runs a table on: the story, and for a fixture the page and the page inserted after load. */
const keyboardRenderings = (c: Exclude<Component, { kind: 'broken' }>): Rendering[] =>
  c.kind === 'dual' ? ['react', 'html', 'html inserted'] : ['react'];

function onceChecks(c: Exclude<Component, { kind: 'broken' }>): CheckAt[] {
  const dual = c.kind === 'dual';
  const keyboard = c.gates.keyboard ? keyboardRenderings(c) : [];
  return [
    ...(dual
      ? [make('G3 csp-source', c.name, 'html', NONE), make('G3 csp-story', c.name, 'react', FIRST)]
      : []),
    ...keyboard.map((r) => make('G7 keyboard', c.name, r, FIRST)),
  ];
}

/** The hit-area gate measures where a finger lands, so it runs only where the pointer is coarse. */
const hitAreaChecks = (c: Exclude<Component, { kind: 'broken' }>): CheckAt[] =>
  renderingsOf(c).map((r) => make('G9 hit-area', c.name, r, FIRST));

/** A table of keyboard rows for phone width runs at the phone viewport, where overlays are bottom sheets. */
const phoneKeyboardChecks = (c: Exclude<Component, { kind: 'broken' }>): CheckAt[] =>
  c.gates.phoneKeyboard
    ? keyboardRenderings(c).map((r) => make('G7 keyboard', c.name, r, FIRST))
    : [];

/** Coverage, contrast, the source checks and the keyboard do not depend on the viewport: desktop runs them. Phone runs a phone keyboard table. */
function forComponent(c: Component, viewport: Viewport): CheckAt[] {
  const desktop = viewport.name === 'desktop';
  const coverage = desktop ? [make('G5 coverage', c.name, '-', NONE)] : [];
  if (c.kind === 'broken') return coverage;
  return [
    ...coverage,
    ...(desktop ? onceChecks(c) : []),
    ...(viewport.name === 'phone' ? phoneKeyboardChecks(c) : []),
    ...(viewport.coarse ? hitAreaChecks(c) : []),
    ...pairChecks(c, viewport),
  ];
}

const planAt = (all: readonly Component[], viewport: Viewport): Check[] =>
  [
    ...(viewport.name === 'desktop'
      ? pairsAt(viewport, PAIR_SCOPE['G4 contrast']).map((at) => make('G4 contrast', '-', '-', at))
      : []),
    ...all.flatMap((c) => forComponent(c, viewport)),
    ...GUEST_ORDERS.flatMap((order) => guestChecks(order, all)),
  ].map((check) => ({ ...check, viewport: viewport.name }));

/** The component, viewport and pair of every check that walks pairs, as one key. */
const walkKey = (c: Pick<Check, 'component' | 'viewport' | 'theme' | 'scheme'>) =>
  [c.component, c.viewport, c.theme, c.scheme].join(' | ');

/** The pairs the plan walks for a component at a viewport, in the order of the viewport's pairs. */
export function walkedPairs(planned: readonly Check[], component: string, viewport: Viewport) {
  const walked = new Set(planned.flatMap((c) => (c.gate in PAIR_SCOPE ? [walkKey(c)] : [])));
  return pairsAt(viewport, 'every').filter((pair) =>
    walked.has(walkKey({ component, viewport: viewport.name, ...pair })),
  );
}

/** Every check the suite must run for these components. The specs build the same keys as they run. */
export const plan = (all: readonly Component[]): Check[] =>
  VIEWPORTS.flatMap((viewport) => planAt(all, viewport));

const withFixture = (all: readonly Component[]) => all.filter((c): c is Dual => c.kind === 'dual');

/**
 * One check per component with a fixture, one more for each that declares slots, one for the
 * host page and one for os.css's layers.
 */
export const guestChecks = (order: GuestOrder, all: readonly Component[]): CheckAt[] => {
  const fixtures = withFixture(all);
  return [
    ...fixtures.map((c) => make('G8 guest', c.name, `guest ${order}`, FIRST)),
    ...fixtures
      .filter((c) => (c.gates.slots ?? []).length > 0)
      .map((c) => make('G8 guest', c.name, `guest slot ${order}`, FIRST)),
    ...['host', 'layers'].map((name) => make('G8 guest', name, `guest ${order}`, FIRST)),
  ];
};
