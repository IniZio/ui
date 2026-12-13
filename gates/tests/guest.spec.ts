import { expect, test, type Page } from '@playwright/test';
import { guestChecks, type CheckAt } from '../checks.ts';
import { guestUrl } from '../env.ts';
import {
  FOCUSABLE_PROBES,
  GUEST_ORDERS,
  GUEST_PROPS,
  HOST_CONTENT,
  HOST_ONLY,
  HOST_PROBES,
  SLOT_CONTEXT,
  SLOT_PROPS,
  type GuestOrder,
} from '../guest.ts';
import { openOverlay } from '../overlay.ts';
import { openFixture, settle } from '../pages.ts';
import { checked, type Note } from '../record.ts';
import type { ComponentGates } from '../density.ts';
import { discover, duals, type Dual } from '../registry.ts';

const all = await discover();

async function openGuest(page: Page, mode: string, name: string) {
  await page.goto(guestUrl(mode, name), { waitUntil: 'load' });
  await settle(page);
}

const computed = (page: Page, selector: string, props: readonly string[]) =>
  page.locator(selector).evaluateAll(
    (els, names) =>
      els.map((el) => {
        const style = getComputedStyle(el);
        return Object.fromEntries(names.map((n) => [n, style.getPropertyValue(n)]));
      }),
    props,
  );

const HOST_PROPS = [
  ...GUEST_PROPS.filter((p) => p !== 'height'),
  'padding-top',
  'letter-spacing',
  'margin-top',
];

type Measured = { at: string; values: Record<string, string> };

/**
 * Every package-owned element of the page in document order, with its computed values. An element
 * is the package's when it carries an os- class, or when its nearest os- ancestor reaches it without
 * passing a slot. Height is left out where host content sits inside, since that content sets it.
 * Margins are read before layout, so an auto margin reads auto at any page width. Box-sizing
 * changes nothing without padding or border, so there it reads as such. A colour equal
 * to the element's own colour reads currentcolor, so only colour itself reports a colour change.
 */
const owned = (page: Page, gates: ComponentGates, props: readonly string[]) =>
  page.evaluate(
    ({ slots, exceptions, props }) => {
      const OWN = "[class^='os-'], [class*=' os-']";
      const isOwned = (el: Element) => {
        if (el.matches(OWN)) return true;
        for (let up = el.parentElement; up; up = up.parentElement) {
          if (slots.some((s) => up.matches(s))) return false;
          if (up.matches(OWN)) return true;
        }
        return false;
      };
      const label = (el: Element, i: number) => {
        const own = [...el.classList].find((c) => c.startsWith('os-'));
        return `#${i} ${el.tagName.toLowerCase()}${own ? '.' + own : ''}`;
      };
      const BOX = ['padding', 'border'].flatMap((p) =>
        ['top', 'right', 'bottom', 'left'].map((s) =>
          p === 'border' ? `${p}-${s}-width` : `${p}-${s}`,
        ),
      );
      const read = (el: Element, name: string) => {
        if (name.startsWith('margin-')) return el.computedStyleMap().get(name)?.toString() ?? '';
        const style = getComputedStyle(el);
        const boxless = BOX.every((n) => style.getPropertyValue(n) === '0px');
        if (name === 'box-sizing' && boxless) return 'no padding or border';
        const value = style.getPropertyValue(name);
        return name !== 'color' && name.endsWith('color') && value === style.color
          ? 'currentcolor'
          : value;
      };
      const skipped = (el: Element, name: string) =>
        (name === 'height' && [...el.querySelectorAll('*')].some((x) => !isOwned(x))) ||
        exceptions.some((e) => e.props.includes(name) && el.matches(e.selector));
      const measured: { at: string; values: Record<string, string> }[] = [];
      for (const el of document.body.querySelectorAll('*')) {
        if (!isOwned(el)) continue;
        measured.push({
          at: label(el, measured.length),
          values: Object.fromEntries(
            props.flatMap((name) => (skipped(el, name) ? [] : [[name, read(el, name)]])),
          ),
        });
      }
      return measured;
    },
    { slots: gates.slots ?? [], exceptions: gates.guestExceptions ?? [], props },
  );

function differences(want: Measured[], got: Measured[]): string[] {
  if (want.length !== got.length) {
    return [`fixture has ${want.length} package elements, guest page has ${got.length}`];
  }
  return want.flatMap((w, i) =>
    Object.entries(w.values).flatMap(([prop, value]) => {
      const other = got[i]!.values[prop];
      return other === value ? [] : [`${w.at} ${prop}: fixture ${value}, guest ${other}`];
    }),
  );
}

type Probed = Record<string, Record<string, string>>;

/**
 * The host content directly inside root: each probe's slot properties, and for a focusable probe
 * the same properties again while it has keyboard focus.
 */
const probe = (page: Page, root: string) =>
  page.evaluate(
    ({ root, props, focusable }) => {
      const read = (el: HTMLElement) => {
        const s = getComputedStyle(el);
        return Object.fromEntries(props.map((n) => [n, s.getPropertyValue(n)]));
      };
      const host = document.querySelector(root)!;
      const out: Record<string, Record<string, string>> = {};
      for (const el of host.querySelectorAll<HTMLElement>(
        ':scope > [data-host-probe], :scope > [data-host-probe] > [data-host-probe]',
      )) {
        const name = el.dataset.hostProbe!;
        out[name] = read(el);
        if (focusable.includes(name)) {
          el.focus();
          out[`${name}:focus`] = {
            ...read(el),
            'focus-visible': String(el.matches(':focus-visible')),
          };
          el.blur();
        }
      }
      return out;
    },
    { root, props: SLOT_PROPS, focusable: FOCUSABLE_PROBES as readonly string[] },
  );

function probeDifferences(where: string, want: Probed, got: Probed): string[] {
  const names = Object.keys(want);
  if (names.length === 0) return [`${where}: no host content found`];
  return names.flatMap((name) =>
    Object.entries(want[name]!).flatMap(([prop, value]) => {
      const other = got[name]?.[prop];
      return other === value ? [] : [`${where} ${name} ${prop}: slot ${other}, outside ${value}`];
    }),
  );
}

/**
 * Places the host content as the last children of the first element the slot selector finds, and
 * returns what that slot hands down: its inherited values, and its display, which decides whether
 * a child is blockified. Null when the fixture has no such element.
 */
const fillSlot = (page: Page, slot: string, marker: string) =>
  page.evaluate(
    ({ slot, marker, html, passed }) => {
      const el = document.querySelector(slot);
      if (!el) return null;
      el.setAttribute('data-host-slot', marker);
      el.insertAdjacentHTML('beforeend', html);
      const style = getComputedStyle(el);
      return Object.fromEntries(passed.map((n) => [n, style.getPropertyValue(n)]));
    },
    { slot, marker, html: HOST_CONTENT, passed: SLOT_CONTEXT },
  );

/** The same host content in a plain host element outside any package element, in the slot's context. */
const fillTwin = (page: Page, context: Record<string, string>, marker: string) =>
  page.evaluate(
    ({ context, marker, html }) => {
      const twin = document.createElement('div');
      twin.setAttribute('data-host-twin', marker);
      for (const [name, value] of Object.entries(context)) twin.style.setProperty(name, value);
      twin.insertAdjacentHTML('beforeend', html);
      document.body.append(twin);
    },
    { context, marker, html: HOST_CONTENT },
  );

/** The slots are measured first, since an open modal makes everything outside it inert. */
async function slotCheck(page: Page, c: Dual, order: GuestOrder, tag: string, note: Note) {
  await openGuest(page, order, c.name);
  if (c.gates.open) await openOverlay(page, c.gates.open);
  await page.keyboard.press('Shift');
  const problems: string[] = [];
  const filled: { slot: string; context: Record<string, string>; got: Probed }[] = [];
  for (const [i, slot] of (c.gates.slots ?? []).entries()) {
    const context = await fillSlot(page, slot, String(i));
    if (context === null) problems.push(`${slot}: no element in the fixture`);
    else filled.push({ slot, context, got: await probe(page, `[data-host-slot="${i}"]`) });
  }
  if (c.gates.open) {
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector(':modal, :popover-open'));
  }
  await page.keyboard.press('Shift');
  for (const [i, { slot, context, got }] of filled.entries()) {
    await fillTwin(page, context, String(i));
    problems.push(...probeDifferences(slot, await probe(page, `[data-host-twin="${i}"]`), got));
  }
  await note.data({
    kind: 'guest',
    what: 'slots',
    compared: filled.length,
    props: SLOT_PROPS.length,
    slots: (c.gates.slots ?? []).map((slot) => ({
      slot,
      found: filled.some((f) => f.slot === slot),
    })),
  });
  expect.soft(problems, tag).toEqual([]);
}

function named(checks: CheckAt[], component: string, rendering: string) {
  return checks.find((c) => c.component === component && c.rendering === rendering)!;
}

// One test per component walks both load orders, so the fixture is measured once.
for (const c of duals(all)) {
  test(`G8 guest: ${c.name}`, async ({ page }, info) => {
    const slots = c.gates.slots ?? [];
    let want: Measured[] | undefined;
    for (const order of GUEST_ORDERS) {
      const checks = guestChecks(order, all);
      await checked(info, named(checks, c.name, `guest ${order}`), async (tag, note) => {
        if (!want) {
          await openFixture(page, c.name, 'default', 'light');
          want = await owned(page, c.gates, GUEST_PROPS);
        }
        await note.data({
          kind: 'guest',
          what: 'elements',
          compared: want.length,
          props: GUEST_PROPS.length,
          exceptions: [...(c.gates.guestExceptions ?? [])],
        });
        expect(want.length, `${tag}: no package element`).toBeGreaterThan(0);
        await openGuest(page, order, c.name);
        expect.soft(differences(want, await owned(page, c.gates, GUEST_PROPS)), tag).toEqual([]);
      });
      if (slots.length > 0) {
        await checked(info, named(checks, c.name, `guest slot ${order}`), (tag, note) =>
          slotCheck(page, c, order, tag, note),
        );
      }
    }
  });
}

test('G8 guest: host and layers', async ({ page }, info) => {
  const name = duals(all)[0]!.name;
  let want: Awaited<ReturnType<typeof computed>>[] | undefined;
  for (const order of GUEST_ORDERS) {
    const checks = guestChecks(order, all);
    await checked(info, named(checks, 'host', `guest ${order}`), async (tag, note) => {
      if (!want) {
        await openGuest(page, HOST_ONLY, name);
        want = await Promise.all(HOST_PROBES.map((s) => computed(page, s, HOST_PROPS)));
      }
      await openGuest(page, order, name);
      const got = await Promise.all(HOST_PROBES.map((s) => computed(page, s, HOST_PROPS)));
      await note.data({
        kind: 'guest',
        what: 'host',
        compared: HOST_PROBES.length,
        props: HOST_PROPS.length,
      });
      expect.soft(got, tag).toEqual(want);
    });
    await checked(info, named(checks, 'layers', `guest ${order}`), async (tag, note) => {
      await openGuest(page, order, name);
      const stray = await outsideOsLayer(page);
      await note.data({
        kind: 'guest',
        what: 'layers',
        compared: 1,
        props: 0,
        stray: stray.length,
      });
      expect.soft(stray, tag).toEqual([]);
    });
  }
});

/** Style rules in os.css that sit outside the os layer, so a product cannot order them by one name. */
const outsideOsLayer = (page: Page) =>
  page.evaluate(() => {
    const sheet = [...document.styleSheets].find((s) => s.href?.endsWith('/dist/os.css'));
    if (!sheet) return ['os.css is not loaded'];
    const stray: string[] = [];
    const walk = (rules: CSSRuleList, layer: string) => {
      for (const rule of rules) {
        if (rule instanceof CSSKeyframesRule || rule instanceof CSSLayerStatementRule) continue;
        const inner =
          rule instanceof CSSLayerBlockRule ? [layer, rule.name].filter(Boolean).join('.') : layer;
        if (rule instanceof CSSStyleRule && !/^os(\.|$)/.test(layer)) stray.push(rule.selectorText);
        if ('cssRules' in rule) walk(rule.cssRules as CSSRuleList, inner);
      }
    };
    walk(sheet.cssRules, '');
    return stray;
  });
