import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Sidebar } from '../Sidebar';
import { SidebarBrand } from '../SidebarBrand';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

const STATES = ['rest', 'hover', 'pressed', 'focus'] as const;

const MARK = (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <rect width="18" height="18" fill="currentColor" />
  </svg>
);

const meta = {
  title: 'Base Components/Navigation/WorkspaceSwitcher',
  component: WorkspaceSwitcher,
  args: { name: 'Northwind' },
  argTypes: {
    name: { control: 'text', description: 'Name of the workspace that is open.' },
    initial: { control: 'text', description: 'The letter in the mark. Quiet ignores it.' },
    variant: { control: 'inline-radio', options: ['default', 'quiet'] },
  },
} satisfies Meta<typeof WorkspaceSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** The button at rest, hovered, pressed and focused, and the quiet variant in the same states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-stack">
      <div className="specimen-grid" data-columns="2">
        {STATES.flatMap((state) => [
          <span key={`${state}-name`}>{state}</span>,
          <WorkspaceSwitcher key={state} {...args} data-state={state} />,
        ])}
      </div>
      <div className="specimen-grid" data-cols="8">
        {STATES.flatMap((state) => [
          <span key={`quiet-${state}-name`}>{`quiet ${state}`}</span>,
          <WorkspaceSwitcher key={`quiet-${state}`} {...args} variant="quiet" data-state={state} />,
        ])}
      </div>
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

/** The quiet variant at the end of a SidebarBrand in a sidebar head, where a letter mark would read as a second logo. */
export const QuietBesideBrand: Story = {
  render: () => (
    <div className="specimen-sidebars">
      <Sidebar
        label="Sections"
        rail={false}
        groups={[
          {
            links: [
              { label: 'Overview', href: '#', current: true },
              { label: 'Runs', href: '#' },
              { label: 'Jobs', href: '#' },
            ],
          },
        ]}
        head={
          <SidebarBrand
            mark={MARK}
            name="artifacts"
            href="/"
            end={<WorkspaceSwitcher name="Northwind" variant="quiet" />}
          />
        }
      />
    </div>
  ),
  parameters: { controls: { disable: true } },
};
