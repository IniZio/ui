// The parts whose hover look sits on an element with a colour or shadow transition. Each entry names the
// control, builds it from the package's own components, and gives the selector of the element that the
// pointer lands on and whose look is read. A test renders the tree in React and as static markup.

export const controls = (h, ui) => {
  const { Breadcrumb, Composer, Disclosure, FilterChip, GroupHeader, Input, InputGroup, LinkChip } =
    ui;
  const { List, ListItem, MenuItem, Pin, Property, PropertyList, Select, Sidebar, Status } = ui;
  const { Table, TableCell, TableRow, TableTitle, Tag, Textarea, Tile, TileGrid, Timeline } = ui;
  const { TimelineItem, ToggleChip, ToggleChips, TopBar, Tree, WorkspaceSwitcher } = ui;
  const link = { label: 'Runs', href: '#runs' };
  const sidebar = (props, links = [link]) => h(Sidebar, { groups: [{ links }], ...props });
  const options = [h('option', { key: 'a' }, 'One'), h('option', { key: 'b' }, 'Two')];
  return [
    { name: 'Composer', node: h(Composer, { label: 'Prompt' }), probe: 'form' },
    { name: 'Select', node: h(Select, { 'aria-label': 'Pick' }, options), probe: 'select' },
    {
      name: 'Select quiet',
      node: h(Select, { 'aria-label': 'Pick', variant: 'quiet' }, options),
      probe: 'select',
    },
    { name: 'Input', node: h(Input, { 'aria-label': 'Name' }), probe: 'input' },
    { name: 'Textarea', node: h(Textarea, { 'aria-label': 'Notes' }), probe: 'textarea' },
    {
      name: 'InputGroup',
      node: h(InputGroup, { 'aria-label': 'Search', start: 'https://' }),
      probe: '[class~="os-input-group"]',
    },
    {
      name: 'LinkChip',
      node: h(LinkChip, { href: '#', label: 'Saved task', count: 3 }),
      probe: 'a',
    },
    {
      name: 'Table sort',
      node: h(
        Table,
        { 'aria-label': 'Runs' },
        h(
          'thead',
          null,
          h('tr', null, h(TableCell, { header: true, sort: 'none', onSort() {} }, 'Run')),
        ),
        h('tbody', null, h(TableRow, { interactive: true }, h(TableCell, null, 'run_8f3a2c'))),
      ),
      probe: 'th button',
    },
    {
      name: 'Table row',
      node: h(
        Table,
        { 'aria-label': 'Runs' },
        h('tbody', null, h(TableRow, { interactive: true }, h(TableCell, null, 'run_8f3a2c'))),
      ),
      probe: 'tbody tr',
    },
    {
      name: 'Table slot',
      node: h(
        Table,
        { 'aria-label': 'Files', tree: true },
        h(
          'tbody',
          null,
          h(
            TableRow,
            { interactive: true, level: 1, open: false, onOpenChange() {} },
            h(TableCell, null, h(TableTitle, null, 'Archive')),
          ),
        ),
      ),
      probe: 'button',
    },
    {
      name: 'FilterChip remove',
      node: h(FilterChip, { property: 'Status', operator: 'is', value: 'Failed', onRemove() {} }),
      probe: '[class~="os-filter-chip-remove"]',
    },
    {
      name: 'FilterChip value',
      node: h(FilterChip, { property: 'Status', operator: 'is', value: 'Failed' }),
      probe: '[class~="os-filter-chip-value"]',
    },
    {
      name: 'Sidebar rail search',
      node: sidebar({ rail: true, railSearch: { label: 'Search', href: '#search' } }),
      probe: '[class~="os-sidebar-rail-search"]',
    },
    { name: 'Sidebar link', node: sidebar({}), probe: '[class~="os-sidebar-link"]' },
    {
      name: 'Sidebar group toggle',
      node: h(Sidebar, {
        groups: [{ label: 'Pinned', collapsible: true, defaultExpanded: true, links: [link] }],
      }),
      probe: '[class~="os-sidebar-toggle"]',
    },
    {
      name: 'Sidebar disclosure',
      node: sidebar({}, [
        { label: 'Projects', href: '#projects', links: [link], defaultExpanded: true },
      ]),
      probe: '[class~="os-sidebar-disclosure"]',
    },
    {
      name: 'Sidebar retry',
      node: sidebar({}, [
        {
          label: 'Projects',
          href: '#projects',
          links: [],
          defaultExpanded: true,
          pending: { state: 'failed', message: 'Could not load', onRetry() {} },
        },
      ]),
      probe: '[class~="os-sidebar-retry"]',
    },
    {
      name: 'Breadcrumb',
      node: h(Breadcrumb, { items: [{ label: 'Runs', href: '#runs' }], current: 'Run 12' }),
      probe: 'a',
    },
    {
      name: 'GroupHeader toggle',
      node: h(GroupHeader, { name: 'Failed', expanded: true, controls: 'rows' }),
      probe: 'button',
    },
    {
      name: 'List row',
      node: h(List, null, h(ListItem, { href: '#row', title: 'Fix flaky login test' })),
      probe: 'a',
    },
    {
      name: 'Pin',
      node: h(Pin, { state: 'open', number: 1, label: 'Comment 1' }),
      probe: 'button',
    },
    {
      name: 'Property trigger',
      node: h(
        PropertyList,
        null,
        h(Property, { label: 'Owner', menu: h(MenuItem, null, 'Newman') }, 'Newman'),
      ),
      probe: 'button',
    },
    { name: 'Status link', node: h(Status, { tone: 'ok', href: '#run' }, 'Passed'), probe: 'a' },
    {
      name: 'Tile',
      node: h(TileGrid, null, h(Tile, { name: 'Report', href: '#report' })),
      probe: '[class~="os-tile"]',
    },
    {
      name: 'Timeline end',
      node: h(Timeline, null, h(TimelineItem, { end: h('a', { href: '#log' }, 'View') }, 'Ran')),
      probe: '[class~="os-timeline-end"] a',
    },
    {
      name: 'ToggleChip',
      node: h(ToggleChips, { 'aria-label': 'Filter' }, h(ToggleChip, null, 'Failed')),
      probe: 'button',
    },
    {
      name: 'TopBar link',
      node: h(TopBar, { brand: 'example-org', links: [link] }),
      probe: '[class~="os-top-bar-link"]',
    },
    {
      name: 'Tree row',
      node: h(Tree, { 'aria-label': 'Files', nodes: [{ value: 'a', label: 'Reports' }] }),
      probe: '[class~="os-tree-row"]',
    },
    { name: 'Tag remove', node: h(Tag, { onRemove() {} }, 'Label'), probe: 'button' },
    { name: 'WorkspaceSwitcher', node: h(WorkspaceSwitcher, { name: 'Acme' }), probe: 'button' },
    { name: 'Disclosure', node: h(Disclosure, { label: 'More' }, 'Body'), probe: 'summary' },
  ];
};

/** One control alone on a page, padded and as wide as a column. */
export const framed = (h, control) =>
  h('div', { 'data-control': control.name, style: { padding: 40, width: 360 } }, control.node);
