import { MATRIX, type Scheme, type Theme } from './env.ts';
import { GUEST, GUEST_ORDERS } from './guest.ts';
import type { Component } from './registry.ts';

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
] as const;
export type Gate = (typeof GATES)[number];

export const RENDERINGS = [
  'react',
  'html',
  'react+html',
  'html inserted',
  'guest host-first',
  'guest os-first',
  '-',
] as const;
export type Rendering = (typeof RENDERINGS)[number];

/** One thing the suite verifies. A pair of '-' means the check does not depend on theme or scheme. */
export type Check = {
  gate: Gate;
  component: string;
  rendering: Rendering;
  theme: Theme | '-';
  scheme: Scheme | '-';
};

export const keyOf = (c: Check) =>
  [c.gate, c.component, c.rendering, c.theme, c.scheme].join(' | ');

/** The tag every assertion message carries, so a red line names gate, component, rendering and pair. */
export const tagOf = (c: Check) =>
  `${c.gate} | ${c.component} | ${c.rendering} | ${c.theme}/${c.scheme}`;

export const ANNOTATION = 'check';

const NONE = { theme: '-', scheme: '-' } as const;
const FIRST = { theme: 'default', scheme: 'light' } as const;

type At = Pick<Check, 'theme' | 'scheme'>;

const make = (gate: Gate, component: string, rendering: Rendering, at: At): Check => ({
  gate,
  component,
  rendering,
  ...at,
});

const renderingsOf = (c: Exclude<Component, { kind: 'broken' }>) =>
  c.kind === 'dual' ? (['react', 'html'] as const) : (['react'] as const);

function pairChecks(c: Exclude<Component, { kind: 'broken' }>, at: At): Check[] {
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

function onceChecks(c: Exclude<Component, { kind: 'broken' }>): Check[] {
  const dual = c.kind === 'dual';
  const keyboard: Rendering[] = [];
  if (c.gates.keyboard)
    keyboard.push('react', ...(dual ? (['html', 'html inserted'] as const) : []));
  return [
    ...(dual
      ? [make('G3 csp-source', c.name, 'html', NONE), make('G3 csp-story', c.name, 'react', FIRST)]
      : []),
    ...keyboard.map((r) => make('G7 keyboard', c.name, r, FIRST)),
  ];
}

const forComponent = (c: Component): Check[] =>
  c.kind === 'broken'
    ? [make('G5 coverage', c.name, '-', NONE)]
    : [
        make('G5 coverage', c.name, '-', NONE),
        ...onceChecks(c),
        ...MATRIX.flatMap((at) => pairChecks(c, at)),
      ];

/** Every check the suite must run for these components. The specs build the same keys as they run. */
export const plan = (all: readonly Component[]): Check[] => [
  ...MATRIX.map((at) => make('G4 contrast', '-', '-', at)),
  ...all.flatMap(forComponent),
  ...GUEST_ORDERS.flatMap((order) => guestChecks(order)),
];

/** One check per component in the guest list, one for the host page, one for os.css's layers. */
export const guestChecks = (order: (typeof GUEST_ORDERS)[number]): Check[] =>
  [...GUEST.map((g) => g.component), 'host', 'layers'].map((component) =>
    make('G8 guest', component, `guest ${order}`, FIRST),
  );
