import { useState } from 'react';
import { AppShell } from '../../components/AppShell';
import { Breadcrumb } from '../../components/Breadcrumb';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { InputGroup } from '../../components/InputGroup';
import { Kbd } from '../../components/Kbd';
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
} from '../../components/Menu';
import { Sidebar, SidebarPerson, type SidebarGroup } from '../../components/Sidebar';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { TopBar } from '../../components/TopBar';
import { WorkspaceSwitcher } from '../../components/WorkspaceSwitcher';
import './screens.css';

const GROUPS: SidebarGroup[] = [
  {
    links: [
      { label: 'Inbox', href: '#inbox', icon: 'inbox', count: 3, unread: true },
      { label: 'Runs', href: '#runs', icon: 'play', count: 36, current: true },
      { label: 'Artifacts', href: '#artifacts', icon: 'box', count: 12 },
      { label: 'History', href: '#history', icon: 'history' },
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
    defaultExpanded: false,
    links: [
      { label: 'payments-api', href: '#payments-api', icon: 'folder' },
      { label: 'web-checkout', href: '#web-checkout', icon: 'folder' },
    ],
  },
  { pinned: 'bottom', links: [{ label: 'Settings', href: '#settings', icon: 'settings' }] },
];

type FrameProps = {
  /** Starts as the 56px rail. The toggle in the header flips it. */
  rail?: boolean;
};

/** The application frame: a sidebar, the pane's header bar and a tabs row over an empty pane. */
export function FrameScreen({ rail: initial = false }: FrameProps) {
  const [rail, setRail] = useState(initial);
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
    <SidebarPerson
      name="Sam Kade"
      actions={
        <>
          <IconButton icon="settings" label="Account settings" size="sm" />
          <IconButton icon="circle-help" label="Help" size="sm" />
        </>
      }
    />
  );
  const bar = (
    <TopBar
      variant="pane"
      start={
        <>
          <IconButton
            label="Toggle sidebar"
            icon="panel-left"
            aria-pressed={!rail}
            onClick={() => setRail(!rail)}
          />
          <Breadcrumb items={[{ label: 'Runs', href: '#runs' }]} current="#1505 Refund webhooks" />
          <IconButton label="Favourite" icon="star-fill" aria-pressed />
        </>
      }
      end={
        <>
          <Button>Rerun</Button>
          <Menu trigger={<IconButton label="More" icon="dots" />}>
            <MenuItem icon="copy" shortcut={['⌘', 'C']}>
              Copy run ID
            </MenuItem>
            <MenuSubmenu label="Assign to" icon="user">
              <MenuRadioGroup defaultValue="sam">
                <MenuRadioItem value="sam">Sam Kade</MenuRadioItem>
                <MenuRadioItem value="ines">Ines Varga</MenuRadioItem>
              </MenuRadioGroup>
            </MenuSubmenu>
            <MenuCheckboxItem defaultChecked>Notify on failure</MenuCheckboxItem>
            <MenuSeparator />
            <MenuItem icon="trash" tone="danger">
              Delete run
            </MenuItem>
          </Menu>
        </>
      }
    />
  );
  return (
    <AppShell sidebar={<Sidebar rail={rail} groups={GROUPS} head={head} foot={foot} />}>
      {bar}
      <div className="scr-frame-tabs">
        <Tabs defaultValue="all">
          <TabsList label="Run views">
            <TabsTab value="all" count={36}>
              All
            </TabsTab>
            <TabsTab value="running" count={4}>
              Running
            </TabsTab>
            <TabsTab value="failed" count={2}>
              Failed
            </TabsTab>
            <TabsTab value="mine" count={7}>
              Mine
            </TabsTab>
          </TabsList>
        </Tabs>
      </div>
    </AppShell>
  );
}
