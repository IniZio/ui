import type AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  AXE_DIALOG_EXCLUDED,
  AXE_DISABLED,
  AXE_REVIEWED_INCOMPLETE,
  type DisabledRule,
} from './axe-rules.ts';
import type { AxeData } from './gate-data.ts';

export type Scope = { include?: string; exclude?: readonly string[] };
type Results = Awaited<ReturnType<AxeBuilder['analyze']>>;
type AxeWindow = Window & {
  /** Our copy of axe. Storybook's a11y add-on keeps its own at window.axe, and runs it after each render. */
  __gatesAxe?: {
    run: (
      context: { include?: string[]; exclude?: string[] },
      options: { rules: Record<string, { enabled: boolean }> },
    ) => Promise<Results>;
  };
};

/**
 * The axe-core that @axe-core/playwright is pinned to. The gates run it in the page themselves:
 * AxeBuilder opens a second page for every scan, which cost more than the scan.
 */
const axeRequire = createRequire(createRequire(import.meta.url).resolve('@axe-core/playwright'));
const AXE_SOURCE = readFileSync(axeRequire.resolve('axe-core/axe.min.js'), 'utf8');

type RuleMeta = { ruleId: string; tags: string[] };
const AXE_RULES = (axeRequire('axe-core') as { getRules: () => RuleMeta[] }).getRules();

/**
 * The rules whose result depends on the colours of the page, from axe's own metadata: the rules
 * it tags cat.color. test/axe-colour-rules.test.mjs checks that no other rule's source reads a colour.
 */
export const COLOUR_RULES: readonly string[] = AXE_RULES.flatMap((rule) =>
  rule.tags.includes('cat.color') ? [rule.ruleId] : [],
);

/**
 * Which rules a scan runs: the ones that do not read colour, on the geometry pairs, the ones that
 * do, on every pair, or every rule, for the check that the split loses nothing.
 */
export type AxeRules = 'geometry' | 'colour' | 'all';

const COLOUR_ONLY_REASON = 'Reads colour, so G2 colour runs it on every theme and scheme.';
const GEOMETRY_ONLY_REASON = 'Does not read colour, so G2 axe runs it on the geometry pairs.';

/** The rules a scan of this kind leaves out, each with its reason. */
function disabledFor(rules: AxeRules): DisabledRule[] {
  if (rules === 'all') return [...AXE_DISABLED];
  if (rules === 'geometry') {
    return [...AXE_DISABLED, ...COLOUR_RULES.map((rule) => ({ rule, reason: COLOUR_ONLY_REASON }))];
  }
  const kept = new Set(COLOUR_RULES);
  const off = new Set(AXE_DISABLED.map((d) => d.rule));
  return [
    ...AXE_DISABLED,
    ...AXE_RULES.flatMap((r) =>
      kept.has(r.ruleId) || off.has(r.ruleId)
        ? []
        : [{ rule: r.ruleId, reason: GEOMETRY_ONLY_REASON }],
    ),
  ];
}

export async function scan(page: Page, scope: Scope, kind: AxeRules): Promise<Results> {
  if (!(await page.evaluate(() => (window as AxeWindow).__gatesAxe !== undefined))) {
    await page.evaluate(`${AXE_SOURCE}\n;window.__gatesAxe = window.axe;`);
  }
  const context = {
    include: scope.include ? [scope.include] : undefined,
    exclude: [...(scope.exclude ?? [])],
  };
  const rules = Object.fromEntries(disabledFor(kind).map((d) => [d.rule, { enabled: false }]));
  return page.evaluate(
    ({ context, rules }) => {
      const axe = (window as AxeWindow).__gatesAxe;
      if (!axe) throw new Error('axe is not loaded');
      return axe.run(context, { rules });
    },
    { context, rules },
  );
}

const nodesOf = (results: Results['violations']) =>
  results.flatMap((v) =>
    v.nodes.map(
      (n) =>
        `${v.id} (${v.impact}): ${n.target.join(' ')} ${n.html.slice(0, 200)} ${n.any[0]?.message ?? ''}`,
    ),
  );

const reviewed = (line: string) =>
  AXE_REVIEWED_INCOMPLETE.some((r) => line.startsWith(r.rule) && line.includes(r.marker));

/** Violations, plus the focus-behind-aria-hidden check axe leaves incomplete for a modal. */
const failuresOf = ({ violations, incomplete }: Results, open: boolean, trapProven: boolean) => [
  ...nodesOf(violations),
  ...(open
    ? nodesOf(incomplete.filter((r) => r.id === 'aria-hidden-focus'))
        .filter((n) => !(trapProven && reviewed(n)))
        .map((n) => `incomplete ${n}`)
    : []),
];

// An open overlay is portalled outside #storybook-root, so the story is scanned as a whole page.
const OPEN_SCOPE: Scope = { exclude: AXE_DIALOG_EXCLUDED.map((e) => e.selector) };

/** The part of the page axe scans: the story root, an open overlay's whole page, or the fixture body. */
export const scopeOf = (rendering: 'react' | 'html', open: boolean): Scope => {
  if (rendering === 'html') return { include: 'body' };
  return open ? OPEN_SCOPE : { include: '#storybook-root' };
};

/** What axe looked at: the scope, the rules by outcome, and the elements it examined. */
function describe(scope: Scope, results: Results, rules: AxeRules): AxeData {
  const ids = (list: Results['passes']) => list.map((r) => r.id).sort();
  const examined = new Set(
    [...results.passes, ...results.violations, ...results.incomplete].flatMap((r) =>
      r.nodes.map((n) => n.target.join(' ')),
    ),
  );
  return {
    kind: 'axe',
    scope: { include: scope.include, exclude: [...(scope.exclude ?? [])] },
    disabled: disabledFor(rules === 'colour' ? 'all' : rules),
    only: rules === 'colour' ? [...COLOUR_RULES] : undefined,
    excluded: [...AXE_DIALOG_EXCLUDED],
    passed: ids(results.passes),
    violated: ids(results.violations),
    incomplete: ids(results.incomplete),
    inapplicable: ids(results.inapplicable),
    nodes: examined.size,
  };
}

/** What axe finds in the story or in the fixture; an empty list passes. note receives what axe looked at. */
export async function axeFailures(
  page: Page,
  rendering: 'react' | 'html',
  open: boolean,
  trapProven: boolean,
  note?: (data: AxeData) => Promise<void>,
  rules: AxeRules = 'all',
): Promise<string[]> {
  const scope = scopeOf(rendering, open);
  const results = await scan(page, scope, rules);
  await note?.(describe(scope, results, rules));
  return failuresOf(results, open, trapProven);
}
