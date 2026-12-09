import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Meter } from '@inizio/ui';

const html = (props) => renderToStaticMarkup(h(Meter, { label: 'Coverage', ...props }));

test('a measurement renders a native meter with the caller words as value text', () => {
  const out = html({ kind: 'measure', value: 82, valueText: '82% covered', showValue: true });
  assert.match(out, /<meter [^>]*aria-label="Coverage"/);
  assert.match(out, /aria-valuetext="82% covered"/);
  assert.match(out, /value="82"/);
  assert.match(out, /<span class="os-meter-value" aria-hidden="true">82% covered<\/span>/);
});

test('a value outside its range is clamped, so the page never holds one', () => {
  assert.match(html({ kind: 'measure', value: 140 }), /value="100"/);
  assert.match(html({ kind: 'measure', value: -5, min: 0, max: 10 }), /value="0"/);
  assert.match(
    html({ kind: 'progress', value: 13, max: 12 }),
    /value="12"[^>]*max="12"|max="12"[^>]*value="12"/,
  );
});

test('a range that cannot hold a value throws instead of drawing', () => {
  assert.throws(() => html({ kind: 'measure', value: 1, min: 5, max: 5 }), RangeError);
  assert.throws(() => html({ kind: 'measure', value: Number.NaN }), RangeError);
  assert.throws(() => html({ kind: 'measure' }), RangeError);
});

test('progress of unknown size is a progress element with no value', () => {
  const out = html({ kind: 'progress', valueText: 'Working', showValue: true });
  assert.match(out, /<progress /);
  assert.doesNotMatch(out, /<progress [^>]*value=/);
  assert.match(out, /aria-valuetext="Working"/);
});

test('progress with a count says so in words by default', () => {
  assert.match(html({ kind: 'progress', value: 3, max: 12, showValue: true }), />3 of 12</);
});

test('the value text is shown only when asked for, and the bar still has it for assistive technology', () => {
  const out = html({ kind: 'measure', value: 50 });
  assert.doesNotMatch(out, /os-meter-value/);
  assert.match(out, /aria-valuetext="50%"/);
});
