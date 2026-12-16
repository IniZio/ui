import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef } from 'react';
import '../../storybook/specimen.css';
import { IconButton } from '../IconButton';
import { InputGroup } from '../InputGroup';
import { Icon } from '../Icon';
import { Kbd } from '../Kbd';
import { WorkspaceSwitcher } from '../WorkspaceSwitcher';
import { Sidebar, SidebarPerson, type SidebarGroup } from './Sidebar';

const meta = {
  title: 'Base Components/Navigation/Sidebar',
  component: Sidebar,
  args: {
    label: 'Sections',
    groups: [
      {
        links: [
          { label: 'Overview', href: '#' },
          { label: 'Runs', href: '#', current: true },
          { label: 'Jobs', href: '#' },
        ],
      },
      {
        label: 'Workspace',
        links: [
          { label: 'Members', href: '#' },
          { label: 'Settings', href: '#' },
        ],
      },
    ],
  },
  argTypes: {
    label: { control: 'text' },
    groups: { control: 'object' },
    rail: { control: 'boolean' },
    railCount: { control: 'inline-radio', options: ['dot', 'number'] },
    railSize: { control: 'inline-radio', options: ['md', 'lg'] },
    railSearch: { control: false },
    head: { control: false },
    foot: { control: false },
  },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

const FULL: SidebarGroup[] = [
  {
    links: [
      { label: 'Inbox', href: '#', icon: 'inbox', count: 3, unread: true },
      { label: 'Runs', href: '#', icon: 'play', count: 36, current: true },
      {
        label: 'Artifacts',
        href: '#',
        icon: 'box',
        count: 12,
        defaultExpanded: true,
        links: [
          { label: 'Builds', href: '#', icon: 'folder' },
          { label: 'Reports', href: '#', icon: 'folder' },
        ],
      },
      { label: 'All projects', icon: 'folder', onClick: () => {} },
    ],
  },
  {
    label: 'Pinned',
    collapsible: true,
    defaultExpanded: true,
    links: [
      { label: '#1505 Refund webhooks', href: '#', dot: { tone: 'bad', label: 'Failed' } },
      { label: 'Payments API nightly', href: '#', dot: { tone: 'ok', label: 'Passed' } },
      { label: '#1508 Checkout flow', href: '#', dot: { tone: 'run', label: 'Running' } },
    ],
  },
  {
    label: 'Projects',
    collapsible: true,
    defaultExpanded: false,
    links: [
      { label: 'payments-api', href: '#', icon: 'folder' },
      { label: 'web-checkout', href: '#', icon: 'folder' },
    ],
  },
];

const NUMBERED: SidebarGroup[] = [
  {
    links: [
      { label: 'Inbox', href: '#', icon: 'inbox', count: 3, unread: true },
      { label: 'Alerts', href: '#', icon: 'bell', count: 120, unread: true, current: true },
      { label: 'Runs', href: '#', icon: 'play', count: 36 },
    ],
  },
];

const LARGE_RAIL: SidebarGroup[] = [
  { links: NUMBERED[0]!.links },
  { pinned: 'bottom', links: [{ label: 'Settings', href: '#', icon: 'settings' }] },
];

const HEAD = (
  <>
    <WorkspaceSwitcher name="Northwind" />
    <InputGroup
      type="search"
      aria-label="Search"
      placeholder="Search"
      start={<Icon name="search" />}
      end={<Kbd>⌘K</Kbd>}
    />
  </>
);

function Frame({ rail, label }: { rail: boolean; label: string }) {
  return (
    <Sidebar
      label={label}
      rail={rail}
      groups={FULL}
      head={HEAD}
      foot={
        <SidebarPerson
          name="Sam Kade"
          actions={
            <>
              <IconButton icon="settings" label="Settings" size="sm" />
              <IconButton icon="circle-help" label="Help" size="sm" />
            </>
          }
        />
      }
    />
  );
}

/** A group with no heading and a headed group, with a link in each state: current, rest, hover, pressed and focus. A tree of links two levels deep, one branch open and one folded, then a group whose heading and link names are too long for the row and are cut with an ellipsis. Then the full sidebar with counts, an open branch, a row that is a button rather than a link, an unread badge, pinned status dots, two folding groups and the person in the foot, and the same list as the 56px rail. Last, a rail whose unread counts are numbered badges at the glyph's top corner, one reading 99+, and whose head keeps a search button where the field gives way. Then the large rail of a product whose rail is its main navigation: 60px wide, with 36px tiles and 18px glyphs, a numbered badge, a search button, a Settings link pinned over the foot and the person as an avatar alone. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-sidebars">
      <Sidebar
        {...args}
        rail={false}
        groups={[
          {
            links: [
              { label: 'Current', href: '#', current: true, 'data-state': 'current' },
              { label: 'Rest', href: '#', 'data-state': 'rest' },
            ],
          },
          {
            label: 'Workspace',
            links: [
              { label: 'Hover', href: '#', 'data-state': 'hover' },
              { label: 'Pressed', href: '#', 'data-state': 'pressed' },
              { label: 'Focus', href: '#', 'data-state': 'focus' },
            ],
          },
          {
            label: 'Tree',
            links: [
              {
                label: 'Atlas',
                href: '#',
                icon: 'folder',
                defaultExpanded: true,
                links: [
                  {
                    label: 'Docs',
                    href: '#',
                    icon: 'folder',
                    defaultExpanded: true,
                    links: [{ label: 'Drafts', href: '#', icon: 'folder' }],
                  },
                  { label: 'Builds', href: '#', icon: 'folder' },
                  {
                    label: 'Customer onboarding and identity verification flows',
                    href: '#',
                    icon: 'folder',
                  },
                ],
              },
              {
                label: 'Borealis',
                href: '#',
                icon: 'folder',
                links: [{ label: 'Specs', href: '#', icon: 'folder' }],
              },
            ],
          },
          {
            label: 'Payments reconciliation and settlement archive',
            links: [
              {
                label: 'Quarterly payments reconciliation service archive',
                href: '#',
                icon: 'folder',
                count: 128,
              },
            ],
          },
        ]}
      />
      <Frame rail={false} label="Workspace" />
      <Frame rail label="Workspace rail" />
      <Sidebar
        {...args}
        rail
        railCount="number"
        railSearch={{ label: 'Search tasks', onClick: () => {} }}
        label="Numbered rail"
        groups={NUMBERED}
        head={HEAD}
      />
      <Sidebar
        {...args}
        rail
        railSize="lg"
        railCount="number"
        railSearch={{ label: 'Search tasks', onClick: () => {} }}
        label="Large rail"
        groups={LARGE_RAIL}
        foot={<SidebarPerson name="Sam Kade" />}
      />
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};

const deep = (level: number): SidebarGroup['links'] =>
  level === 6
    ? [{ label: 'release-notes.md', href: '#', icon: 'file-text', current: true }]
    : [
        {
          label: `Level ${level}`,
          href: '#',
          icon: 'folder',
          defaultExpanded: true,
          links: [...deep(level + 1), { label: `Archive ${level}`, href: '#', icon: 'folder' }],
        },
      ];

const LONG: SidebarGroup[] = [
  {
    pinned: 'top',
    links: [
      { label: 'Inbox', href: '#', icon: 'inbox', count: 3, unread: true },
      { label: 'Recent', href: '#', icon: 'history' },
    ],
  },
  {
    label: 'Projects',
    collapsible: true,
    links: [
      ...['payments-api', 'web-checkout', 'billing', 'identity', 'search', 'mobile'].map(
        (label) => ({ label, href: '#', icon: 'folder' as const }),
      ),
      ...deep(1),
    ],
  },
  {
    label: 'Teams',
    links: ['Design', 'Platform', 'Growth', 'Support'].map((label) => ({
      label,
      href: '#',
      icon: 'users' as const,
    })),
  },
  { pinned: 'bottom', links: [{ label: 'Settings', href: '#', icon: 'settings' }] },
];

/** A sidebar 480px tall whose groups do not fit. Search, Inbox and Recent stay put under the workspace switcher, and the person stays in the foot, while the Projects tree scrolls to its current row six levels down. The Projects heading stays over its rows, and a hairline under the still part shows the list has scrolled. */
export const PinnedAndScrolled: Story = {
  render: function Render(args) {
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
      box.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'center' });
    }, []);
    return (
      <div ref={box} style={{ height: 480 }}>
        <Sidebar
          {...args}
          rail={false}
          groups={LONG}
          head={
            <>
              <WorkspaceSwitcher name="Northwind" />
              <InputGroup
                type="search"
                aria-label="Search"
                placeholder="Search"
                start={<Icon name="search" />}
                end={<Kbd>⌘K</Kbd>}
              />
            </>
          }
          foot={<SidebarPerson name="Sam Kade" />}
        />
      </div>
    );
  },
  parameters: { controls: { disable: true } },
};
