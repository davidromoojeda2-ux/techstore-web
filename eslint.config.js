// Puertas de RNF-24 y límites por función (docs/02 §9 y §11.1).
// Cada regla tiene su ejemplo en tools/lint/reglas.test.mjs.
const eslint = require('@eslint/js');
const { defineConfig, globalIgnores } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const { default: sinTextos } = require('./tools/lint/sin-textos.mjs');

const APP = 'projects/erp-admin/src/app';
const techstore = { rules: { 'sin-textos': sinTextos } };

const SIN_MATERIAL = {
  regex: '^@angular/(material|cdk)(/|$)',
  message: 'Usa los componentes de libs/ui (ADR-020).',
};
const SOLO_CDK = {
  regex: '^@angular/material(/|$)',
  message: 'Angular Material no se usa: componentes propios y CDK (ADR-020).',
};
const SIN_API = {
  regex: '(^@techstore/|/)api-client(/|$)',
  message: 'Solo data/ usa api-client (docs/02 §9).',
};
const SIN_HTTP = {
  regex: '^@angular/common/http$',
  importNames: ['HttpClient'],
  message: 'Usa el cliente generado de api-client.',
};
const UI_SIN_DATOS = {
  regex: '^\\.\\.?/(.*/)?(data|pages)(/|$)',
  message: 'ui/ no importa data/ ni pages/: recibe todo por input().',
};
const UI_SIN_INYECTAR = {
  regex: '^@angular/core$',
  importNames: ['inject'],
  message: 'ui/ no inyecta servicios: recibe todo por input().',
};

/** Prohíbe salir de la carpeta de la función; `niveles` es la profundidad del archivo. */
const sinOtraFuncion = (niveles) => ({
  regex: `^(\\.\\./){${niveles + 1}}`,
  message: 'Una función no importa otra (docs/02 §9). Lo común va en libs/.',
});

const imports = (...patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

// ESLint reemplaza la regla completa cuando dos bloques coinciden: cada capa y
// profundidad lleva su lista entera.
const CAPAS = [
  { carpeta: '*', reglas: [SIN_API] },
  { carpeta: 'data', reglas: [] },
  { carpeta: 'ui', reglas: [SIN_API, UI_SIN_DATOS, UI_SIN_INYECTAR] },
];
const limitesPorFuncion = [
  {
    files: [`${APP}/*/*.ts`],
    rules: imports(SIN_MATERIAL, SIN_HTTP, SIN_API, sinOtraFuncion(0)),
  },
  ...CAPAS.flatMap(({ carpeta, reglas }) =>
    [1, 2, 3, 4].map((niveles) => ({
      files: [`${APP}/*/${carpeta}/${'*/'.repeat(niveles - 1)}*.ts`],
      rules: imports(SIN_MATERIAL, SIN_HTTP, ...reglas, sinOtraFuncion(niveles)),
    })),
  ),
];

const SINTAXIS = [
  {
    selector: 'ImportExpression > Literal.source[value!=/^\\.\\u002F/]',
    message: 'La carga diferida solo abre archivos de la propia carpeta.',
  },
  {
    selector: 'Literal[value=/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i]',
    message: 'Los colores salen de los tokens v2.',
  },
  {
    selector: "Decorator Property[key.name='styles']",
    message: 'Los estilos van en un archivo .scss, donde Stylelint revisa los tokens.',
  },
];
const SIN_CONSTRUCTOR = {
  selector:
    "ClassDeclaration[decorators.length>0] MethodDefinition[kind='constructor'][value.params.length>0]",
  message: 'ui/ no inyecta servicios: recibe todo por input().',
};

module.exports = defineConfig([
  globalIgnores(['dist/', '.angular/', 'coverage/', 'storybook-static/', 'libs/api-client/src/']),
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    plugins: { techstore },
    processor: angular.processInlineTemplates,
    rules: {
      complexity: ['error', 10],
      'no-restricted-syntax': ['error', ...SINTAXIS],
      'techstore/sin-textos': 'error',
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
    },
  },
  {
    files: ['projects/erp-admin/**/*.ts'],
    rules: {
      ...imports(SIN_MATERIAL, SIN_HTTP, SIN_API),
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'erp', style: 'kebab-case' },
      ],
    },
  },
  // app.config conecta api-client con la aplicación.
  { files: [`${APP}/app.config*.ts`], rules: imports(SIN_MATERIAL, SIN_HTTP) },
  ...limitesPorFuncion,
  {
    files: [`${APP}/*/ui/**/*.ts`],
    rules: { 'no-restricted-syntax': ['error', ...SINTAXIS, SIN_CONSTRUCTOR] },
  },
  { files: ['libs/**/*.ts'], rules: imports(SIN_MATERIAL, SIN_HTTP) },
  {
    files: ['libs/ui/**/*.ts'],
    rules: {
      ...imports(SOLO_CDK, SIN_HTTP, SIN_API),
      '@angular-eslint/component-selector': [
        'error',
        { type: ['element', 'attribute'], prefix: 'ts', style: 'kebab-case' },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    plugins: { techstore },
    rules: {
      'techstore/sin-textos': 'error',
      '@angular-eslint/template/cyclomatic-complexity': ['error', { maxComplexity: 10 }],
      '@angular-eslint/template/no-inline-styles': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'TextAttribute[name=/^(fill|stroke|color|stop-color)$/][value!=/^(none|currentColor|inherit|url.*|var.*)$/]',
          message: 'Los colores salen de los tokens v2.',
        },
      ],
    },
  },
  // Pruebas e historias de Storybook, con sus plantillas en línea: datos de ejemplo.
  {
    files: ['**/*.{spec,stories}.ts', '**/*.{spec,stories}.ts/*.html', '**/testing/*.ts'],
    rules: { 'techstore/sin-textos': 'off' },
  },
  // Página de arranque: el nombre de la pestaña va antes de que cargue la aplicación.
  { files: ['projects/*/src/index.html'], rules: { 'techstore/sin-textos': 'off' } },
]);
