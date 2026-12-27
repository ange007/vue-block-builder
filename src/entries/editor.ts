/**
 * `vue-block-builder/editor` - the editor component alone (it registers the built-in blocks and
 * the default adapter itself, through `usePageBuilderRoot`).
 */
export { default } from '../views/Editor.vue';

// The page checks as a plain function, so a host can run them where it publishes (docs/page-builder/host-api.md).
export { checkPage } from '../core/pageChecks';
export type { PageCheckIssue, PageCheckCode, PageCheckSeverity, CheckPageOptions } from '../core/pageChecks';
// The colour roles of a palette as resolved, for `checkPage({ brandRoles })` and a host's own CSS (docs/page-builder/theming.md).
export { resolveBrandRoles, BRAND_ROLE_NAMES } from '../utils/brandRoles';
export type { BrandRole, BrandRoles } from '../utils/brandRoles';

// Page templates: the built-in ones as data, so a host can list, extend or filter them (host-api.md, "Page templates").
export { getBuiltInTemplates } from '../utils/pageTemplates';
export type {
  PageTemplate,
  GlobalSectionMap,
  GlobalSectionListItem,
  SaveGlobalSectionFn
} from '../utils/globalSections';
