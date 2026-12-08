import js from '@eslint/js';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';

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
);
