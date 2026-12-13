import type AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { AXE_DIALOG_EXCLUDED, AXE_DISABLED, AXE_REVIEWED_INCOMPLETE } from './axe-rules.ts';
import type { AxeData } from './gate-data.ts';

type Scope = { include?: string; exclude?: readonly string[] };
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
const AXE_SOURCE = readFileSync(
  createRequire(createRequire(import.meta.url).resolve('@axe-core/playwright')).resolve(
    'axe-core/axe.min.js',
  ),
  'utf8',
);

async function scan(page: Page, scope: Scope): Promise<Results> {
  if (!(await page.evaluate(() => (window as AxeWindow).__gatesAxe !== undefined))) {
    await page.evaluate(`${AXE_SOURCE}\n;window.__gatesAxe = window.axe;`);
  }
  const context = {
    include: scope.include ? [scope.include] : undefined,
    exclude: [...(scope.exclude ?? [])],
  };
  const rules = Object.fromEntries(AXE_DISABLED.map((d) => [d.rule, { enabled: false }]));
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

/** What axe looked at: the scope, the rules by outcome, and the elements it examined. */
function describe(scope: Scope, results: Results): AxeData {
  const ids = (list: Results['passes']) => list.map((r) => r.id).sort();
  const examined = new Set(
    [...results.passes, ...results.violations, ...results.incomplete].flatMap((r) =>
      r.nodes.map((n) => n.target.join(' ')),
    ),
  );
  return {
    kind: 'axe',
    scope: { include: scope.include, exclude: [...(scope.exclude ?? [])] },
    disabled: [...AXE_DISABLED],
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
): Promise<string[]> {
  const scope: Scope =
    rendering === 'react'
      ? open
        ? OPEN_SCOPE
        : { include: '#storybook-root' }
      : { include: 'body' };
  const results = await scan(page, scope);
  await note?.(describe(scope, results));
  return failuresOf(results, open, trapProven);
}
