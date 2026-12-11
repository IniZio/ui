import type { ReactNode } from 'react';
import { AppShell } from '../../components/AppShell';
import { Avatar } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { InputGroup } from '../../components/InputGroup';
import { Kbd } from '../../components/Kbd';
import { Menu, MenuItem, MenuSeparator } from '../../components/Menu';
import { Page, type PageProps } from '../../components/Page';
import { Sidebar } from '../../components/Sidebar';
import { Text } from '../../components/Text';
import { WorkspaceSwitcher } from '../../components/WorkspaceSwitcher';
import './screens.css';

type WorkspaceProps = {
  /** Label of the sidebar link for the page that is open. Leave it out for a page the navigation does not list. */
  current?: string;
  width?: PageProps['width'];
  children: ReactNode;
};

const PROJECTS = ['payments-api', 'web-checkout', 'ledger-service'];

/** The product frame of the three reference screens: a sidebar with a workspace switcher, search, navigation, projects and the person, and no top bar. */
export function Workspace({ current, width = 'default', children }: WorkspaceProps) {
  const link = (
    label: string,
    icon: 'message-square' | 'play' | 'box' | 'history' | 'settings',
  ) => ({
    label,
    href: `#${label.toLowerCase()}`,
    icon,
    current: label === current,
  });
  const groups = [
    {
      links: [
        { ...link('Ask', 'message-square'), count: 3 },
        link('Runs', 'play'),
        link('Artifacts', 'box'),
        link('History', 'history'),
      ],
    },
    {
      label: 'Projects',
      links: PROJECTS.map((label) => ({ label, href: `#${label}`, icon: 'folder' as const })),
    },
    { links: [link('Settings', 'settings')] },
  ];
  const head = (
    <>
      <Menu trigger={<WorkspaceSwitcher name="Northwind" />}>
        <MenuItem>Northwind</MenuItem>
        <MenuItem>Acme Labs</MenuItem>
        <MenuSeparator />
        <MenuItem icon="plus">Create workspace</MenuItem>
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
    <div className="scr-account">
      <Avatar name="Sam Kade" size="sm" />
      <div className="scr-account-text">
        <Text as="div" size="small" weight="strong">
          Sam Kade
        </Text>
        <Text as="div" tone="muted" size="small">
          sam@northwind.test
        </Text>
      </div>
    </div>
  );
  return (
    <AppShell sidebar={<Sidebar groups={groups} head={head} foot={foot} />}>
      <Page width={width}>{children}</Page>
    </AppShell>
  );
}
