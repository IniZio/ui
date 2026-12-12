import type { Locator, Page } from '@playwright/test';
import type { HitAreaException } from './density.ts';
import type { Box, HitTarget } from './gate-data.ts';
import type { Mismatch } from './record.ts';

/** WCAG 2.5.5 and the platform guides: a finger needs 44 by 44 CSS px. */
export const MIN_HIT = 44;

/** Everything a finger can activate. */
const TARGETS = [
  'a[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
  ...[
    'button',
    'link',
    'checkbox',
    'radio',
    'switch',
    'tab',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'option',
    'combobox',
    'slider',
  ].map((role) => `[role="${role}"]`),
].join(', ');

/**
 * Elements that are not targets at rest: disabled, hidden from the user, or in a cell that forces
 * the press, whose scale is a moment of a tap and not the size a finger aims at.
 */
const NOT_A_TARGET = [
  ':disabled',
  '[aria-disabled="true"]',
  '[aria-hidden="true"] *',
  '[aria-hidden="true"]',
  '[inert] *',
  '[data-state="pressed"] *',
  '[data-state="pressed"]',
].join(', ');

/** What a scan of one root found: the targets under 44 by 44, and every target it looked at. */
export type Scan = { found: Mismatch[]; targets: HitTarget[] };

/**
 * Every target inside root whose hit area is under 44 by 44. The page answers where a tap lands:
 * from the target's centre it probes outwards along both axes, one pixel at a time, and counts the
 * points that land on the target, its descendants, a pseudo-element of either, or its label. A
 * point off the screen counts, since the screen edge does not shrink a target.
 */
export async function smallTargets(
  root: Locator,
  exceptions: readonly HitAreaException[],
  origin: string | null,
): Promise<Scan> {
  const raw = await root.evaluate(
    (top, { targets, skip, except, min, home }) => {
      const LIMIT = 30;
      const found: { label: string; got: unknown; want: unknown }[] = [];
      const seen: RawTarget[] = [];
      const all = [top, ...top.querySelectorAll('*')].filter(
        (el) =>
          el.matches(targets) &&
          !el.matches(skip) &&
          el.checkVisibility({ visibilityProperty: true }),
      );
      const exempt = (el: Element) => except.some((s) => el.matches(s));
      const describe = (el: Element) => {
        const own = [...el.classList].find((c) => c.startsWith('os-'));
        const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 24);
        const r = el.getBoundingClientRect();
        const at = document.querySelector(home)?.getBoundingClientRect();
        return {
          label: `${el.tagName.toLowerCase()}${own ? '.' + own : ''} "${name}" hit area`,
          box: { x: r.left, y: r.top, w: r.width, h: r.height },
          home: { x: at?.left ?? 0, y: at?.top ?? 0 },
        };
      };
      for (const el of all.filter(exempt))
        seen.push({ ...describe(el), hit: null, small: false, exempt: true });
      for (const el of all.filter((e) => !exempt(e))) {
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const { label, box, home: at } = describe(el);
        const cx = box.x + box.w / 2;
        const cy = box.y + box.h / 2;
        const labels = el instanceof HTMLInputElement ? [...(el.labels ?? [])] : [];
        const lands = (x: number, y: number) => {
          if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return true;
          const hit = document.elementFromPoint(x, y);
          return !!hit && (el.contains(hit) || labels.some((l) => l.contains(hit)));
        };
        const reach = (dx: number, dy: number) => {
          let n = 0;
          while (n < LIMIT && lands(cx + dx * (n + 0.5), cy + dy * (n + 0.5))) n += 1;
          return n;
        };
        const width = reach(-1, 0) + reach(1, 0);
        const height = reach(0, -1) + reach(0, 1);
        const small = width < min || height < min;
        seen.push({ label, box, home: at, hit: { width, height }, small });
        if (!small) continue;
        found.push({
          label,
          got: { width, height },
          want: { width: `>= ${min}`, height: `>= ${min}` },
        });
      }
      return { found, targets: seen };
    },
    {
      targets: TARGETS,
      skip: NOT_A_TARGET,
      except: exceptions.map((e) => e.selector),
      min: MIN_HIT,
      home: origin ?? ':root',
    },
  );
  return { found: raw.found, targets: raw.targets.map((t) => placed(t, origin !== null)) };
}

/** What the page reports for a target: its box and its origin in the viewport. */
type RawTarget = Omit<HitTarget, 'box' | 'space'> & {
  box: Box;
  home: { x: number; y: number };
};

/** The target with its box from the top left of the root, or of the viewport for an overlay. */
function placed({ home, box, ...rest }: RawTarget, inRoot: boolean): HitTarget {
  return inRoot
    ? { ...rest, space: 'root', box: { ...box, x: box.x - home.x, y: box.y - home.y } }
    : { ...rest, space: 'viewport', box };
}

/** Where each rendering puts the component: Storybook's root, or the fixture's body. */
export const pageRoot = (page: Page, rendering: 'react' | 'html') =>
  page.locator(rendering === 'react' ? '#storybook-root' : 'body');
