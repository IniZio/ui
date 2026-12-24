import type { Decorator, Preview } from '@storybook/react-vite';
import '@iniz/ui/fonts.css';
import '@iniz/ui/base.css';
import '../src/styles/index.css';
import '../fixtures/themes/host.css';
import '../fixtures/themes/authgear.css';
import '../fixtures/themes/workflow.css';
import '../fixtures/themes/review.css';
import '../fixtures/themes/moor.css';
import { DocsFrame, MarkdownTable } from './docs';
import { applyLook, SCHEMES, THEMES } from './look';

const withThemeAndScheme: Decorator = (Story, { globals }) => {
  applyLook({ theme: String(globals.theme), scheme: String(globals.scheme) });
  return <Story />;
};

const preview: Preview = {
  tags: ['autodocs'],
  initialGlobals: { theme: 'default', scheme: 'light' },
  globalTypes: {
    theme: {
      description: 'Product theme from fixtures/themes',
      toolbar: { title: 'Theme', icon: 'paintbrush', items: [...THEMES], dynamicTitle: true },
    },
    scheme: {
      description: 'Colour scheme',
      toolbar: { title: 'Scheme', icon: 'mirror', items: [...SCHEMES], dynamicTitle: true },
    },
  },
  decorators: [withThemeAndScheme],
  parameters: {
    layout: 'centered',
    docs: { container: DocsFrame, components: { table: MarkdownTable } },
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: { test: 'todo' },
    options: {
      storySort: {
        order: [
          'Introduction',
          ['Overview', '*'],
          'Foundations',
          ['Colors', 'Typography', 'Spacing', 'Radius', 'Elevation', 'Motion', '*'],
          'Base Components',
          ['Forms', 'Feedback', 'Overlays', 'Navigation', 'Data Display'],
          'Screens',
        ],
      },
    },
  },
};

export default preview;
