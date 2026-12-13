import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as design from '@inizio/ui';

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

/**
 * props: what the component needs to render. wrap: a parent it needs, so the root is not the first tag.
 * control: the tag that takes the data attribute when the component splits its props between a
 * wrapper (className) and a native control (everything else). bare: the root has no class of its own.
 */
const CASES = {
  AppShell: { props: { topBar: 'Top', children: 'Main' } },
  Avatar: { props: { name: 'Ada Lovelace' } },
  Banner: { props: { children: 'Saved' } },
  Breadcrumb: { props: { items: [{ label: 'Acme', href: '/acme' }], current: 'Review 482' } },
  Button: { props: { children: 'Save' } },
  Checkbox: { props: { children: 'Agree' }, control: 'input' },
  Composer: { props: { label: 'Message' } },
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
    control: 'a',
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
  Section: { props: { title: 'Workspace', children: 'Body' } },
  SettingRow: { props: { label: 'Name', children: h(design.Input) } },
  Select: { props: { children: h('option', null, 'One') }, control: 'select' },
  Separator: { props: {} },
  SheetTrigger: { props: { children: 'Open' }, wrap: (el) => sheet(el), bare: true },
  Sidebar: { props: { groups: [] } },
  SidebarPerson: { props: { name: 'Sam Kade' } },
  Skeleton: { props: {} },
  Stat: { props: { label: 'Runs', value: '12' } },
  Status: { props: { children: 'Passed' } },
  Switch: { props: { children: 'On' }, control: 'input' },
  Table: { props: {} },
  Tag: { props: { children: 'flaky' } },
  TableCell: { props: { children: 'x' }, wrap: (el) => rows(h('tr', null, el)), bare: true },
  TableRow: { props: { children: h('td') }, wrap: rows, bare: true },
  Tabs: { props: { defaultValue: 'a' } },
  TabsList: { props: { label: 'Views' }, wrap: tabs },
  TabsPanel: { props: { value: 'a' }, wrap: tabs },
  TabsTab: {
    props: { value: 'a', children: 'A' },
    wrap: (el) => tabs(h(design.TabsList, { label: 'v' }, el)),
  },
  Textarea: { props: {} },
  Timeline: { props: {} },
  TimelineItem: {
    props: { glyph: 'status-ok', children: 'Passed' },
    wrap: (el) => h(design.Timeline, null, el),
  },
  TopBar: { props: { brand: 'Brand' } },
  WorkspaceSwitcher: { props: { name: 'Northwind' } },
};

/** Components with no single element of their own to carry a host class. Their prop types have no className, so tsc rejects one. */
const EXCEPTIONS = {
  Dialog:
    'Renders a trigger slot and a portal popup. The popup mounts only when open, so there is no root.',
  DialogClose:
    'Renders only inside the open popup, which a portal mounts after hydration. Base UI passes className through.',
  Menu: 'Renders its trigger and a portal popup. The popup mounts only when open, so there is no root.',
  MenuCheckboxItem: 'Renders only inside the open Menu popup.',
  MenuGroup: 'Renders only inside the open Menu popup.',
  MenuItem: 'Renders only inside the open Menu popup.',
  MenuRadioGroup: 'Renders only inside the open Menu popup.',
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
  .filter((name) => /^[A-Z]/.test(name) && typeof design[name] === 'function')
  .sort();

/** The opening tags of a markup string, in document order. */
const tagsOf = (html) =>
  [...html.matchAll(/<([a-z][a-z0-9-]*)((?:\s[^>]*?)?)>/g)].map(([, name, attrs]) => ({
    name,
    attrs,
  }));
const classOf = (attrs) => /\sclass="([^"]*)"/.exec(` ${attrs}`)?.[1]?.split(/\s+/) ?? [];

const covered = exported.filter((name) => !(name in EXCEPTIONS));

test('nothing stale is listed, and no component is both a case and an exception', (t) => {
  const listed = [...Object.keys(CASES), ...Object.keys(EXCEPTIONS)];
  assert.deepEqual(
    listed.filter((name) => !exported.includes(name)),
    [],
    'listed but not exported',
  );
  assert.equal(new Set(listed).size, listed.length, 'a component is listed twice');
  for (const [name, reason] of Object.entries(EXCEPTIONS)) assert.ok(reason.length > 20, name);
  t.diagnostic(`className test covers ${covered.length} of ${exported.length} exported components`);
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
