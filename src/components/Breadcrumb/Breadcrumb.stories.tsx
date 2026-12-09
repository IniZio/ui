import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Breadcrumb } from './Breadcrumb';

const TRAILS = [
  {
    name: 'top level page',
    label: 'Breadcrumb, top level page',
    items: [],
    current: 'Overview',
  },
  {
    name: 'one ancestor',
    label: 'Breadcrumb, one ancestor',
    items: [
      {
        label: 'Projects',
        href: '/projects',
      },
    ],
    current: 'Atlas',
  },
  {
    name: 'deep trail',
    label: 'Breadcrumb, deep trail',
    items: [
      {
        label: 'Acme',
        href: '/acme',
      },
      {
        label: 'Reviews',
        href: '/acme/reviews',
      },
      {
        label: 'Open',
        href: '/acme/reviews/open',
      },
    ],
    current: 'Review 482',
  },
  {
    name: 'long labels',
    label: 'Breadcrumb, long labels',
    items: [
      {
        label: 'Platform engineering',
        href: '/platform',
      },
      {
        label: 'Billing and invoicing service',
        href: '/platform/billing',
      },
    ],
    current:
      'Move the nightly invoice export to incremental streaming with checkpoints, replay and a dead letter queue',
  },
] as const;

const meta = {
  title: 'Base Components/Navigation/Breadcrumb',
  component: Breadcrumb,
  args: {
    items: [
      { label: 'Acme', href: '/acme' },
      { label: 'Reviews', href: '/acme/reviews' },
    ],
    current: 'Review 482',
  },
  argTypes: {
    items: { description: 'Ancestors from the root down. Each has a label and an href.' },
    current: { control: 'text', description: 'Label of the current page. Text, never a link.' },
    renderLink: {
      control: false,
      description:
        'Renders an ancestor as the product router link. It receives href, className and the label.',
    },
  },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  decorators: [
    (Story) => (
      <div className="specimen-well specimen-foot">
        <Story />
      </div>
    ),
  ],
};

/** A top level page, one ancestor, a deep trail and a trail whose labels are cut. Links take the browser's hover and focus. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-columns="2">
      {TRAILS.flatMap((trail) => [
        <span key={`${trail.name}-name`}>{trail.name}</span>,
        <span key={trail.name} className="specimen-well specimen-foot">
          <Breadcrumb
            {...args}
            aria-label={trail.label}
            items={trail.items}
            current={trail.current}
          />
        </span>,
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};
