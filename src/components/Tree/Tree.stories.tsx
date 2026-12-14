import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Tree, type TreeNode } from './Tree';

const meta = {
  title: 'Base Components/Navigation/Tree',
  component: Tree,
  args: {
    'aria-label': 'Files',
    defaultExpanded: ['src'],
    nodes: [
      {
        value: 'src',
        label: 'src',
        glyph: 'folder',
        children: [
          { value: 'src/app.tsx', label: 'app.tsx', glyph: 'code' },
          { value: 'src/main.ts', label: 'main.ts', glyph: 'code' },
        ],
      },
      { value: 'README.md', label: 'README.md', glyph: 'file-text' },
    ],
  },
  argTypes: {
    'aria-label': { control: 'text' },
    nodes: { control: 'object' },
    expanded: { control: 'object' },
    defaultExpanded: { control: 'object' },
    selected: { control: 'text' },
  },
} satisfies Meta<typeof Tree>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

const PROJECT: TreeNode[] = [
  {
    value: 'src',
    label: 'src',
    glyph: 'folder',
    children: [
      {
        value: 'src/components',
        label: 'components',
        glyph: 'folder',
        children: [
          {
            value: 'src/components/Button.tsx',
            label: 'Button.tsx',
            glyph: 'code',
            'data-state': 'hover',
          },
          {
            value: 'src/components/Dialog.tsx',
            label: 'Dialog.tsx',
            glyph: 'code',
            'data-state': 'pressed',
          },
          {
            value: 'src/components/CustomerOnboarding.tsx',
            label: 'Customer onboarding and identity verification flow.tsx',
            glyph: 'code',
          },
        ],
      },
      { value: 'src/index.ts', label: 'index.ts', glyph: 'code', 'data-state': 'focus' },
      {
        value: 'src/styles',
        label: 'styles',
        glyph: 'folder',
        children: [{ value: 'src/styles/tokens.css', label: 'tokens.css', glyph: 'code' }],
      },
    ],
  },
  {
    value: 'public',
    label: 'public',
    glyph: 'folder',
    children: [{ value: 'public/logo.png', label: 'logo.png', glyph: 'file-image' }],
  },
  { value: 'README.md', label: 'README.md', glyph: 'file-text', 'data-state': 'selected' },
  { value: 'package.json', label: 'package.json', glyph: 'file-text', 'data-state': 'rest' },
];

/** A project's files three levels deep: open and folded folders, files with file glyphs, a row in each state (rest, hover, pressed, focus and selected), and a name too long for the row, cut with an ellipsis. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-row-narrow">
      <Tree
        {...args}
        aria-label="Project files"
        nodes={PROJECT}
        defaultExpanded={['src', 'src/components']}
        selected="README.md"
      />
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
