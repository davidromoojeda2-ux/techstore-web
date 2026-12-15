// Solo tokens v2 (RNF-23): ni colores, ni letras, ni espaciados literales fuera de libs/ui/src/tokens.
// Cada regla tiene su ejemplo en tools/lint/reglas.test.mjs.
const LITERAL = /\d(px|r?em|ch|ex|pt|v[hwib]|vmin|vmax|%)/;
const VARIABLE_SASS = /\$/;
const SOLO_TOKENS = [LITERAL, VARIABLE_SASS];
const TOKEN = /^var\(--[\w-]+\)$/;

module.exports = {
  extends: 'stylelint-config-standard-scss',
  plugins: ['./tools/lint/sin-material.mjs'],
  ignoreFiles: ['dist/**', 'coverage/**', 'node_modules/**'],
  rules: {
    'techstore/sin-material': true,
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': [/^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)$/],
    'property-disallowed-list': [/^--(?!mat-)/],
    'declaration-property-value-disallowed-list': {
      '/^(margin|padding|inset)/': SOLO_TOKENS,
      '/gap$/': SOLO_TOKENS,
      '/radius$/': SOLO_TOKENS,
      '/^(font-size|line-height|letter-spacing)$/': SOLO_TOKENS,
    },
    'declaration-property-value-allowed-list': {
      '/^(font|font-family|font-weight)$/': [TOKEN, 'inherit'],
    },
  },
  overrides: [
    { files: ['libs/ui/**/*.scss'], rules: { 'techstore/sin-material': null } },
    {
      files: ['libs/ui/src/tokens/**/*.scss'],
      rules: {
        'color-no-hex': null,
        'function-disallowed-list': null,
        'property-disallowed-list': null,
        'declaration-property-value-allowed-list': null,
      },
    },
  ],
};
