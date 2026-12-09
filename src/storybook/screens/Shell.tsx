import type { ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { IconButton } from '../../components/IconButton';
import { Sidebar } from '../../components/Sidebar';
import { TopBar } from '../../components/TopBar';
import { NAV } from './data';
import './screens.css';

const ACCOUNT = <Avatar name="Priya Nair" size="sm" />;

type AppShellProps = {
  /** Label of the sidebar link for the page that is open. */
  current: string;
  children: ReactNode;
};

/** The product frame: title bar, sidebar and a scrolling page. Layout only. */
export function AppShell({ current, children }: AppShellProps) {
  const groups = NAV.map((group) => ({
    ...group,
    links: group.links.map((link) => ({ ...link, current: link.label === current })),
  }));
  return (
    <div className="scr-root">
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
      <div className="scr-app">
        <Sidebar groups={groups} />
        <main className="scr-scroll">{children}</main>
      </div>
    </div>
  );
}

type PlainShellProps = {
  /** A wide column fits a page with a card in it. The narrow one fits a prompt and its lists. */
  width?: 'narrow' | 'wide';
  children: ReactNode;
};

/** A title bar and one centred column. Layout only. */
export function PlainShell({ width = 'narrow', children }: PlainShellProps) {
  return (
    <div className="scr-root">
      <TopBar brand="example-org" links={[{ label: 'Recipes', href: '#recipes' }]} end={ACCOUNT} />
      <main className="scr-scroll">
        <div className="scr-column" data-width={width === 'wide' ? 'wide' : undefined}>
          {children}
        </div>
      </main>
    </div>
  );
}
