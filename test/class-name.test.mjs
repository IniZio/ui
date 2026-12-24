import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'vite';
import * as design from '@iniz/ui';

// The rule: a component's root takes a className after its own class, and every other prop the
// component does not use itself, so a host can place it with layout utilities.
// The list of components comes from the package's exports. An export with no entry in CASES is
// rendered with no props, so a new component is covered from its first commit. One that needs
// props to render gets a CASES entry; one with no root of its own gets an EXCEPTIONS entry.

const HOST = { className: 'host-probe', 'data-probe': 'yes' };

const dialog = (trigger) =>
  h(design.Dialog, {
    open: false,
    onOpenChange() {},
    title: 't',
    text: 't',
    actions: null,
    trigger,
  });
const sheet = (trigger) =>
  h(design.Sheet, { open: false, onOpenChange() {}, title: 't', trigger }, 'body');
const tabs = (part) => h(design.Tabs, { defaultValue: 'a' }, part);
const rows = (row) => h('table', null, h('tbody', null, row));
const selecting = (part) =>
  h(design.Table, { selection: { rows: ['a'], selected: new Set(), onSelectedChange() {} } }, part);
const item = () => h(design.MenuItem, null, 'Item');
const menu = (part) => h(design.Menu, { open: true, trigger: h('button', null, 'Open') }, part);

/**
 * props: what the component needs to render. wrap: a parent it needs, so the root is not the first tag.
 * control: the tag that takes the data attribute when the component splits its props between a
 * wrapper (className) and a native control (everything else). bare: the root has no class of its own.
 */
const CASES = {
  AppShell: { props: { topBar: 'Top', children: 'Main' } },
  Avatar: { props: { name: 'Ada Lovelace' } },
  Byline: { props: { name: 'Staff' } },
  Banner: { props: { children: 'Saved' } },
  Breadcrumb: { props: { items: [{ label: 'Acme', href: '/acme' }], current: 'Review 482' } },
  Button: { props: { children: 'Save' } },
  Checkbox: { props: { children: 'Agree' }, control: 'input' },
  Composer: { props: { label: 'Message' } },
  ConversationActivity: { props: { label: 'Read 3 files', glyph: 'file-text' } },
  ConversationStep: { props: { state: 'done' } },
  DataTable: { props: { label: 'Runs', data: [], columns: [], rowId: (row) => row.id } },
  DialogTrigger: { props: { children: 'Open' }, wrap: (el) => dialog(el), bare: true },
  EmptyState: { props: { title: 'Nothing here' } },
  ErrorState: { props: { title: 'Failed' } },
  Field: { props: { label: 'Name', children: h(design.Input) } },
  FilterBar: { props: { label: 'Filters' } },
  FilterChip: { props: { property: 'Status' } },
  GroupHeader: { props: { name: 'Failed', expanded: true, controls: 'rows' } },
  Icon: { props: { name: 'bell' } },
  IconButton: { props: { label: 'Search', icon: 'search' } },
  Input: { props: {} },
  InputGroup: { props: {}, control: 'input' },
  Kbd: { props: { children: 'K' } },
  List: { props: {} },
  ListItem: {
    props: { title: 'Run', href: '#run' },
    wrap: (el) => h(design.List, null, el),
  },
  Page: { props: { children: 'Body' } },
  PageHead: { props: { title: 'Runs' } },
  Pager: { props: { label: '1-6 of 24' } },
  Meter: { props: { kind: 'measure', value: 50, label: 'Coverage' }, control: 'meter' },
  Panel: { props: { title: 'Section', children: 'Body' } },
  Priority: { props: { level: 'low' } },
  ProgressRing: { props: { label: 'Steps done', value: 50 } },
  PropertyList: { props: {} },
  Property: {
    props: { label: 'Status', children: 'Running' },
    wrap: (el) => h(design.PropertyList, null, el),
  },
  SearchSelect: { props: { items: [], value: null, onValueChange() {}, label: 'Repository' } },
  Section: { props: { title: 'Workspace', children: 'Body' } },
  SelectionBar: { props: { count: 2, onClear() {} } },
  SettingRow: { props: { label: 'Name', children: h(design.Input) } },
  Select: { props: { children: h('option', null, 'One') }, control: 'select' },
  Separator: { props: {} },
  SheetTrigger: { props: { children: 'Open' }, wrap: (el) => sheet(el), bare: true },
  Sidebar: { props: { groups: [] } },
  SidebarPerson: { props: { name: 'Sam Kade' } },
  Skeleton: { props: {} },
  Stat: { props: { label: 'Runs', value: '12' } },
  Status: { props: { children: 'Passed' } },
  StatusBar: { props: { items: ['15 items'] } },
  Switch: { props: { children: 'On' }, control: 'input' },
  Table: { props: {} },
  Tag: { props: { children: 'flaky' } },
  Tree: { props: { nodes: [], 'aria-label': 'Files' } },
  TableCell: { props: { children: 'x' }, wrap: (el) => rows(h('tr', null, el)), bare: true },
  TableRow: { props: { children: h('td') }, wrap: rows, bare: true },
  TableSelectAll: {
    props: { label: 'Select all' },
    wrap: (el) => selecting(h('thead', null, h('tr', null, el))),
    bare: true,
  },
  TableSelectCell: {
    props: { label: 'Select a' },
    wrap: (el) => selecting(h('tbody', null, h(design.TableRow, { value: 'a' }, el))),
    bare: true,
  },
  Tabs: { props: { defaultValue: 'a' } },
  TabsList: { props: { label: 'Views' }, wrap: tabs },
  TabsPanel: { props: { value: 'a' }, wrap: tabs },
  TabsTab: {
    props: { value: 'a', children: 'A' },
    wrap: (el) => tabs(h(design.TabsList, { label: 'v' }, el)),
  },
  Textarea: { props: {} },
  Thumb: { props: { src: 'a.png', alt: 'A' } },
  ThumbMosaic: { props: { items: [{ src: 'a.png', alt: 'A' }] } },
  Tile: { props: { name: 'Report' } },
  Timeline: { props: {} },
  TimelineItem: {
    props: { glyph: 'status-ok', children: 'Passed' },
    wrap: (el) => h(design.Timeline, null, el),
  },
  TopBar: { props: { brand: 'Brand' } },
  WorkspaceSwitcher: { props: { name: 'Northwind' } },
};

/**
 * Components whose className goes to an element that mounts only in the open popup. A static render
 * shows only the trigger, so these render open in a browser. render: the open tree, given the host
 * class for the component under test. own: the component's own class on that element, if it has one.
 */
const POPUP = {
  ContextMenu: {
    render: (cls) =>
      h(design.ContextMenu, { open: true, target: h('div', null, 'Area'), className: cls }, item()),
    role: 'menu',
    own: 'os-menu-popup',
  },
  Menu: {
    render: (cls) =>
      h(design.Menu, { open: true, trigger: h('button', null, 'Open'), className: cls }, item()),
    role: 'menu',
    own: 'os-menu-popup',
  },
  MenuGroup: {
    render: (cls) => menu(h(design.MenuGroup, { label: 'Lines', className: cls }, item())),
    role: 'group',
  },
  MenuRadioGroup: {
    render: (cls) =>
      menu(
        h(
          design.MenuRadioGroup,
          { label: 'Lines', defaultValue: 'a', className: cls },
          h(design.MenuRadioItem, { value: 'a' }, 'A'),
        ),
      ),
    role: 'group',
  },
};

/** Components with no single element of their own to carry a host class. Their prop types have no className, so tsc rejects one. */
const EXCEPTIONS = {
  Dialog:
    'Renders a trigger slot and a portal popup. The popup mounts only when open, so there is no root.',
  DialogClose:
    'Renders only inside the open popup, which a portal mounts after hydration. Base UI passes className through.',
  MenuCheckboxItem: 'Renders only inside the open Menu popup.',
  MenuItem: 'Renders only inside the open Menu popup.',
  MenuRadioItem: 'Renders only inside the open Menu popup.',
  MenuSeparator: 'Renders only inside the open Menu popup.',
  MenuSubmenu: 'Renders only inside the open Menu popup.',
  Popover:
    'Renders its trigger and a portal popup. The popup mounts only when open, so there is no root.',
  PopoverSection: 'Renders only inside the open Popover panel.',
  Sheet:
    'Renders a trigger slot and a portal popup. The popup mounts only when open, so there is no root.',
  SheetClose:
    'Renders only inside the open popup, which a portal mounts after hydration. Base UI passes className through.',
  ToastProvider: 'Renders its children and a portal viewport. It has no element of its own.',
  Tooltip:
    'Renders the child it wraps and a portal popup. The child is the host element, so it keeps its own className.',
};

const exported = Object.keys(design)
  .filter((name) => /^[A-Z]/.test(name) && design[name] instanceof Function)
  .sort();

/** The opening tags of a markup string, in document order. */
const tagsOf = (html) =>
  [...html.matchAll(/<([a-z][a-z0-9-]*)((?:\s[^>]*?)?)>/g)].map(([, name, attrs]) => ({
    name,
    attrs,
  }));
const classOf = (attrs) => /\sclass="([^"]*)"/.exec(` ${attrs}`)?.[1]?.split(/\s+/) ?? [];

const covered = exported.filter((name) => !(name in EXCEPTIONS) && !(name in POPUP));

test('nothing stale is listed, and no component is both a case and an exception', (t) => {
  const listed = [...Object.keys(CASES), ...Object.keys(EXCEPTIONS), ...Object.keys(POPUP)];
  assert.deepEqual(
    listed.filter((name) => !exported.includes(name)),
    [],
    'listed but not exported',
  );
  assert.equal(new Set(listed).size, listed.length, 'a component is listed twice');
  for (const [name, reason] of Object.entries(EXCEPTIONS)) assert.ok(reason.length > 20, name);
  t.diagnostic(
    `className test covers ${covered.length + Object.keys(POPUP).length} of ${exported.length} exported components`,
  );
  for (const [component, reason] of Object.entries(EXCEPTIONS)) {
    t.diagnostic(`exception ${component}: ${reason}`);
  }
});

for (const name of covered) {
  const { props = {}, wrap, control, bare } = CASES[name] ?? {};
  test(`${name} passes className after its own class and a data attribute to its root`, () => {
    const element = h(design[name], { ...props, ...HOST });
    const tags = tagsOf(renderToStaticMarkup(wrap ? wrap(element) : element));
    const hosted = tags.filter((tag) => classOf(tag.attrs).includes('host-probe'));
    assert.equal(hosted.length, 1, `${name}: className reached ${hosted.length} elements`);
    const [root] = hosted;
    if (!wrap) assert.equal(root, tags[0], `${name}: className is not on the root element`);
    const classes = classOf(root.attrs);
    assert.equal(classes.at(-1), 'host-probe', `${name}: className is not last`);
    if (!bare)
      assert.match(classes[0] ?? '', /^os-/, `${name}: its own class is gone or not first`);
    const carrier = control ? tags.find((tag) => tag.name === control) : root;
    assert.ok(carrier, `${name}: no <${control}> rendered`);
    assert.match(
      carrier.attrs,
      /data-probe="yes"/,
      `${name}: data attribute did not reach <${carrier.name}>`,
    );
  });
}

test('a link in Sidebar and TopBar keeps its own className after the component class', () => {
  const link = { label: 'Runs', href: '/runs', className: 'host-probe' };
  const sidebar = renderToStaticMarkup(h(design.Sidebar, { groups: [{ links: [link] }] }));
  const topBar = renderToStaticMarkup(h(design.TopBar, { brand: 'B', links: [link] }));
  for (const html of [sidebar, topBar]) {
    const anchor = tagsOf(html).find((tag) => tag.name === 'a');
    assert.ok(anchor);
    const classes = classOf(anchor.attrs);
    assert.match(classes[0] ?? '', /^os-/);
    assert.equal(classes.at(-1), 'host-probe');
  }
});

// The open popup cases. One page renders each case's open tree, each in its own root. Each case
// hands its host class to the component under test, so a class found on another element is a leak.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const POPUP_SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import * as design from ${JSON.stringify(entry)};
const item = () => h(design.MenuItem, null, 'Item');
const menu = (part) => h(design.Menu, { open: true, trigger: h('button', null, 'Open') }, part);
const POPUP = {${Object.entries(POPUP)
  .map(([name, { render }]) => `${name}: ${render.toString()}`)
  .join(',\n')}};
globalThis.show = (name) => createRoot(document.getElementById('root')).render(POPUP[name]('host-probe'));`;

const popupBundle = async () => {
  const virtual = '\0popup-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'popup-entry',
        resolveId: (source) => (source.endsWith('popup-entry') ? virtual : null),
        load: (source) => (source === virtual ? POPUP_SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'popup-entry', formats: ['iife'], name: 'Popup', fileName: 'popup' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let script;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  script = await popupBundle();
});
after(() => browser?.close());

for (const [name, { role, own }] of Object.entries(POPUP)) {
  test(`${name} passes className after its own class to its ${role} in the open popup`, async () => {
    const page = await browser.newPage();
    await page.setContent('<div id="root"></div>');
    await page.addScriptTag({ content: script });
    await page.evaluate((n) => globalThis.show(n), name);
    const target = page.getByRole(role).first();
    await target.waitFor();
    const hosted = await page.locator('.host-probe').count();
    assert.equal(hosted, 1, `${name}: className reached ${hosted} elements`);
    const classes = (await target.getAttribute('class'))?.split(/\s+/) ?? [];
    assert.equal(
      classes.at(-1),
      'host-probe',
      `${name}: className is not on the ${role} or not last`,
    );
    if (own) assert.equal(classes[0], own, `${name}: its own class is gone or not first`);
    await page.close();
  });
}
