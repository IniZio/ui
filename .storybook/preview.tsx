import type { Decorator, Preview } from '@storybook/react-vite';
import '@fontsource/bricolage-grotesque/600.css';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/500.css';
import '@fontsource/figtree/600.css';
import '@inizio/ui/fonts.css';
import '@inizio/ui/base.css';
import '../src/styles/index.css';
import '../fixtures/themes/aa.css';
import '../fixtures/themes/authgear.css';
import '../fixtures/themes/workflow.css';
import '../fixtures/themes/hr.css';
import '../fixtures/themes/moor.css';

const THEMES = ['default', 'review', 'host', 'moor', 'authgear', 'workflow'] as const;
const SCHEMES = ['light', 'dark'] as const;

const withThemeAndScheme: Decorator = (Story, context) => {
  const root = document.documentElement;
  const theme = String(context.globals.theme);
  if (theme === 'default') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
  root.setAttribute('data-scheme', String(context.globals.scheme));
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
