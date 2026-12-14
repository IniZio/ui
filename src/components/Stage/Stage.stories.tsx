import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Text } from '../Text';
import { Textarea } from '../Textarea';
import { Stage, StageSheet } from './Stage';

const MEASURES = ['page', 'fill'] as const;

const meta = {
  title: 'Base Components/Navigation/Stage',
  component: Stage,
  args: {
    measure: 'page',
    children: (
      <StageSheet>
        <Text>A document page sits on the stage as a raised sheet.</Text>
      </StageSheet>
    ),
  },
  argTypes: {
    measure: {
      control: 'inline-radio',
      options: MEASURES,
      description: 'page centres a 760px document page; fill frames the sheets 8px in.',
    },
    children: { control: false, description: 'One or more StageSheet parts.' },
  },
} satisfies Meta<typeof Stage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** A page stage holding a document page, then a fill stage framing two sheets side by side, as a draft and its preview. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-well specimen-stage-well">
      <span>page</span>
      <Stage measure="page">
        <StageSheet>
          <Text>A document page sits on the stage as a raised sheet, 760px at most.</Text>
        </StageSheet>
      </Stage>
      <span>fill</span>
      <div className="specimen-stage-fill">
        <Stage measure="fill">
          <StageSheet>
            <Textarea bare aria-label="Source" defaultValue="Source" />
          </StageSheet>
          <StageSheet>
            <Textarea bare aria-label="Preview" defaultValue="Preview" />
          </StageSheet>
        </Stage>
      </div>
    </div>
  ),
  parameters: { controls: { disable: true }, layout: 'padded' },
};
