import type { ThemeColorToken } from './UIAdapter';

/**
 * Bootstrap theme color tokens. BS5 exposes its theme colors as CSS custom
 * properties on `:root` (e.g. `--bs-primary`); BS4 / customised builds may
 * not, so each token also carries a `probeClass` (Bootstrap utility class
 * that BS sets the colour on regardless of var presence) the input layer
 * can fall back to when the css var is empty.
 *
 * `label` holds an i18n KEY, not resolved text — this array is a module-level
 * constant evaluated once at import time, so if it held already-translated
 * strings directly they'd freeze at whatever locale was active then and never
 * update again on a language switch. Consumers (`getColorVariants()` in
 * schema/fieldOptions.ts) resolve the key through `pbT()` at schema-build time instead.
 */
export const BOOTSTRAP_THEME_TOKENS: ThemeColorToken[] = [
  {
    name: 'primary',
    cssVar: '--bs-primary',
    probeClass: 'bg-primary',
    probeProp: 'background-color',
    label: 'page-builder.utils.color-variants.primary'
  },
  {
    name: 'secondary',
    cssVar: '--bs-secondary',
    probeClass: 'bg-secondary',
    probeProp: 'background-color',
    label: 'page-builder.utils.color-variants.secondary'
  },
  {
    name: 'success',
    cssVar: '--bs-success',
    probeClass: 'bg-success',
    probeProp: 'background-color',
    label: 'page-builder.utils.color-variants.success'
  },
  {
    name: 'danger',
    cssVar: '--bs-danger',
    probeClass: 'bg-danger',
    probeProp: 'background-color',
    label: 'page-builder.utils.color-variants.danger'
  },
  {
    name: 'warning',
    cssVar: '--bs-warning',
    probeClass: 'bg-warning',
    probeProp: 'background-color',
    label: 'page-builder.utils.color-variants.warning'
  },
  {
    name: 'info',
    cssVar: '--bs-info',
    probeClass: 'bg-info',
    probeProp: 'background-color',
    label: 'page-builder.utils.color-variants.info'
  },
  {
    name: 'light',
    cssVar: '--bs-light',
    probeClass: 'bg-light',
    probeProp: 'background-color',
    label: 'page-builder.utils.color-variants.light'
  },
  {
    name: 'dark',
    cssVar: '--bs-dark',
    probeClass: 'bg-dark',
    probeProp: 'background-color',
    label: 'page-builder.utils.color-variants.dark'
  }
];

/**
 * Tailwind theme tokens. v4 exposes `--color-*` vars; v3 does not, so we fall
 * back to a DOM probe with utility class. Adapter chooses strategy.
 *
 * `label` holds an i18n KEY — see the note on `BOOTSTRAP_THEME_TOKENS` above.
 */
export const TAILWIND_THEME_TOKENS: ThemeColorToken[] = [
  {
    name: 'primary',
    probeClass: 'tw-text-primary',
    probeProp: 'color',
    label: 'page-builder.utils.color-variants.primary'
  },
  {
    name: 'secondary',
    probeClass: 'tw-text-secondary',
    probeProp: 'color',
    label: 'page-builder.utils.color-variants.secondary'
  },
  {
    name: 'success',
    probeClass: 'tw-text-green-600',
    probeProp: 'color',
    label: 'page-builder.utils.color-variants.success'
  },
  {
    name: 'danger',
    probeClass: 'tw-text-red-600',
    probeProp: 'color',
    label: 'page-builder.utils.color-variants.danger'
  },
  {
    name: 'warning',
    probeClass: 'tw-text-yellow-500',
    probeProp: 'color',
    label: 'page-builder.utils.color-variants.warning'
  },
  { name: 'info', probeClass: 'tw-text-sky-500', probeProp: 'color', label: 'page-builder.utils.color-variants.info' },
  {
    name: 'light',
    probeClass: 'tw-text-gray-100',
    probeProp: 'color',
    label: 'page-builder.utils.color-variants.light'
  },
  { name: 'dark', probeClass: 'tw-text-gray-900', probeProp: 'color', label: 'page-builder.utils.color-variants.dark' }
];

/**
 * Native adapter tokens: the library's own `--pb-color-*` custom properties (tokens.scss). A host themes
 * the public pages by re-pointing them; no UI framework is asked for a colour.
 */
export const NATIVE_THEME_TOKENS: ThemeColorToken[] = [
  { name: 'primary', cssVar: '--pb-color-primary', label: 'page-builder.utils.color-variants.primary' },
  { name: 'secondary', cssVar: '--pb-color-secondary', label: 'page-builder.utils.color-variants.secondary' },
  { name: 'success', cssVar: '--pb-color-success', label: 'page-builder.utils.color-variants.success' },
  { name: 'danger', cssVar: '--pb-color-danger', label: 'page-builder.utils.color-variants.danger' },
  { name: 'warning', cssVar: '--pb-color-warning', label: 'page-builder.utils.color-variants.warning' },
  { name: 'info', cssVar: '--pb-color-info', label: 'page-builder.utils.color-variants.info' },
  { name: 'light', cssVar: '--pb-color-light', label: 'page-builder.utils.color-variants.light' },
  { name: 'dark', cssVar: '--pb-color-dark', label: 'page-builder.utils.color-variants.dark' }
];
