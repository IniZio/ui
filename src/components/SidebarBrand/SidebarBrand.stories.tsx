import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Sidebar } from '../Sidebar';
import { WorkspaceSwitcher } from '../WorkspaceSwitcher';
import { SidebarBrand } from './SidebarBrand';

const MARK = (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <rect width="18" height="18" fill="currentColor" />
  </svg>
);
const SWITCHER = <WorkspaceSwitcher name="Northwind" />;

const meta = {
  title: 'Base Components/Navigation/SidebarBrand',
  component: SidebarBrand,
  args: { mark: MARK, name: 'artifacts', href: '/', end: SWITCHER },
  argTypes: {
    name: { control: 'text' },
    href: { control: 'text' },
    mark: { control: false },
    end: { control: false },
  },
} satisfies Meta<typeof SidebarBrand>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** The name alone, as a link, with a switcher at the end, and in the head of the 56px rail, where only the mark shows. A brand row has no hover or focus state of its own. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="2">
      <span>name</span>
      <SidebarBrand mark={MARK} name="artifacts" />
      <span>link</span>
      <SidebarBrand mark={MARK} name="artifacts" href="/" />
      <span>with end</span>
      <SidebarBrand mark={MARK} name="artifacts" href="/" end={SWITCHER} />
      <span>rail</span>
      <Sidebar
        label="Rail"
        rail
        groups={[]}
        head={<SidebarBrand mark={MARK} name="artifacts" href="/" end={SWITCHER} />}
      />
    </div>
  ),
  parameters: { controls: { disable: true } },
};
