import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { URL } from 'node:url';
import { keyOf } from '../gates/checks.ts';
import { buildModel, repeatedLiterals } from '../gates/map/model.ts';
import { readRun } from '../gates/map/run.ts';

const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/gate-map/${name}.json`, import.meta.url), 'utf8'));

// A desktop run of Button and Dialog, with the plan and facts of those two components.
const report = fixture('results');
const inputs = fixture('inputs');
const run = readRun('sample', report);
const model = buildModel(inputs, [run]);
const cell = (page, gate, viewport) =>
  page.cells.find((c) => c.gate === gate && c.viewport === viewport);
const page = (name) => model.components.find((c) => c.name === name);

test('a run keeps every check it recorded, with its data', () => {
  const keys = run.checks.map((c) => c.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(run.checks.every((c) => c.state === 'pass'));
  const density = run.checks.find(
    (c) => c.key === 'G6 density | Button | react | default | light | desktop',
  );
  assert.equal(density?.data?.kind, 'density');
  assert.equal(density.data.rows[0].name, 'Button md');
  assert.deepEqual(density.data.rows[0].want.height, 28);
});

test('the scope names the part of the plan a partial run covered', () => {
  assert.equal(model.scope.partial, true);
  assert.equal(model.scope.planned, inputs.plan.length);
  assert.equal(
    model.scope.ran,
    run.checks.filter((c) => inputs.plan.some((p) => keyOf(p) === c.key)).length,
  );
  assert.equal(model.scope.byViewport.tablet.ran, 0);
  assert.deepEqual(model.scope.components.ran, ['Button', 'Dialog']);
});

test('gate counts add up to the plan', () => {
  for (const g of model.gates) assert.equal(g.passed + g.failed + g.notRun, g.planned, g.id);
  assert.ok(model.gates.find((g) => g.id === 'G6').passed > 0);
});

test('a cell with no planned check says why, from the code', () => {
  const button = page('Button');
  const keyboard = cell(button, 'G7', 'desktop');
  assert.equal(keyboard.state, 'gap');
  assert.match(keyboard.note, /interactive elements/);
  assert.equal(cell(button, 'G9', 'desktop').state, 'na');
  assert.equal(cell(page('Dialog'), 'G7', 'desktop').state, 'pass');
  assert.equal(cell(page('Dialog'), 'G7', 'tablet').state, 'na');
  assert.equal(cell(page('Dialog'), 'G7', 'phone').state, 'notrun');
});

test('a density row shows expected against measured', () => {
  const row = page('Button').rows[0];
  const seen = row.seen.desktop;
  assert.equal(seen.ok, true);
  assert.equal(seen.react.count, 1);
  assert.equal(seen.react.want.height, 28);
  assert.equal(seen.react.got[0].values.height, 28);
  assert.equal(row.seen.phone, undefined);
});

test('keyboard rows keep their steps and expectations', () => {
  const dialog = page('Dialog');
  const table = dialog.keyboard.find((k) => k.rendering === 'react');
  assert.equal(table.data.rows.length, 10);
  assert.deepEqual(table.failedRows, []);
  assert.deepEqual(table.data.rows[0].expect, {
    shown: { role: 'dialog', name: 'Delete project?' },
  });
});

test('a failing check is attributed by its tag', () => {
  const broken = JSON.parse(JSON.stringify(report));
  const test0 = broken.suites[0].suites[0].specs.find((s) => s.title.startsWith('Button:'));
  const tag = 'G6 density | Button | react | default/light | desktop';
  test0.tests[0].status = 'unexpected';
  test0.tests[0].results[0].errors = [{ message: `${tag}: Button md\nExpected: 28\nReceived: 30` }];
  const failed = buildModel(inputs, [readRun('broken', broken)]);
  const button = failed.components.find((c) => c.name === 'Button');
  assert.equal(button.failures.length, 1);
  assert.equal(button.failures[0].key, 'G6 density | Button | react | default | light | desktop');
  assert.equal(cell(button, 'G6', 'desktop').state, 'fail');
  assert.equal(cell(button, 'G6', 'desktop').failed, 1);
});

test('a later run replaces an earlier one check by check', () => {
  const later = {
    ...run,
    id: 'later',
    checks: run.checks.map((c) => ({ ...c, state: 'fail', errors: ['x'] })),
  };
  const merged = buildModel(inputs, [run, later]);
  assert.ok(merged.gates.every((g) => g.passed === 0));
  assert.ok(merged.gates.find((g) => g.id === 'G6').failed > 0);
});

test('a number stated by more than two rows is listed with its rows', () => {
  const row = (name, height) => ({ name, selector: '.os-x', height });
  const components = [
    { name: 'A', rows: [row('a1', 28), row('a2', 28)] },
    { name: 'B', rows: [row('b1', 28), row('b2', 24)] },
  ];
  const repeated = repeatedLiterals(components);
  assert.equal(repeated.length, 1);
  assert.equal(repeated[0].property, 'height');
  assert.equal(repeated[0].value, 28);
  assert.equal(repeated[0].components, 2);
  assert.deepEqual(repeated[0].rows, ['A: a1', 'A: a2', 'B: b1']);
});
