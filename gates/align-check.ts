import type { Page } from '@playwright/test';
import { ALIGN_TOLERANCE, GAP_STEP, GLYPH, scopeOf, type AlignRow } from './align.ts';
import type { ViewportName } from './env.ts';
import type { AlignData } from './gate-data.ts';
import type { Mismatch } from './record.ts';

/** A row whose selector matches nothing fails after this, so the pairs after it still run. */
const MISSING_ROW_MS = 5_000;

/** One measured offset the row allows at most ALIGN_TOLERANCE of, or a shape the row did not find. */
type Offset = { element: number; what: string; px?: number; problem?: string };

type Measured = { count: number; offsets: Offset[] };

/**
 * Measures every row in the page. Runs inside the browser, so it holds everything it needs.
 * Elements with no box, a box of 1px or less (visually hidden text) or a hidden visibility do not count,
 * except for a row with `hairlines`, which counts a box that is 1px or less on one side only.
 */
function measureInPage({
  rows,
  glyph,
  step,
}: {
  rows: readonly AlignRow[];
  glyph: string;
  step: number;
}): Measured[] {
  type Rect = { left: number; right: number; top: number; bottom: number };
  const shown = (el: Element, hairlines = false) => {
    const r = el.getBoundingClientRect();
    const sized = hairlines
      ? r.width > 0 && r.height > 0 && (r.width > 1 || r.height > 1)
      : r.width > 1 && r.height > 1;
    return sized && getComputedStyle(el).visibility !== 'hidden';
  };
  const all = (root: ParentNode, selector: string, hairlines = false) =>
    [...root.querySelectorAll(selector)].filter((el) => shown(el, hairlines));
  const cx = (r: Rect) => (r.left + r.right) / 2;
  const cy = (r: Rect) => (r.top + r.bottom) / 2;
  const round = (n: number) => Math.round(n * 100) / 100;

  /** The text nodes under el that draw something, in document order. */
  const texts = (el: Element) => {
    const found: Text[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n as Text;
      if (!t.data.trim() || !t.parentElement || !shown(t.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(t);
      const r = range.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) found.push(t);
    }
    return found;
  };
  const rangeRects = (t: Text) => {
    const range = document.createRange();
    range.selectNodeContents(t);
    return [...range.getClientRects()].filter((r) => r.width > 0);
  };

  /** The first line box of the label: the first fragment of its first drawn text outside the mark. */
  const firstLine = (label: Element, mark: Element): Rect | null => {
    const t = texts(label).find((n) => !mark.contains(n));
    return t ? (rangeRects(t)[0] ?? null) : null;
  };

  /** An element that paints its own box, such as a tag or a badge: its edge is what the eye lines up. */
  const paintsBox = (el: Element) => {
    const s = getComputedStyle(el);
    const fill = s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent';
    return fill || s.boxShadow !== 'none' || Number.parseFloat(s.borderLeftWidth) > 0;
  };

  /** What a cell draws, as one box: the boxes its elements paint, and the text and leaves outside them. */
  const contentBox = (cell: Element, content?: string): Rect | null => {
    if (content) {
      const hit = all(cell, content)[0];
      return hit ? hit.getBoundingClientRect() : null;
    }
    const boxes = all(cell, '*').filter(paintsBox);
    const outside = (n: Node) => !boxes.some((b) => b.contains(n));
    const rects: Rect[] = [
      ...boxes
        .filter((b) => !boxes.some((o) => o !== b && o.contains(b)))
        .map((b) => b.getBoundingClientRect()),
      ...texts(cell).filter(outside).flatMap(rangeRects),
      ...all(cell, '*')
        .filter((el) => el.children.length === 0 && !texts(el).length && outside(el))
        .map((el) => el.getBoundingClientRect()),
    ];
    if (rects.length === 0) return null;
    return {
      left: Math.min(...rects.map((r) => r.left)),
      right: Math.max(...rects.map((r) => r.right)),
      top: Math.min(...rects.map((r) => r.top)),
      bottom: Math.max(...rects.map((r) => r.bottom)),
    };
  };

  const indexOf = (cell: Element) =>
    cell instanceof HTMLTableCellElement
      ? cell.cellIndex
      : [...(cell.parentElement?.children ?? [])].indexOf(cell);

  const centred = (row: Extract<AlignRow, { check: 'centred' }>): Measured => {
    const controls = all(document, row.control, row.hairlines);
    const offsets = controls.flatMap((control, element): Offset[] => {
      const glyphs = all(control, row.glyph ?? glyph, row.hairlines);
      const words = texts(control)
        .filter((t) => !glyphs.some((g) => g.contains(t)))
        .map((t) => t.data.trim());
      if (glyphs.length !== 1 || words.length > 0) {
        return [
          {
            element,
            what: 'content',
            problem: `${glyphs.length} glyphs${words.length ? `, text "${words.join(' ')}"` : ''}`,
          },
        ];
      }
      const [only] = glyphs;
      if (!only) return [];
      const box = control.getBoundingClientRect();
      const g = only.getBoundingClientRect();
      const dy: Offset = { element, what: 'dy', px: round(cy(g) - cy(box)) };
      return row.axis === 'y' ? [dy] : [{ element, what: 'dx', px: round(cx(g) - cx(box)) }, dy];
    });
    return { count: controls.length, offsets };
  };

  const onText = (row: Extract<AlignRow, { check: 'on-text' }>): Measured => {
    const found = all(document, row.row);
    const offsets = found.flatMap((el, element): Offset[] => {
      const mark = all(el, row.mark)[0];
      const label = row.label === undefined ? el : all(el, row.label)[0];
      const line = label && mark ? firstLine(label, mark) : null;
      if (!mark || !line) {
        return [{ element, what: 'shape', problem: !mark ? 'no mark' : 'no label text' }];
      }
      return [{ element, what: 'dy', px: round(cy(mark.getBoundingClientRect()) - cy(line)) }];
    });
    return { count: found.length, offsets };
  };

  const bar = (row: Extract<AlignRow, { check: 'bar' }>): Measured => {
    const bars = all(document, row.bar);
    const offsets = bars.flatMap((el, element): Offset[] => {
      const items = all(el, row.items ?? ':scope > *')
        .filter((item) => !['absolute', 'fixed'].includes(getComputedStyle(item).position))
        .map((item) => item.getBoundingClientRect())
        .sort((a, b) => a.top - b.top);
      const lines: DOMRect[][] = [];
      for (const r of items) {
        const line = lines.find((l) => l.some((o) => r.top < o.bottom && r.bottom > o.top));
        if (line) line.push(r);
        else lines.push([r]);
      }
      return lines.flatMap((line, n) => {
        const [first, ...rest] = [...line].sort((a, b) => a.left - b.left);
        if (!first) return [];
        const out: Offset[] = rest.map((r, i) => ({
          element,
          what: `line ${n + 1} item ${i + 2} dy`,
          px: round(cy(r) - cy(first)),
        }));
        if (row.freeGaps === undefined) {
          let prev = first;
          for (const [i, r] of rest.entries()) {
            const gap = r.left - prev.right;
            prev = r;
            const rest = ((gap % step) + step) % step;
            out.push({
              element,
              what: `line ${n + 1} gap ${i + 1} (${round(gap)}px) off the ${step}px scale by`,
              px: round(Math.min(rest, step - rest)),
            });
          }
        }
        return out;
      });
    });
    return { count: bars.length, offsets };
  };

  const column = (row: Extract<AlignRow, { check: 'column' }>): Measured => {
    const tables = all(document, row.table);
    const offsets = tables.flatMap((table, element): Offset[] => {
      const heads = new Map<number, Element>();
      for (const h of all(table, row.head)) if (!heads.has(indexOf(h))) heads.set(indexOf(h), h);
      return all(table, row.body).flatMap((cell): Offset[] => {
        const col = indexOf(cell);
        const head = heads.get(col);
        const body = contentBox(cell, row.content);
        if (!head || !body) return [];
        const top = contentBox(head, row.content);
        if (!top) return [];
        const s = getComputedStyle(cell);
        const end =
          ['right', 'end'].includes(s.textAlign) || ['flex-end', 'end'].includes(s.justifyContent);
        const mid = s.textAlign === 'center' || s.justifyContent === 'center';
        const edge = end ? 'end' : mid ? 'centre' : 'start';
        const px = end ? body.right - top.right : mid ? cx(body) - cx(top) : body.left - top.left;
        const r = indexOf(cell.parentElement as Element);
        return [{ element, what: `column ${col + 1} row ${r + 1} ${edge}`, px: round(px) }];
      });
    });
    return { count: tables.length, offsets };
  };

  return rows.map((row) => {
    switch (row.check) {
      case 'centred':
        return centred(row);
      case 'on-text':
        return onText(row);
      case 'bar':
        return bar(row);
      case 'column':
        return column(row);
    }
  });
}

/** What one row found wrong, and its line in the gate data. A row that measured nothing fails. */
function judge(row: AlignRow, { count, offsets }: Measured) {
  const found: Mismatch[] =
    count === 0
      ? [{ label: row.name, got: 'no visible element', want: `elements for ${scopeOf(row)}` }]
      : [];
  const bad = offsets.filter(
    (o) => o.problem !== undefined || Math.abs(o.px ?? 0) > ALIGN_TOLERANCE,
  );
  for (const o of bad) {
    const which = count > 1 ? ` (element ${o.element + 1} of ${count})` : '';
    found.push({
      label: `${row.name}${which}: ${o.what}`,
      got: o.problem ?? `${o.px}px`,
      want: o.problem === undefined ? `within ${ALIGN_TOLERANCE}px` : 'the shape the row names',
    });
  }
  const sizes = offsets.flatMap((o) => (o.px === undefined ? [] : [Math.abs(o.px)]));
  const line = {
    name: row.name,
    check: row.check,
    count,
    worst: sizes.length ? Math.max(...sizes) : null,
    failed: bad.length,
  };
  return { found, line };
}

/** Every offset beyond ALIGN_TOLERANCE in the rows that apply at this viewport, and what was measured. */
export async function measureAlign(
  page: Page,
  rows: readonly AlignRow[],
  viewport: ViewportName,
): Promise<{ found: Mismatch[]; data: AlignData }> {
  const live = rows.filter((row) => !row.at || row.at.includes(viewport));
  await Promise.all(
    live.map((row) =>
      page
        .locator(scopeOf(row))
        .first()
        .waitFor({ state: 'attached', timeout: MISSING_ROW_MS })
        .catch(() => undefined),
    ),
  );
  const measured = await page.evaluate(measureInPage, { rows: live, glyph: GLYPH, step: GAP_STEP });
  const judged = live.map((row, i) => judge(row, measured[i] ?? { count: 0, offsets: [] }));
  const skipped = rows.flatMap((row) =>
    live.includes(row)
      ? []
      : [
          {
            name: row.name,
            check: row.check,
            skipped: true as const,
            count: 0,
            worst: null,
            failed: 0,
          },
        ],
  );
  return {
    found: judged.flatMap((j) => j.found),
    data: {
      kind: 'align',
      tolerance: ALIGN_TOLERANCE,
      rows: [...judged.map((j) => j.line), ...skipped],
    },
  };
}
