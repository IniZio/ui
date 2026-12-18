import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table, TileGrid, TileGroups } from '@iniz/ui';

const selected = new Set();
const onSelectedChange = () => {};
const PARTS = {
  Table: [Table, (frame) => ({ rows: ['a'], selected, onSelectedChange, frame })],
  TileGrid: [TileGrid, (frame) => ({ tiles: ['a'], selected, onSelectedChange, frame })],
  TileGroups: [TileGroups, (frame) => ({ tiles: ['a'], selected, onSelectedChange, frame })],
};

const html = (part, props) => renderToStaticMarkup(h(part, props));

for (const [name, [part, selection]] of Object.entries(PARTS)) {
  test(name + ' with no selection renders and marks no frame', () => {
    assert.doesNotMatch(html(part, {}), /data-frame-select/);
  });

  test(name + ' with a selection but no frame marks no frame', () => {
    assert.doesNotMatch(html(part, { selection: selection(undefined) }), /data-frame-select/);
    assert.doesNotMatch(html(part, { selection: selection(false) }), /data-frame-select/);
  });

  test(name + ' with frame marks its root', () => {
    assert.match(html(part, { selection: selection(true) }), /^<[a-z]+[^>]* data-frame-select=""/);
  });
}
