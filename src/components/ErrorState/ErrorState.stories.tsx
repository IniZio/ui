import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Icon } from '../Icon/Icon';
import { ErrorState } from './ErrorState';

const TEXT = 'The run list did not load. Check your connection and try again.';
const DETAIL = 'ECONNRESET at 12:03:02\nrequest id req_8f3a2c';

const meta = {
  title: 'Base Components/Feedback/ErrorState',
  component: ErrorState,
  args: {
    title: 'Could not load runs',
    text: TEXT,
    detail: DETAIL,
    retryLabel: 'Retry',
    retrying: false,
    glyph: 'status-bad',
    headingLevel: 3,
    onRetry: () => {},
  },
  argTypes: {
    title: { control: 'text' },
    text: { control: 'text' },
    detail: { control: 'text' },
    retryLabel: { control: 'text' },
    retrying: { control: 'boolean' },
    glyph: { control: 'select', options: ['status-bad', 'alert', 'status-warn', 'refresh'] },
    headingLevel: { control: 'inline-radio', options: [1, 2, 3, 4] },
    onRetry: { control: false },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** With retry and detail, with retry, while the retry runs, with detail only, the title alone, and a glyph passed as a node. An error state has no interactive states of its own. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-surfaces">
      <span>text · detail · retry</span>
      <ErrorState title="Could not load runs" text={TEXT} detail={DETAIL} onRetry={() => {}} />
      <span>text · retry</span>
      <ErrorState title="Could not load runs" text={TEXT} onRetry={() => {}} />
      <span>text · retrying</span>
      <ErrorState title="Could not load runs" text={TEXT} onRetry={() => {}} retrying />
      <span>text · detail</span>
      <ErrorState title="Could not load runs" text={TEXT} detail={DETAIL} />
      <span>title</span>
      <ErrorState title="Could not load runs" />
      <span>glyph as node</span>
      <ErrorState title="Could not load runs" glyph={<Icon name="alert" />} />
    </div>
  ),
  parameters: { controls: { disable: true } },
};
