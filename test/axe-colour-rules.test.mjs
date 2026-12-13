import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { COLOUR_RULES } from '../gates/axe-scan.ts';

const axe = createRequire(createRequire(import.meta.url).resolve('@axe-core/playwright'))(
  'axe-core',
);
const audit = axe._audit;

// The rules each check belongs to, from the audit axe builds from its own rule files.
const rulesOfCheck = {};
for (const rule of audit.rules) {
  for (const kind of ['all', 'any', 'none']) {
    for (const check of rule[kind] ?? []) {
      const id = check.id ?? check;
      (rulesOfCheck[id] ??= []).push(rule.id);
    }
  }
}

test('the colour rules are the rules axe tags as colour', () => {
  const tagged = axe
    .getRules()
    .filter((rule) => rule.tags.includes('cat.color'))
    .map((rule) => rule.ruleId);
  assert.deepEqual([...COLOUR_RULES].sort(), tagged.sort());
  assert.ok(COLOUR_RULES.includes('color-contrast'));
});

test('no check outside the colour rules reads a colour', () => {
  const reading = Object.entries(audit.checks)
    .filter(([, check]) => /colou?r|contrast|background|opacity/i.test(String(check.evaluate)))
    .flatMap(([id]) => rulesOfCheck[id] ?? [])
    .filter((rule) => !COLOUR_RULES.includes(rule));
  assert.deepEqual(reading, [], 'a rule reads colour but G2 axe would not run it on every pair');
});
