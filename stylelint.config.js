const COLOR_FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*(?!from\b)/i;
const KNOB_READ = /var\(\s*--k-/;
const BASE_UI_VARS = 'available-height|transform-origin';
const BARE_READ = new RegExp(`var\\(\\s*--(?!os-|k-|(?:${BASE_UI_VARS})\\))`);
const BARE_MESSAGE =
  'Custom properties in the package are --os-* tokens or --k-* knobs. Run node scripts/prefix-tokens.mjs.';

export default {
  extends: ['stylelint-config-recommended'],
  rules: {
    'custom-property-pattern': [
      `(?:os|k)-.+|^lightningcss-(?:light|dark)$|^(?:${BASE_UI_VARS})$`,
      { message: BARE_MESSAGE },
    ],
    'declaration-property-value-disallowed-list': [
      { '/.*/': [BARE_READ] },
      { message: BARE_MESSAGE },
    ],
  },
  overrides: [
    {
      files: ['src/components/**/*.module.css'],
      rules: {
        'color-no-hex': true,
        'color-named': 'never',
        'declaration-property-value-disallowed-list': {
          '/.*/': [COLOR_FN, KNOB_READ, BARE_READ],
        },
      },
    },
  ],
};
