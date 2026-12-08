const COLOR_FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*(?!from\b)/i;
const KNOB_READ = /var\(\s*--k-/;

export default {
  extends: ['stylelint-config-recommended'],
  overrides: [
    {
      files: ['src/components/**/*.module.css'],
      rules: {
        'color-no-hex': true,
        'color-named': 'never',
        'declaration-property-value-disallowed-list': {
          '/.*/': [COLOR_FN, KNOB_READ],
        },
      },
    },
  ],
};
