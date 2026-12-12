import {
  MATRIX,
  pairsAt,
  VIEWPORTS,
  type Scheme,
  type Theme,
  type Viewport,
  type ViewportName,
} from './env.ts';
import { GUEST_ORDERS, type GuestOrder } from './guest.ts';
import type { Component, Dual } from './registry.ts';

export const GATES = [
  'G1 parity',
  'G2 axe',
  'G3 csp-source',
  'G3 csp-story',
  'G3 csp-load',
  'G4 contrast',
  'G5 coverage',
  'G6 density',
  'G7 keyboard',
  'G8 guest',
  'G9 hit-area',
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

const NONE = { theme: '-', scheme: '-' } as const;
const FIRST = { theme: 'default', scheme: 'light' } as const;

type At = Pick<Check, 'theme' | 'scheme'>;

const make = (gate: Gate, component: string, rendering: Rendering, at: At): CheckAt => ({
  gate,
  component,
  rendering,
  ...at,
});

const renderingsOf = (c: Exclude<Component, { kind: 'broken' }>) =>
  c.kind === 'dual' ? (['react', 'html'] as const) : (['react'] as const);

function pairChecks(c: Exclude<Component, { kind: 'broken' }>, at: At): CheckAt[] {
  const dual = c.kind === 'dual';
  return [
    ...(dual
      ? [make('G1 parity', c.name, 'react+html', at), make('G3 csp-load', c.name, 'html', at)]
      : []),
    ...(dual ? renderingsOf(c).map((r) => make('G2 axe', c.name, r, at)) : []),
    ...(c.gates.density.length > 0
      ? renderingsOf(c).map((r) => make('G6 density', c.name, r, at))
      : []),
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
    ...pairsAt(viewport).flatMap((at) => pairChecks(c, at)),
  ];
}

const planAt = (all: readonly Component[], viewport: Viewport): Check[] =>
  [
    ...(viewport.name === 'desktop' ? MATRIX.map((at) => make('G4 contrast', '-', '-', at)) : []),
    ...all.flatMap((c) => forComponent(c, viewport)),
    ...GUEST_ORDERS.flatMap((order) => guestChecks(order, all)),
  ].map((check) => ({ ...check, viewport: viewport.name }));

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
