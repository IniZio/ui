import type { ReactNode } from 'react';
import { AppShell } from '../../components/AppShell';
import { Avatar } from '../../components/Avatar';
import { IconButton } from '../../components/IconButton';
import { Page, type PageProps } from '../../components/Page';
import { Sidebar } from '../../components/Sidebar';
import { TopBar } from '../../components/TopBar';
import { NAV } from './data';
import './screens.css';

const ACCOUNT = <Avatar name="Priya Nair" size="sm" />;

type ScreenProps = {
  /** Label of the sidebar link for the page that is open. Leave it out for a page with no sidebar. */
  current?: string;
  width?: PageProps['width'];
  /** The end of the bar that sticks to the bottom of the page. */
  foot?: ReactNode;
  /** The start of that bar. */
  footStart?: ReactNode;
  children: ReactNode;
};

/** The product's frame, filled in with its own navigation: the package AppShell and Page, and nothing else. */
export function Screen({ current, width = 'default', foot, footStart, children }: ScreenProps) {
  const groups = NAV.map((group) => ({
    ...group,
    links: group.links.map((link) => ({ ...link, current: link.label === current })),
  }));
  const topBar = current ? (
    <TopBar
      brand="example-org"
      links={[
        { label: 'Docs', href: '#docs' },
        { label: 'Status', href: '#status' },
      ]}
      end={
        <>
          <IconButton icon="bell" label="Notifications" />
          {ACCOUNT}
        </>
      }
    />
  ) : (
    <TopBar brand="example-org" links={[{ label: 'Recipes', href: '#recipes' }]} end={ACCOUNT} />
  );
  return (
    <AppShell topBar={topBar} sidebar={current ? <Sidebar groups={groups} /> : undefined}>
      <Page width={width} foot={foot} footStart={footStart}>
        {children}
      </Page>
    </AppShell>
  );
}
