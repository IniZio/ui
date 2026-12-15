import type { Meta, StoryObj } from '@storybook/react-vite';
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

function Frame({ rail, label }: { rail: boolean; label: string }) {
  return (
    <Sidebar
      label={label}
      rail={rail}
      groups={FULL}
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

/** A group with no heading and a headed group, with a link in each state: current, rest, hover, pressed and focus. A tree of links two levels deep, one branch open and one folded, then a group whose heading and link names are too long for the row and are cut with an ellipsis. Then the full sidebar with counts, an open branch, a row that is a button rather than a link, an unread badge, pinned status dots, two folding groups and the person in the foot, and the same list as the 56px rail. */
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
