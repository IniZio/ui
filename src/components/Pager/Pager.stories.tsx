import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Pager } from './Pager';

const PAGES = [
  { name: 'first page', label: '1-6 of 24', hasPrevious: false, hasNext: true },
  { name: 'middle page', label: '7-12 of 24', hasPrevious: true, hasNext: true },
  { name: 'last page', label: '19-24 of 24', hasPrevious: true, hasNext: false },
  { name: 'only page', label: '1-4 of 4', hasPrevious: false, hasNext: false },
] as const;

const meta = {
  title: 'Base Components/Navigation/Pager',
  component: Pager,
  args: { label: '7-12 of 24', hasPrevious: true, hasNext: true },
  argTypes: {
    label: { control: 'text' },
    hasPrevious: { control: 'boolean' },
    hasNext: { control: 'boolean' },
    onPrevious: { action: 'previous' },
    onNext: { action: 'next' },
  },
} satisfies Meta<typeof Pager>;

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

/** The first, a middle, the last and the only page, so each disabled button shows. Button states are covered by Button. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-columns="2">
      {PAGES.flatMap((page) => [
        <span key={`${page.name}-name`}>{page.name}</span>,
        <span key={page.name} className="specimen-well specimen-foot">
          <Pager
            {...args}
            aria-label={`Pagination, ${page.name}`}
            label={page.label}
            hasPrevious={page.hasPrevious}
            hasNext={page.hasNext}
          />
        </span>,
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};
