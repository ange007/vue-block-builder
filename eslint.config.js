// Code-quality rules only. Formatting (indentation, quotes, semicolons, wrapping, attribute layout)
// belongs to Prettier (.prettierrc.json); `eslint-config-prettier` comes after the presets and turns the
// conflicting stylistic rules off. Do not re-add stylistic rules: they would fight `npm run format`.
import globals from 'globals';
import vue from 'eslint-plugin-vue';
import vueParser from 'vue-eslint-parser';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import prettierConfig from 'eslint-config-prettier';

// Only flat-shaped presets are spread; a legacy eslintrc-shaped export would be mis-wired into the array.
const tsRecommended = Array.isArray(tsPlugin.configs?.recommended) ? tsPlugin.configs.recommended : [];
const vueRecommended = Array.isArray(vue.configs?.['flat/recommended']) ? vue.configs['flat/recommended'] : [];

const SIZE_BUDGETS = {
  'max-lines': ['error', 500],
  'max-lines-per-function': ['error', 80],
  'max-depth': ['error', 3],
  'max-params': ['error', 4],
  complexity: ['error', 15]
};

const RULES = {
  // Readability rules Prettier does not cover
  curly: ['error', 'all'],
  'padding-line-between-statements': [
    'error',
    { blankLine: 'always', prev: '*', next: 'return' },
    { blankLine: 'always', prev: ['const', 'let', 'var'], next: '*' },
    { blankLine: 'any', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },
    { blankLine: 'always', prev: 'block-like', next: '*' }
  ],

  // Semantic
  eqeqeq: ['error', 'always', { null: 'ignore' }],
  'prefer-const': 'error',
  'no-var': 'error',

  // Vue + TS
  'vue/multi-word-component-names': 'off',
  '@typescript-eslint/no-explicit-any': 'warn',
  '@typescript-eslint/explicit-module-boundary-types': 'warn',
  '@typescript-eslint/ban-types': [
    'error',
    {
      types: {
        object: { message: 'Use Record<string, unknown> instead' },
        Function: { message: 'Use a specific function type instead' }
      }
    }
  ],
  '@typescript-eslint/no-inferrable-types': 'error',
  '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  '@typescript-eslint/no-non-null-assertion': 'warn',
  '@typescript-eslint/ban-ts-comment': 'error',
  'vue/order-in-components': 'warn',
  // Options API is the base; no <script setup> (see "Code conventions" in CONTRIBUTING.md).
  'vue/component-api-style': ['error', ['options', 'composition']],
  'vue/component-name-in-template-casing': ['error', 'kebab-case']
};

const LAYER_MESSAGE =
  'core and render code must not depend on the editor store, editor components or views (see docs/page-builder/architecture.md, Layers).';

const LAYER_RESTRICTION = {
  patterns: [
    { group: ['**/store', '**/store/**'], message: LAYER_MESSAGE },
    { group: ['**/editor', '**/editor/**'], message: LAYER_MESSAGE },
    { group: ['**/views', '**/views/**'], message: LAYER_MESSAGE }
  ]
};

const OVERRIDES = [
  {
    files: ['src/__tests__/**/*.ts', 'src/views/Editor.vue'],
    rules: { '@typescript-eslint/no-empty-function': 'off' }
  },
  {
    // A `describe` callback is a list of cases, not logic: size budgets would only force artificial splits.
    files: ['src/**/*.spec.ts', 'src/__tests__/**/*.ts'],
    rules: Object.fromEntries(Object.keys(SIZE_BUDGETS).map(rule => [rule, 'off']))
  },
  {
    // The renderer is SSR-safe and editor-free: core and render code must not reach the editor layer.
    files: [
      'src/core/**/*.ts',
      'src/composables/useBlock.ts',
      'src/core/**/*.vue',
      'src/**/render/**/*.ts',
      'src/**/render/**/*.vue'
    ],
    rules: { 'no-restricted-imports': ['error', LAYER_RESTRICTION] }
  },
  {
    files: ['src/blocks/render/bootstrap/PriceCard.vue', 'src/blocks/render/tailwind/PriceCard.vue'],
    rules: { 'vue/no-use-v-if-with-v-for': 'off' }
  }
];

export default [
  { ignores: ['dist/', 'node_modules/', 'coverage/', 'src/**/*.d.ts'] },
  ...vueRecommended,
  ...tsRecommended,
  prettierConfig,
  {
    files: ['src/**/*.js', 'src/**/*.ts', 'src/**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser, ecmaVersion: 2020, sourceType: 'module' },
      globals: { ...globals.browser, ...globals.node }
    },
    plugins: { vue, '@typescript-eslint': tsPlugin },
    rules: { ...RULES, ...SIZE_BUDGETS }
  },
  ...OVERRIDES
];
