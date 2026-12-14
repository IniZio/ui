import { expect, test } from '@playwright/test';
import type { AlignRow } from '../align.ts';
import { measureAlign } from '../align-check.ts';

// The alignment gate measures what it claims: each check passes a shape drawn in line and fails the
// same shape moved by 1px, so a green G10 means the offsets are within the tolerance.

const glyph = (style = '') =>
  `<svg class="os-icon" style="display:block;width:14px;height:14px;${style}"></svg>`;

const CASES: { row: AlignRow; aligned: string; moved: string }[] = [
  {
    row: { name: 'centred', check: 'centred', control: '.os-x' },
    aligned: `<button class="os-x" style="display:grid;place-items:center;width:28px;height:28px;padding:0;border:0">${glyph()}</button>`,
    moved: `<button class="os-x" style="display:grid;place-items:center;width:28px;height:28px;padding:0 0 0 2px;border:0">${glyph()}</button>`,
  },
  {
    row: {
      name: 'hairline',
      check: 'centred',
      control: '.os-x',
      glyph: '.os-line',
      hairlines: true,
    },
    aligned: `<div class="os-x" style="position:relative;width:9px;height:40px"><i class="os-line" style="position:absolute;left:4px;top:8px;width:1px;height:24px"></i></div>`,
    moved: `<div class="os-x" style="position:relative;width:9px;height:40px"><i class="os-line" style="position:absolute;left:6px;top:8px;width:1px;height:24px"></i></div>`,
  },
  {
    row: { name: 'on-text', check: 'on-text', row: '.os-x', mark: 'svg', label: 'span' },
    aligned: `<div class="os-x" style="display:flex;align-items:center;gap:8px;font:13px/20px sans-serif">${glyph()}<span>Label</span></div>`,
    moved: `<div class="os-x" style="display:flex;align-items:center;gap:8px;font:13px/20px sans-serif">${glyph('margin-top:2px')}<span>Label</span></div>`,
  },
  {
    row: { name: 'bar', check: 'bar', bar: '.os-x' },
    aligned: `<div class="os-x" style="display:flex;align-items:center;gap:8px"><b style="display:block;width:20px;height:20px"></b><b style="display:block;width:20px;height:28px"></b></div>`,
    moved: `<div class="os-x" style="display:flex;align-items:center;gap:6px"><b style="display:block;width:20px;height:20px"></b><b style="display:block;width:20px;height:28px"></b></div>`,
  },
  {
    row: { name: 'column', check: 'column', table: '.os-x', head: 'th', body: 'td' },
    aligned: `<table class="os-x" style="border-collapse:collapse"><thead><tr><th style="text-align:left;padding:4px">Run</th></tr></thead><tbody><tr><td style="padding:4px">#1491</td></tr></tbody></table>`,
    moved: `<table class="os-x" style="border-collapse:collapse"><thead><tr><th style="text-align:left;padding:4px">Run</th></tr></thead><tbody><tr><td style="padding:4px 4px 4px 6px">#1491</td></tr></tbody></table>`,
  },
];

test('G10 align self-test: a hairline is skipped unless the row opts in', async ({ page }) => {
  const [, hairline] = CASES;
  if (!hairline || hairline.row.check !== 'centred') throw new Error('the hairline case moved');
  await page.setContent(hairline.aligned);
  const plain: AlignRow = { ...hairline.row, hairlines: undefined };
  const { found } = await measureAlign(page, [plain], 'desktop');
  expect(found.map((m) => m.label)).toEqual(['hairline: content']);
});

for (const { row, aligned, moved } of CASES) {
  test(`G10 align self-test: ${row.name} passes in line and fails out of line`, async ({
    page,
  }, info) => {
    await page.setContent(aligned);
    expect((await measureAlign(page, [row], 'desktop')).found).toEqual([]);
    await page.setContent(moved);
    const { found } = await measureAlign(page, [row], 'desktop');
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
    info.annotations.push({ type: 'found', description: JSON.stringify(found) });
  });
}
