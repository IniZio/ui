import { chromium, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { COLOUR_RULES, scan, scopeOf } from './axe-scan.ts';
import { DESKTOP, MATRIX, ORIGIN, ROOT, type ThemePair } from './env.ts';
import { openOverlay } from './overlay.ts';
import { fixtureRoot, openFixture, openStory } from './pages.ts';
import { forceStates } from './pseudo.ts';
import { discover, gated, type Gated } from './registry.ts';
import { resolve } from 'node:path';

/**
 * Shows that only the rules axe tags as colour rules give a different result on different themes
 * and schemes. It runs every rule on every pair of the desktop viewport, for the components named,
 * in the story and the fixture, and lists the rules whose outcome differs between pairs. Exits 1
 * when a rule outside COLOUR_RULES is on that list: the split in checks.ts would then lose it.
 *   node gates/axe-pairs.ts Button Input Dialog
 */

type Outcome = Record<string, string>;

/** Every rule's outcome on every element, as one string per rule. */
async function outcomeOn(page: Page, scope: ReturnType<typeof scopeOf>): Promise<Outcome> {
  const results = await scan(page, scope, 'all');
  const out: Outcome = {};
  const add = (bucket: string, list: typeof results.passes) => {
    for (const rule of list) {
      const targets = rule.nodes.map((n) => n.target.join(' ')).sort();
      out[rule.id] = `${out[rule.id] ?? ''}${bucket}:${targets.join(',')};`;
    }
  };
  add('pass', results.passes);
  add('violation', results.violations);
  add('incomplete', results.incomplete);
  add('inapplicable', results.inapplicable);
  return out;
}

const differing = (outcomes: { at: ThemePair; outcome: Outcome }[]): string[] => {
  const [first, ...rest] = outcomes;
  if (!first) return [];
  const rules = new Set(Object.keys(first.outcome));
  for (const { outcome } of rest) for (const rule of Object.keys(outcome)) rules.add(rule);
  return [...rules].filter((rule) => rest.some((o) => o.outcome[rule] !== first.outcome[rule]));
};

async function waitForServer() {
  for (let tries = 0; tries < 60; tries += 1) {
    try {
      if ((await fetch(`${ORIGIN}/index.json`)).ok) return;
    } catch {
      /* the server is not up yet */
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`no server at ${ORIGIN}. Run make storybook-build first.`);
}

const names = process.argv.slice(2);
if (names.length === 0) {
  console.error('usage: node gates/axe-pairs.ts Component [Component...]');
  process.exit(2);
}
const all = gated(await discover());
const chosen: Gated[] = names.map((name) => {
  const found = all.find((c) => c.name === name);
  if (!found) throw new Error(`no gated component named ${name}`);
  return found;
});

const server = spawn(process.execPath, [resolve(ROOT, 'gates/server.ts')], {
  env: { ...process.env, GATES_OWNER_PID: String(process.pid) },
  stdio: 'ignore',
});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let outsideColour = 0;
try {
  await waitForServer();
  const context = await browser.newContext({
    baseURL: ORIGIN,
    viewport: { width: DESKTOP.width, height: DESKTOP.height },
    reducedMotion: 'reduce',
  });
  console.log(`colour rules: ${COLOUR_RULES.join(', ')}`);
  for (const c of chosen) {
    const open = c.gates.open;
    const states = c.gates.states ?? [];
    const story = await context.newPage();
    const fixture = c.kind === 'dual' ? await context.newPage() : null;
    const seen: Record<'react' | 'html', { at: ThemePair; outcome: Outcome }[]> = {
      react: [],
      html: [],
    };
    for (const at of MATRIX) {
      await openStory(story, c.storyId, at.theme, at.scheme);
      if (open) await openOverlay(story, open);
      seen.react.push({
        at,
        outcome: await outcomeOn(story, scopeOf('react', open !== undefined)),
      });
      if (!fixture) continue;
      await openFixture(fixture, c.name, at.theme, at.scheme);
      if (open && states.length > 0) {
        await forceStates(context, fixture, states);
        await openOverlay(fixture, open);
      } else {
        if (open) await openOverlay(fixture, open);
        if (states.length > 0) await forceStates(context, fixture, states);
      }
      await fixtureRoot(fixture).waitFor();
      seen.html.push({
        at,
        outcome: await outcomeOn(fixture, scopeOf('html', open !== undefined)),
      });
    }
    for (const rendering of ['react', 'html'] as const) {
      const outcomes = seen[rendering];
      if (outcomes.length === 0) continue;
      const rules = differing(outcomes);
      const other = rules.filter((rule) => !COLOUR_RULES.includes(rule));
      outsideColour += other.length;
      const ruleCount = Object.keys(outcomes[0]?.outcome ?? {}).length;
      console.log(
        `${c.name} ${rendering}: ${ruleCount} rules on ${outcomes.length} pairs; differ between pairs: ${rules.join(', ') || 'none'}${other.length > 0 ? `; NOT COLOUR RULES: ${other.join(', ')}` : ''}`,
      );
    }
    await story.close();
    await fixture?.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log(
  outsideColour === 0
    ? 'no rule outside the colour rules differs between pairs'
    : `${outsideColour} rule results outside the colour rules differ between pairs`,
);
process.exit(outsideColour === 0 ? 0 : 1);
