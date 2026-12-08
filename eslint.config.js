import js from '@eslint/js';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';

const BARE_MESSAGE =
  'Custom properties in the package are --os-* tokens or --k-* knobs. Run node scripts/prefix-tokens.mjs.';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'storybook-static',
      '.local-shots',
      '.local',
      '.worktrees',
      'gates/.out',
      'node_modules',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    plugins: { sonarjs },
    rules: { 'sonarjs/cognitive-complexity': ['error', 10] },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^--(?!os-|k-)|var[(] *--(?!os-|k-)/]',
          message: BARE_MESSAGE,
        },
        {
          selector: 'TemplateElement[value.raw=/^--(?!os-|k-)|var[(] *--(?!os-|k-)/]',
          message: BARE_MESSAGE,
        },
      ],
    },
  },
);
