import { expect, test, type Page } from '@playwright/test';
import { guestChecks } from '../checks.ts';
import { guestUrl } from '../env.ts';
import { GUEST, GUEST_ORDERS, GUEST_PROPS, HOST_ONLY, HOST_PROBES } from '../guest.ts';
import { openFixture } from '../pages.ts';
import { checked } from '../record.ts';

async function openGuest(page: Page, mode: string, name: string) {
  await page.goto(guestUrl(mode, name), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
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

for (const order of GUEST_ORDERS) {
  test(`G8 guest: ${order}`, async ({ page }, info) => {
    const checks = guestChecks(order);
    for (const [i, { component, selector }] of GUEST.entries()) {
      await checked(info, checks[i]!, async (tag) => {
        await openFixture(page, component, 'default', 'light');
        const want = await computed(page, selector, GUEST_PROPS);
        expect(want.length, `${tag}: ${selector} matches nothing`).toBeGreaterThan(0);
        await openGuest(page, order, component);
        expect.soft(await computed(page, selector, GUEST_PROPS), tag).toEqual(want);
      });
    }
    const named = (component: string) => checks.find((c) => c.component === component)!;
    await checked(info, named('host'), async (tag) => {
      const name = GUEST[0]!.component;
      await openGuest(page, HOST_ONLY, name);
      const want = await Promise.all(HOST_PROBES.map((s) => computed(page, s, HOST_PROPS)));
      await openGuest(page, order, name);
      const got = await Promise.all(HOST_PROBES.map((s) => computed(page, s, HOST_PROPS)));
      expect.soft(got, tag).toEqual(want);
    });
    await checked(info, named('layers'), async (tag) => {
      await openGuest(page, order, GUEST[0]!.component);
      expect.soft(await outsideOsLayer(page), tag).toEqual([]);
    });
  });
}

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
