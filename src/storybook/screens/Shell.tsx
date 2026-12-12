import { useState, type ReactNode } from 'react';
import { AppShell, AppShellToggle } from '../../components/AppShell';
import { Breadcrumb } from '../../components/Breadcrumb';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { InputGroup } from '../../components/InputGroup';
import { Kbd } from '../../components/Kbd';
import { Menu, MenuItem, MenuSeparator } from '../../components/Menu';
import { Sidebar, SidebarPerson, type SidebarGroup } from '../../components/Sidebar';
import { TopBar } from '../../components/TopBar';
import { WorkspaceSwitcher } from '../../components/WorkspaceSwitcher';
import './screens.css';

type Section = 'Inbox' | 'Runs';

function groups(current: Section | undefined): SidebarGroup[] {
  return [
    {
      links: [
        {
          label: 'Inbox',
          href: '#inbox',
          icon: 'inbox',
          count: 3,
          unread: true,
          current: current === 'Inbox',
        },
        { label: 'Runs', href: '#runs', icon: 'play', count: 36, current: current === 'Runs' },
        { label: 'Artifacts', href: '#artifacts', icon: 'box', count: 12 },
        { label: 'Reviews', href: '#reviews', icon: 'eye', count: 5 },
      ],
    },
    {
      label: 'Pinned',
      collapsible: true,
      links: [
        { label: '#1505 Refund webhooks', href: '#1505', dot: { tone: 'bad', label: 'Failed' } },
        { label: 'Payments API nightly', href: '#nightly', dot: { tone: 'ok', label: 'Passed' } },
        { label: '#1508 Checkout flow', href: '#1508', dot: { tone: 'run', label: 'Running' } },
      ],
    },
    {
      label: 'Projects',
      collapsible: true,
      links: ['payments-api', 'web-checkout', 'ledger-service', 'mobile-app', 'docs-site'].map(
        (label) => ({ label, href: `#${label}`, icon: 'folder' as const }),
      ),
    },
  ];
}

export type ShellProps = {
  /** The sidebar link that marks the page. Leave it out for a page the navigation does not list. */
  current?: Section;
  /** Ancestors in the breadcrumb, then the page itself. */
  trail: readonly { label: string; href: string }[];
  page: string;
  /** The end of the header bar. */
  actions?: ReactNode;
  /** Items the page adds at the end of the header's more menu. */
  menu?: ReactNode;
  /** The pane's content under the header bar. */
  children: ReactNode;
};

/** The product frame the screens share: a sidebar with a workspace switcher, search, counts, pinned runs and projects, and the pane with its header bar. */
export function Shell({ current, trail, page, actions, menu, children }: ShellProps) {
  const [rail, setRail] = useState(false);
  const [favourite, setFavourite] = useState(false);
  const head = (
    <>
      <Menu trigger={<WorkspaceSwitcher name="Northwind" />}>
        <MenuItem>Northwind</MenuItem>
        <MenuItem>Acme Labs</MenuItem>
        <MenuSeparator />
        <MenuItem icon="plus" shortcut={['⇧', 'W']}>
          Create workspace
        </MenuItem>
        <MenuItem icon="log-out">Sign out</MenuItem>
      </Menu>
      <InputGroup
        type="search"
        aria-label="Search"
        placeholder="Search"
        start={<Icon name="search" />}
        end={<Kbd>⌘K</Kbd>}
      />
    </>
  );
  const foot = (
    <SidebarPerson
      name="Sam Kade"
      actions={
        <>
          <IconButton icon="settings" label="Settings" size="sm" />
          <IconButton icon="circle-help" label="Help and shortcuts" size="sm" />
        </>
      }
    />
  );
  const bar = (
    <TopBar
      variant="pane"
      start={
        <>
          <AppShellToggle aria-pressed={!rail} onClick={() => setRail(!rail)} />
          <Breadcrumb items={trail} current={page} />
          <IconButton
            className="scr-fav"
            label={favourite ? 'Remove from favourites' : 'Add to favourites'}
            icon={favourite ? 'star-fill' : 'star'}
            aria-pressed={favourite}
            onClick={() => setFavourite(!favourite)}
          />
          <Menu trigger={<IconButton label="More options" icon="dots" />}>
            <MenuItem icon="link" shortcut={['⌘', 'L']}>
              Copy link
            </MenuItem>
            <MenuItem icon="pencil" shortcut={['R']}>
              Rename view
            </MenuItem>
            <MenuItem icon="copy">Duplicate view</MenuItem>
            <MenuItem icon="download">Export as CSV</MenuItem>
            <MenuSeparator />
            <MenuItem icon="trash" tone="danger">
              Delete view
            </MenuItem>
            {menu}
          </Menu>
        </>
      }
      end={actions}
    />
  );
  return (
    <AppShell
      sidebar={
        <Sidebar rail={rail || undefined} groups={groups(current)} head={head} foot={foot} />
      }
    >
      {bar}
      {children}
    </AppShell>
  );
}
