import type { Locator, Page, TestInfo } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import type { AlignRow } from './align.ts';
import type { DensityRow, Sizes } from './density.ts';
import type { ViewportName } from './env.ts';

/**
 * What a check leaves on its test, on pass as well as fail, for gates/map to read. Data goes as a
 * JSON attachment named "gate-data <check key>". A picture goes as a PNG named
 * "gate-image <check key> <role>". The key is keyOf() of the check.
 */
export const DATA = 'gate-data';
export const IMAGE = 'gate-image';

/** A box in CSS px, from the top left of the picture it is drawn on. */
export type Box = { x: number; y: number; w: number; h: number };

/** The elements one density row matched, as boxes on a screenshot. */
export type RowBoxes = { row: number; boxes: Box[] };

export type DensityData = {
  kind: 'density';
  rows: {
    name: string;
    selector: string;
    pseudo?: string;
    /** The row does not apply at this viewport. */
    skipped?: true;
    count: number;
    want: Sizes;
    /** The distinct measured values, each with the number of elements that measured them. */
    got: { values: Sizes; n: number }[];
  }[];
};

export type ParityData = {
  kind: 'parity';
  ratio: number | null;
  limit: number;
  story: [number, number];
  fixture: [number, number];
  /** Differing ratio of each parity cell, in order. */
  cells: (number | null)[];
  /** The picture is the viewport with an overlay open, not the component's root. */
  overlay: boolean;
  /** Density rows' matched elements on each picture, when the pair is pictured. */
  boxes?: { story: RowBoxes[]; fixture: RowBoxes[] };
  images: string[];
};

export type HitTarget = {
  label: string;
  box: Box;
  hit: { width: number; height: number } | null;
  small: boolean;
  exempt?: true;
  /** Box from the top left of the component root, or of the viewport for an open overlay. */
  space: 'root' | 'viewport';
};

export type HitAreaData = { kind: 'hit-area'; min: number; targets: HitTarget[] };

export type AxeData = {
  kind: 'axe';
  scope: { include?: string; exclude: string[] };
  disabled: { rule: string; reason: string }[];
  /** The rules the scan ran, when it ran a named set instead of every rule not disabled. */
  only?: string[];
  excluded: { selector: string; reason: string }[];
  passed: string[];
  violated: string[];
  incomplete: string[];
  inapplicable: string[];
  /** Distinct elements axe examined. */
  nodes: number;
};

export type KeyboardData = {
  kind: 'keyboard';
  table: 'keyboard' | 'phoneKeyboard';
  rows: { name: string; do?: readonly unknown[]; expect: unknown }[];
};

export type ContrastData = {
  kind: 'contrast';
  pairs: { pair: string; ratio: number; min: number }[];
};

export type GuestData = {
  kind: 'guest';
  what: 'elements' | 'slots' | 'host' | 'layers';
  /** Package elements compared, host probes read or slots filled. */
  compared: number;
  /** Computed properties read on each. */
  props: number;
  slots?: { slot: string; found: boolean }[];
  exceptions?: { selector: string; props: readonly string[]; reason: string }[];
  stray?: number;
};

export type SourceData = {
  kind: 'source';
  what: 'csp-source' | 'csp-story' | 'csp-load' | 'coverage';
  /** What the check looks for, or the policy it runs under. */
  looks: string[];
  /** Elements or bytes scanned, when the check counts them. */
  scanned?: number;
  found: number;
};

/** What the alignment gate measured for each row: how many elements, and the largest offset. */
export type AlignData = {
  kind: 'align';
  tolerance: number;
  rows: {
    name: string;
    check: AlignRow['check'];
    /** The row does not apply at this viewport. */
    skipped?: true;
    count: number;
    /** The largest offset measured, in px, or null when nothing was measured. */
    worst: number | null;
    /** Offsets beyond the tolerance, and shapes the row did not find. */
    failed: number;
  }[];
};

export type GateData =
  | DensityData
  | AlignData
  | ParityData
  | HitAreaData
  | AxeData
  | KeyboardData
  | ContrastData
  | GuestData
  | SourceData;

export async function attachData(info: TestInfo, key: string, data: GateData) {
  await info.attach(`${DATA} ${key}`, {
    body: JSON.stringify(data),
    contentType: 'application/json',
  });
}

let pictures = 0;

export async function attachImage(info: TestInfo, key: string, role: string, png: Buffer) {
  const path = info.outputPath(`gate-image-${role}-${(pictures += 1)}.png`);
  writeFileSync(path, png);
  await info.attach(`${IMAGE} ${key} ${role}`, { path, contentType: 'image/png' });
}

/** A DensityData from what measureRows found, with the rows that skip this viewport kept as such. */
export function densityData(
  rows: readonly DensityRow[],
  measured: readonly { row: DensityRow; got: Sizes; want: Sizes; count: number }[],
  viewport: ViewportName,
): DensityData {
  return {
    kind: 'density',
    rows: rows.map((row) => {
      const base = { name: row.name, selector: row.selector, pseudo: row.pseudo };
      if (row.at && !row.at.includes(viewport)) {
        return { ...base, skipped: true as const, count: 0, want: {}, got: [] };
      }
      const mine = measured.filter((m) => m.row === row);
      const got: { values: Sizes; n: number }[] = [];
      for (const { got: values } of mine) {
        const same = got.find((g) => JSON.stringify(g.values) === JSON.stringify(values));
        if (same) same.n += 1;
        else got.push({ values, n: 1 });
      }
      return { ...base, count: mine[0]?.count ?? 0, want: mine[0]?.want ?? {}, got };
    }),
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

/**
 * Where each density row's elements sit on a screenshot of root, or of the viewport when root is
 * null. Read at the moment of the screenshot, so the boxes and the picture agree.
 */
export async function rowBoxes(
  page: Page,
  root: Locator | null,
  rows: readonly DensityRow[],
  viewport: ViewportName,
): Promise<RowBoxes[]> {
  const live = rows.flatMap((row, i) => (!row.at || row.at.includes(viewport) ? [{ i, row }] : []));
  const boxes = await (root ?? page.locator(':root')).evaluate(
    (el, { selectors, viewport }) => {
      const origin = viewport ? { left: 0, top: 0 } : el.getBoundingClientRect();
      return selectors.map((s) =>
        [...document.querySelectorAll(s)].map((m) => {
          const r = m.getBoundingClientRect();
          return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
        }),
      );
    },
    { selectors: live.map(({ row }) => row.selector), viewport: root === null },
  );
  return live.map(({ i }, n) => ({
    row: i,
    boxes: (boxes[n] ?? []).map((b) => ({
      x: round(b.x),
      y: round(b.y),
      w: round(b.w),
      h: round(b.h),
    })),
  }));
}
