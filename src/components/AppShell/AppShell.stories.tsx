import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import '../../storybook/specimen.css';
import { Avatar } from '../Avatar';
import { Breadcrumb } from '../Breadcrumb';
import { Sidebar } from '../Sidebar';
import { TopBar } from '../TopBar';
import { AppShell, AppShellToggle, type AppShellNavChange } from './AppShell';

const topBar = (
  <TopBar
    brand="example-org"
    links={[
      { label: 'Docs', href: '#docs' },
      { label: 'Status', href: '#status' },
    ]}
    end={<Avatar name="Priya Nair" size="sm" />}
  />
);

const sidebar = (
  <Sidebar
    groups={[
      {
        links: [
          { label: 'Runs', href: '#runs', icon: 'play', current: true },
          { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
        ],
      },
      {
        label: 'Workspace',
        links: [
          { label: 'Members', href: '#members', icon: 'users' },
          { label: 'Settings', href: '#settings', icon: 'settings' },
        ],
      },
    ]}
  />
);

const lines = Array.from(
  { length: 24 },
  (_, i) => `Line ${i + 1} of a page that is taller than the frame.`,
);

const header = (
  <TopBar
    variant="pane"
    start={
      <>
        <AppShellToggle />
        <Breadcrumb items={[{ label: 'Workspace', href: '#workspace' }]} current="Runs" />
      </>
    }
  />
);

const page = (
  <div className="specimen-text-block">
    <p>
      <a href="#top">Back to top</a>
    </p>
    {lines.map((line) => (
      <p key={line}>{line}</p>
    ))}
  </div>
);

const barSidebar = (
  <Sidebar
    label="Tabs"
    groups={[
      {
        links: [
          { label: 'Home', href: '#home', icon: 'message-square-plus', current: true },
          { label: 'Tasks', href: '#tasks', icon: 'list', count: 12 },
          { label: 'Inbox', href: '#inbox', icon: 'inbox', count: 3, unread: true },
          { label: 'Saved', href: '#saved', icon: 'history' },
          { label: 'Machines', href: '#machines', icon: 'layers' },
        ],
      },
      {
        label: 'Account',
        links: [{ label: 'Profile', href: '#profile', icon: 'settings' }],
      },
    ]}
  />
);

const meta = {
  title: 'Base Components/Navigation/AppShell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
  args: {
    topBar,
    sidebar,
    children: (
      <>
        {header}
        {page}
      </>
    ),
    className: 'specimen-app',
  },
  argTypes: {
    topBar: { control: false },
    sidebar: { control: false },
    children: { control: false },
    className: { control: 'text', description: 'Class names added to the root element.' },
    phoneNav: { control: 'inline-radio', options: ['drawer', 'bar'] },
  },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The frame at a fixed height, so its main region scrolls. */
export const Default: Story = {};

const WIDE = '(width >= 1024px)';

function ProjectsFrame() {
  const [navOpen, setNavOpen] = useState(false);
  const remembered = useRef<boolean>(undefined);
  const change = (open: boolean, { reason }: AppShellNavChange) => {
    const wide = matchMedia(WIDE).matches;
    if (reason === 'press' && wide) remembered.current = open;
    setNavOpen(reason === 'width' && wide ? (remembered.current ?? open) : open);
  };
  return (
    <AppShell
      className="specimen-app"
      topBar={topBar}
      navOpen={navOpen}
      onNavOpenChange={change}
      sidebar={
        <Sidebar
          id="app-shell-nav"
          groups={[
            {
              links: [
                {
                  label: 'Projects',
                  icon: 'folder',
                  onClick: () => change(true, { reason: 'press' }),
                  'aria-expanded': navOpen,
                  'aria-controls': 'app-shell-nav',
                },
                { label: 'Runs', href: '#runs', icon: 'play', current: true },
                { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
              ],
            },
          ]}
        />
      }
    >
      {header}
      {page}
    </AppShell>
  );
}

/** A fixed "Projects" row in the sidebar opens the navigation through the shell's navOpen state: on the rail at 1024px and wider it unfolds the sidebar, narrower it opens the drawer. The toggle flips the same state. The frame remembers the fold: it keeps navOpen from a "press" at 1024px and wider, and answers a "width" call there with it, so crossing 1024px and back keeps the fold the person chose. A product keeps it in session storage to survive reloads. */
export const ProjectsOpensNav: Story = {
  render: () => <ProjectsFrame />,
  parameters: { controls: { disable: true } },
};

/** With phoneNav "bar" the frame looks the same from 640px wide. On a phone the first group of the sidebar becomes a bottom tab bar of up to 5 glyph links, with the current link and an unread count marked, and no drawer. The head, the foot and the other groups are not shown there. Use a phone-width viewport to see it. */
export const PhoneBar: Story = {
  args: { phoneNav: 'bar', topBar: undefined, sidebar: barSidebar },
};

/** The frame with a top bar, a sidebar and a main region that scrolls, under the pane's header bar with its sidebar toggle. The top bar and sidebar stay put. Below 1024px wide the toggle opens the sidebar as a drawer. Leave the sidebar out for a page with none. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-apps">
      <AppShell {...args} />
    </div>
  ),
  parameters: { controls: { disable: true } },
};
