import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { PageHead } from '../PageHead';
import { Text } from '../Text';
import { Page } from './Page';

const WIDTHS = ['narrow', 'default', 'wide'] as const;

const body = (
  <>
    <PageHead
      title="Project settings"
      description="One column with one padding. Its children are spaced by 20px."
    />
    <Text as="p">Name, slug and default branch.</Text>
  </>
);

const meta = {
  title: 'Base Components/Navigation/Page',
  component: Page,
  args: { width: 'default', children: body },
  argTypes: {
    width: { control: 'inline-radio', options: WIDTHS },
    foot: { control: false },
    footStart: { control: false },
    children: { control: false },
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with the width via controls. */
export const Default: Story = {};

/** Each width, then a flush page with no padding above its content, then a page with the bar that sticks to the bottom. A page has no hover or focus state. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-pages">
      {WIDTHS.flatMap((width) => [
        <span key={`${width}-name`}>{width}</span>,
        <Page key={width} width={width} className="specimen-page">
          {body}
        </Page>,
      ])}
      <span>flush</span>
      <Page width="default" flush className="specimen-page">
        {body}
      </Page>
      <span>with a foot</span>
      <Page
        width="default"
        className="specimen-page"
        footStart={<Button variant="danger">Delete project</Button>}
        foot={
          <>
            <Button>Cancel</Button>
            <Button variant="primary">Save changes</Button>
          </>
        }
      >
        {body}
      </Page>
    </div>
  ),
  parameters: { controls: { disable: true } },
};
