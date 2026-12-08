import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { EmptyState } from './EmptyState';

const TEXT = 'Artifacts appear here when a run uploads them.';

const upload = (
  <Button>
    <Icon name="upload" />
    Upload
  </Button>
);

const meta = {
  title: 'Base Components/Feedback/EmptyState',
  component: EmptyState,
  args: { title: 'No artifacts yet', text: TEXT, action: upload, glyph: 'box', headingLevel: 3 },
  argTypes: {
    title: { control: 'text' },
    text: { control: 'text' },
    action: { control: false },
    glyph: { control: 'select', options: ['box', 'funnel', 'bell', 'upload', 'search'] },
    headingLevel: { control: 'inline-radio', options: [1, 2, 3, 4] },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** The title with a sentence and an action, with a sentence, and alone, plus a second glyph and a glyph passed as a node. An empty state has no interactive states of its own. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-surfaces">
      <span>title · text · action</span>
      <EmptyState title="No artifacts yet" text={TEXT} action={upload} />
      <span>title · text</span>
      <EmptyState title="No artifacts yet" text={TEXT} />
      <span>title</span>
      <EmptyState title="No artifacts yet" />
      <span>other glyph</span>
      <EmptyState
        glyph="funnel"
        title="No runs match"
        text="Change the status or clear the search to see more."
        action={<Button>Clear filters</Button>}
      />
      <span>glyph as node</span>
      <EmptyState glyph={<Icon name="search" />} title="No results" />
    </div>
  ),
  parameters: { controls: { disable: true } },
};
