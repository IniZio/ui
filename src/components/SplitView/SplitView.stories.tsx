import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Badge } from '../Badge';
import { PageHead } from '../PageHead';
import { Stage, StageSheet } from '../Stage';
import { Text } from '../Text';
import { SplitView } from './SplitView';

const head = <PageHead title="Checkout flow regression" />;
const main = (
  <>
    <Text as="p">
      Full purchase path after the cart service split: add to cart, apply a coupon, pay with a
      stored card, receive the receipt.
    </Text>
    <Text as="p">Triggered by the merge of #3187.</Text>
  </>
);
const side = <Text as="p">Status, priority, assignee and branch.</Text>;

/** The viewer page follows the scheme of the page around it and sets its own text face and margin. */
const VIEWER =
  '<!doctype html><meta name="color-scheme" content="light dark">' +
  '<style>body{margin:0;padding:16px;font:13px/20px Inter,system-ui,sans-serif}p{margin:0}</style>' +
  '<p>A viewer fills the main region.</p>';

const meta = {
  title: 'Base Components/Navigation/SplitView',
  component: SplitView,
  args: { head, main, side, mainLabel: 'Overview', sideLabel: 'Properties' },
  argTypes: {
    head: { control: false },
    main: { control: false },
    side: { control: false },
    mainLabel: { control: 'text' },
    sideLabel: { control: 'text' },
    tabsLabel: { control: 'text' },
    fill: { control: 'boolean' },
    resizable: { control: 'boolean' },
    minSideWidth: { control: 'number' },
    maxSideWidth: { control: 'number' },
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SplitView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

const summary = (
  <>
    <Badge tone="info" glyph="status-info">
      Running
    </Badge>
    <Badge glyph="git-branch">main</Badge>
  </>
);

/** A main region that fills the view, as an iframe viewer does, with a handle on the hairline: drag it, move it with the arrow keys, press Home or End, or double-click to put the pane back. */
export const FillResizable: Story = {
  args: {
    head: undefined,
    main: <iframe title="Viewer" style={{ border: 0 }} srcDoc={VIEWER} />,
    fill: true,
    resizable: true,
  },
  decorators: [
    (Story) => (
      <div className="specimen-split">
        <Story />
      </div>
    ),
  ],
};

/** A head, a main column and a side pane in a box the height of a short page. Below 640px wide the two are tabs. The second specimen is phone="collapse": a summary of chips sits under the head, and the pane is a block that a button opens, shut at first. The third fills its main region with no column or padding and resizes its pane from a handle on the hairline. The fourth has no side: the main region alone at full width, as a browser shows before a preview pane opens. The fifth puts a Stage in the main region: the pane lifts, casting a soft shadow onto the stage in place of the hairline, from 640px wide. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-splits">
      <div className="specimen-split">
        <SplitView head={head} main={main} side={side} sideLabel="Properties" />
      </div>
      <div className="specimen-split">
        <SplitView
          head={head}
          summary={summary}
          main={main}
          side={
            <Text as="h2" weight="strong">
              Assignee and branch
            </Text>
          }
          phone="collapse"
          sideLabel="Details"
        />
      </div>
      <div className="specimen-split">
        <SplitView
          main={<div className="specimen-split-text">{main}</div>}
          side={side}
          sideLabel="Inspector"
          fill
          resizable
        />
      </div>
      <div className="specimen-split">
        <SplitView
          main={<div className="specimen-split-text">{main}</div>}
          sideLabel="Preview"
          fill
          resizable
        />
      </div>
      <div className="specimen-split">
        <SplitView
          main={
            <Stage measure="fill">
              <StageSheet>
                <div className="specimen-split-text">{main}</div>
              </StageSheet>
            </Stage>
          }
          side={side}
          sideLabel="Comments"
          fill
          resizable
        />
      </div>
    </div>
  ),
  parameters: { controls: { disable: true } },
};
