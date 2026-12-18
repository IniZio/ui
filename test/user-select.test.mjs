import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Badge,
  Breadcrumb,
  Button,
  FilterChip,
  IconButton,
  Kbd,
  LinkChip,
  SelectionBar,
  Sidebar,
  SidebarPerson,
  StatusBar,
  Table,
  TableCell,
  TableRow,
  Tabs,
  TabsList,
  TabsTab,
  Tag,
  Tile,
  TileGrid,
  ToggleChip,
  ToggleChips,
  TopBar,
  Tree,
} from '@iniz/ui';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// Chrome is not text. A drag that starts on a status bar, a page header or the gutter and runs over the
// page must not paint a selection across button labels, column heads and rows. Controls, navigation
// and the rows of a table or grid that select as objects are not text-selectable. Content is: Text,
// paragraphs, the cells of a table with no selection, and every input, even inside a selectable row.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = (name) =>
  readFile(join(import.meta.dirname, '../src/components', name, name + '.html'), 'utf8');

const noop = () => {};
const NODES = [
  { value: 'src', label: 'src', glyph: 'folder', children: [{ value: 'a', label: 'a.ts' }] },
];
const GROUPS = [
  { label: 'Library', links: [{ label: 'Docs', href: '#docs', count: 3, icon: 'folder' }] },
];
const HEAD_ROW = h('thead', null, h(TableRow, null, h(TableCell, { header: true }, 'Name')));
const BODY = h('tbody', null, h(TableRow, { value: 'a' }, h(TableCell, null, 'Alpha')));
const SELECTED_TABLE = h(
  Table,
  {
    'aria-label': 'Files',
    selection: { rows: ['a'], selected: new Set(), onSelectedChange: noop },
  },
  HEAD_ROW,
  BODY,
);
const TABS = h(
  Tabs,
  { defaultValue: 'a' },
  h(TabsList, { label: 'Views' }, h(TabsTab, { value: 'a', count: 3 }, 'All')),
);
const SIDEBAR = (extra) => h(Sidebar, { label: 'Nav', groups: GROUPS, ...extra });

// Each part: the element whose text a person would drag across, in the plain HTML fixture of the part
// and in the React render of it. A part with no react entry has no static render, or no HTML of its own.
const PARTS = [
  { part: 'Button', selector: '.os-button', react: h(Button, null, 'Save'), html: 'Button' },
  {
    part: 'IconButton',
    selector: '.os-icon-button',
    react: h(IconButton, { label: 'More', icon: 'dots' }),
    html: 'IconButton',
  },
  { part: 'Tabs tab', selector: '.os-tabs-tab', react: TABS, html: 'Tabs' },
  { part: 'Tabs count', selector: '.os-tabs-count', react: TABS, html: 'Tabs' },
  { part: 'Tag', selector: '.os-tag-text', react: h(Tag, null, 'new'), html: 'Tag' },
  {
    part: 'FilterChip',
    selector: '.os-filter-chip-property, .os-filter-chip-operator, .os-filter-chip-value',
    react: h(FilterChip, { property: 'Owner', operator: 'is', value: 'me', onRemove: noop }),
    html: 'FilterChip',
  },
  {
    part: 'ToggleChips',
    selector: '.os-toggle-chips-chip',
    react: h(
      ToggleChips,
      { 'aria-label': 'Show' },
      h(ToggleChip, { pressed: true, onPressedChange: noop }, 'Size'),
    ),
    html: 'ToggleChips',
  },
  {
    part: 'LinkChip',
    selector: '.os-link-chip-label',
    react: h(LinkChip, { href: '#x', label: 'Spec' }),
    html: 'LinkChip',
  },
  { part: 'Badge', selector: '.os-badge', react: h(Badge, null, 'Beta'), html: 'Badge' },
  { part: 'FilterBar count badge', selector: '.os-filter-bar-badge', html: 'FilterBar' },
  { part: 'Sidebar count badge', selector: '.os-sidebar-count', react: SIDEBAR(), html: 'Sidebar' },
  { part: 'Menu item', selector: '.os-menu-item', html: 'Menu' },
  { part: 'Checkbox', selector: '.os-checkbox', html: 'Checkbox' },
  { part: 'Switch', selector: '.os-switch', html: 'Switch' },
  {
    part: 'Breadcrumb',
    selector: '.os-breadcrumb-link, .os-breadcrumb-current',
    react: h(Breadcrumb, { items: [{ label: 'Runs', href: '#' }], current: 'Run 4' }),
    html: 'Breadcrumb',
  },
  {
    part: 'Sidebar rows and headings',
    selector: '.os-sidebar-text, .os-sidebar-label, .os-sidebar-toggle',
    react: SIDEBAR(),
    html: 'Sidebar',
  },
  {
    part: 'Sidebar foot',
    selector: '.os-sidebar-foot',
    react: SIDEBAR({ foot: h(SidebarPerson, { name: 'Ada' }) }),
    html: 'Sidebar',
  },
  {
    part: 'Table column head',
    selector: '.os-table th',
    react: h(Table, { 'aria-label': 'Files' }, HEAD_ROW),
    html: 'Table',
  },
  {
    part: 'Table with selection, cells',
    selector: '.os-table[data-selectable] td',
    react: SELECTED_TABLE,
    html: 'Table',
  },
  {
    part: 'Table with selection, rows',
    selector: '.os-table[data-selectable] tbody tr',
    react: SELECTED_TABLE,
    html: 'Table',
  },
  {
    part: 'Tree row',
    selector: '.os-tree-row, .os-tree-text',
    react: h(Tree, { 'aria-label': 'Files', nodes: NODES, defaultExpanded: ['src'] }),
    html: 'Tree',
  },
  {
    part: 'SelectionBar',
    selector: '.os-selection-bar-count',
    react: h(SelectionBar, { count: 2, onClear: noop }),
    html: 'SelectionBar',
  },
  {
    part: 'StatusBar',
    selector: '.os-status-bar-item',
    react: h(StatusBar, { items: ['15 items'] }),
    html: 'StatusBar',
  },
  {
    part: 'TopBar brand and links',
    selector: '.os-top-bar-brand, .os-top-bar-link',
    react: h(TopBar, { brand: 'Console', links: [{ label: 'Home', href: '#', current: true }] }),
    html: 'TopBar',
  },
  { part: 'Tooltip', selector: '.os-tooltip-popup', html: 'Tooltip' },
  { part: 'Kbd', selector: '.os-kbd', react: h(Kbd, null, 'K'), html: 'Kbd' },
  {
    part: 'Tile in a grid with selection',
    selector: '.os-tile-grid[data-selectable] .os-tile',
    react: h(
      TileGrid,
      {
        'aria-label': 'Files',
        selection: { tiles: ['one'], selected: new Set(), onSelectedChange: noop },
      },
      h(Tile, { value: 'one', name: 'One', meta: 'v1' }),
    ),
    html: 'Tile',
  },
  {
    part: 'Tile group header in groups with selection',
    selector: '.os-tile-groups[data-selectable] .os-group-header-name',
    html: 'Tile',
  },
];

// Content a person reads and copies keeps its text.
const KEEPS = [
  {
    part: 'Table cells without selection',
    selector: '.os-table:not([data-selectable]) td',
    html: 'Table',
  },
];

const ALL = [...PARTS, ...KEEPS];
const computed = { html: new Map(), react: new Map() };

// A small app-like page: a header with Tabs and a Button, a Table with selection and frame, a status bar,
// a paragraph, and a table of notes with no selection, with the 8px default margin of bare body around it.
const ROWS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'];
const APP = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Input, StatusBar, Table, TableCell, TableRow, TableSelectAll, TableSelectCell, Tabs, TabsList, TabsTab, Text, TopBar } from ${JSON.stringify(entry)};
const ROWS = ${JSON.stringify(ROWS)};
function App() {
  const [selected, setSelected] = useState(new Set());
  return h('div', { id: 'app' },
    h(TopBar, { variant: 'pane', id: 'top',
      start: h(Tabs, { defaultValue: 'all' }, h(TabsList, { label: 'Views' }, h(TabsTab, { value: 'all', count: 6 }, 'All'), h(TabsTab, { value: 'mine' }, 'Mine'))),
      end: h(Button, null, 'Rerun') }),
    h(Table, { id: 'files', 'aria-label': 'Files', selection: { rows: ROWS, selected, onSelectedChange: setSelected, frame: true } },
      h('thead', null, h(TableRow, null, h(TableSelectAll, { label: 'Select all' }), h(TableCell, { header: true }, 'Name'), h(TableCell, { header: true }, 'Note'))),
      h('tbody', null, ROWS.map((name) => h(TableRow, { key: name, value: name },
        h(TableSelectCell, { label: 'Select ' + name }),
        h(TableCell, null, name),
        h(TableCell, null, name === 'Bravo' ? h(Input, { 'aria-label': 'Rename', defaultValue: 'rename me' }) : 'Some note text'),
      ))),
    ),
    h(StatusBar, { id: 'status', items: ['6 items', '0 selected'] }),
    h(Text, { id: 'text' }, 'Plain text content'),
    h(Text, { as: 'p', id: 'prose' }, 'A paragraph that people read and copy.'),
    h(Table, { id: 'notes', 'aria-label': 'Notes' },
      h('thead', null, h(TableRow, null, h(TableCell, { header: true }, 'Topic'))),
      h('tbody', null, h(TableRow, null, h(TableCell, null, 'Cell text of a table with no selection'))),
    ),
  );
}
createRoot(document.getElementById('root')).render(h(App));`;

const PLAIN =
  '<div id="app">' +
  '<header class="os-top-bar" data-variant="pane" id="top"><div class="os-top-bar-inner">' +
  '<div class="os-top-bar-start"><div class="os-tabs"><div class="os-tabs-list" role="tablist" aria-label="Views">' +
  '<button type="button" class="os-tabs-tab" role="tab" aria-selected="true">All<span class="os-tabs-count">6</span></button>' +
  '<button type="button" class="os-tabs-tab" role="tab" aria-selected="false" tabindex="-1">Mine</button>' +
  '</div></div></div>' +
  '<div class="os-top-bar-end"><button class="os-button" type="button" data-variant="default" data-size="md">Rerun</button></div>' +
  '</div></header>' +
  '<table id="files" class="os-table" aria-label="Files" data-selectable="" data-frame-select="">' +
  '<thead><tr><th scope="col" data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
  '<input class="os-checkbox-input" type="checkbox" aria-label="Select all" data-select-all></span></label></th>' +
  '<th scope="col">Name</th><th scope="col">Note</th></tr></thead><tbody>' +
  ROWS.map(
    (name) =>
      '<tr data-interactive=""><td data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
      '<input class="os-checkbox-input" type="checkbox" aria-label="Select ' +
      name +
      '" data-select-row></span></label></td>' +
      '<td>' +
      name +
      '</td><td>' +
      (name === 'Bravo'
        ? '<input class="os-input" type="text" aria-label="Rename" value="rename me">'
        : 'Some note text') +
      '</td></tr>',
  ).join('') +
  '</tbody></table>' +
  '<div class="os-status-bar" id="status"><div class="os-status-bar-start">' +
  '<span class="os-status-bar-item">6 items</span><span class="os-status-bar-item">0 selected</span></div></div>' +
  '<span class="os-text" id="text">Plain text content</span>' +
  '<p class="os-text" id="prose">A paragraph that people read and copy.</p>' +
  '<table id="notes" class="os-table" aria-label="Notes"><thead><tr><th scope="col">Topic</th></tr></thead>' +
  '<tbody><tr><td>Cell text of a table with no selection</td></tr></tbody></table>' +
  '</div>';

let browser;
let page;
let script;
let behaviour;

const markupOf = async (kind, one) =>
  kind === 'html'
    ? one.html && (await fixture(one.html))
    : one.react && renderToStaticMarkup(one.react);

const userSelectOf = (i, selector) =>
  page.evaluate(
    ([n, sel]) =>
      [...globalThis.document.querySelectorAll('section[data-i="' + n + '"] :is(' + sel + ')')].map(
        (el) => globalThis.getComputedStyle(el).userSelect,
      ),
    [i, selector],
  );

/** Renders every part of one kind on a page and keeps the computed user-select of the part's text. */
async function measure(kind) {
  const sections = [];
  const present = [];
  for (const [i, one] of ALL.entries()) {
    const markup = await markupOf(kind, one);
    if (!markup) continue;
    sections.push('<section data-i="' + i + '">' + markup + '</section>');
    present.push([i, one]);
  }
  await page.goto('about:blank');
  await page.setContent(withStyles('<html><body>' + sections.join('') + '</body></html>', css));
  for (const [i, one] of present) computed[kind].set(i, await userSelectOf(i, one.selector));
}

before(async () => {
  script = await bundle(APP);
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  page.setDefaultTimeout(5000);
  for (const kind of ['html', 'react']) await measure(kind);
});
after(() => browser?.close());

describe('controls, chrome and objects that select are not text-selectable', () => {
  for (const kind of ['html', 'react'])
    for (const [i, one] of PARTS.entries())
      if (kind === 'html' ? one.html : one.react)
        test(one.part + ' (' + kind + ')', () => {
          const values = computed[kind].get(i);
          assert.ok(values.length > 0, 'no ' + one.selector + ' in the ' + kind + ' render');
          assert.deepEqual([...new Set(values)], ['none']);
        });
});

describe('content keeps its text', () => {
  for (const [i, one] of KEEPS.entries())
    test(one.part + ' (html)', () => {
      const values = computed.html.get(PARTS.length + i);
      assert.ok(values.length > 0);
      assert.deepEqual([...new Set(values)], ['auto']);
    });
});

async function openReact() {
  await page.goto('about:blank');
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: script });
  await page.getByRole('table', { name: 'Files' }).waitFor();
}

async function openPlain() {
  await page.goto('about:blank');
  await page.setContent(withStyles('<html><body>' + PLAIN + '</body></html>', css));
  await page.addScriptTag({ content: behaviour });
}

const selection = () => page.evaluate(() => globalThis.getSelection().toString());
const centre = async (selector) => {
  const box = await page.locator(selector).first().boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
};

/** Presses at from, moves in steps to to, and reads what is selected while the button is down and after it. */
async function drag(from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  const during = await selection();
  await page.mouse.up();
  return { during, after: await selection() };
}

for (const [kind, open] of [
  ['React', openReact],
  ['plain HTML', openPlain],
]) {
  describe('a drag over the page, ' + kind, () => {
    before(open);

    test('from the status bar up into the rows selects nothing', async () => {
      const from = await centre('#status .os-status-bar-item');
      const to = await centre('#files tbody tr:nth-child(3) td:nth-child(3)');
      assert.deepEqual(await drag(from, to), { during: '', after: '' });
    });

    test('from blank header space down into the rows selects nothing', async () => {
      const bar = await page.locator('#top').boundingBox();
      const to = await centre('#files tbody tr:nth-child(4) td:nth-child(3)');
      assert.deepEqual(await drag({ x: bar.x + bar.width / 2, y: bar.y + bar.height / 2 }, to), {
        during: '',
        after: '',
      });
    });

    test('from the bare body beside the page in over the rows selects nothing', async () => {
      const files = await page.locator('#files').boundingBox();
      const to = await centre('#files tbody tr:nth-child(2) td:nth-child(3)');
      assert.ok(files.x >= 8, 'the page leaves 8px of body');
      assert.deepEqual(await drag({ x: 4, y: files.y + 40 }, to), { during: '', after: '' });
    });

    test('a drag across a cell of a table with no selection selects its text', async () => {
      const cell = await page.locator('#notes td').boundingBox();
      const y = cell.y + cell.height / 2;
      const read = await drag({ x: cell.x + 13, y }, { x: cell.x + cell.width - 4, y });
      assert.match(read.after, /Cell text of a table with no selection/);
    });

    test('Text and a paragraph beside the table still select', async () => {
      const prose = await page.locator('#prose').boundingBox();
      const y = prose.y + prose.height / 2;
      const read = await drag({ x: prose.x + 1, y }, { x: prose.x + prose.width - 4, y });
      assert.match(read.after, /A paragraph that people read/);
      await page.locator('#text').dblclick();
      assert.match(await selection(), /^(Plain|text|content)$/);
    });

    test('an input inside a selectable row takes a double click and is typed over', async () => {
      const input = page.getByLabel('Rename');
      await input.dblclick({ position: { x: 14, y: 8 } });
      const picked = await input.evaluate((el) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      );
      assert.equal(picked, 'rename');
      await page.keyboard.type('Z');
      assert.equal(await input.inputValue(), 'Z me');
    });
  });
}
