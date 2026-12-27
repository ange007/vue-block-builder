export { default as PageBuilder } from './Index.vue';
export { default as PageBuilderEditor } from './views/Editor.vue';
export { default as PageBuilderRenderer } from './views/Render.vue';

export type { UIAdapter, UIAdapterTemplates, TemplateFn, TemplateEntry } from './adapters/base/UIAdapter';
export { createBootstrapVue3Adapter, createNativeAdapter, PB_ADAPTER_KEY } from './adapters';
export { createTailwindVue3Adapter } from './adapters/vue3/tailwind-vue3';

import { ensureDefaultAdapter } from './adapters/registry';

// Side-effect imports: built-in element/section/block classes self-register with PluginRegistry
// at module load. Required so host apps that import only `PageBuilder` get the full catalog
// (otherwise schema parsing fails — `addByName('section')` returns undefined).
import './elements';
import './sections';
import './blocks';

// The default adapter (see `resolveDefaultAdapter()`), registered and selected
// unless the host has already chosen one.
ensureDefaultAdapter();

export type { PBPlugin, TRegistrableBlock, TBlockCategory } from './core/PluginRegistry';
export {
  registerPlugin,
  getRegisteredBlock,
  getRegisteredBlocks,
  listByCategory,
  clearRegistry
} from './core/PluginRegistry';

export { usePageBuilderI18n, PB_I18N_KEY } from './composables/usePageBuilderI18n';
export type { TTranslateFn } from './composables/usePageBuilderI18n';
export { useUIAdapter } from './composables/useUIAdapter';
export { pageSettingsPresets, defaultPageSettings } from './editor/pageSettings';
export type { PageSettingsContext, PageSettingsSchemaFn } from './editor/pageSettings';
export { resolveRenderAdapter } from './adapters/render-adapter';
export type { RenderAdapterName } from './adapters/render-adapter';
export {
  registerAdapter,
  setAdapter,
  getAdapter,
  registerSection,
  registerBlock,
  registerElement,
  overrideTemplate
} from './adapters/registry';
// Icon picker grid + catalog — reusable outside the builder (e.g. as a shared
// EFI plugin in admin forms). BuilderIconBrowser is UI-adapter-free (just the
// grid); iconClass emits `bi bi-<name>`; ICON_GROUPS/ALL_ICONS are the curated
// bootstrap-icon catalog.
export { default as BuilderIconBrowser } from './editor-inputs/BuilderIconBrowser.vue';
export { iconClass } from './composables/useIcon';
export { ICON_GROUPS, ALL_ICONS } from './editor-inputs/iconList';
export type { IconGroup } from './editor-inputs/iconList';

export { useBlock, blockProps } from './composables/useBlock';
export { useEditBlock, editBlockProps } from './composables/useEditBlock';
export { usePageBuilderRoot, pageBuilderRootProps } from './composables/usePageBuilderRoot';

export type {
  IBaseElement,
  IBaseSchemaElement,
  TBaseElementStructure,
  IElementData,
  TElementMeta,
  IDataSourceConfig,
  IDataSourceRequest,
  TDataSourceRequestFn,
  IChildSlot,
  IFreeContentSlot,
  IStructuralChildrenConfig,
  IStructuralFlag
} from './core/interfaces';
export { default as PageBuilderCore } from './core/PageBuilder';

export { default as usePageBuilder } from './usePageBuilder';
export { resolveAllData } from './core/resolveAllData';
export type { ResolvedPageData } from './core/resolveAllData';
export { isBrowser, safeWindow, safeDocument } from './core/ssr';

// Extension API - see docs/page-builder/extending.md. `defineBlock()` is the way to add a custom
// section, block or element; the base classes are exported for hosts that need a hand-written class.
export { defineBlock } from './core/defineBlock';
export type { BlockDefinition, BlockField, BlockFieldsContext, BlockTemplates } from './core/defineBlock';
export { default as BaseSchemaElement } from './core/BaseSchemaElement';
export { default as BaseElement } from './core/BaseElement';
export { default as BaseSection } from './core/BaseSection';
export type { ISectionPreset } from './core/BaseSection';
export { registerVariants } from './core/PluginRegistry';
export type { ISectionVariant } from './core/interfaces';
export { createCatalogFilter } from './composables/useCatalog';
export type { BlockCatalogOptions, CatalogFilter } from './composables/useCatalog';

// Backend hooks - see docs/page-builder/backend-hooks.md.
export type {
  BuilderImageUploadConfig,
  BuilderImageUploadFn,
  BuilderImageUploadContext,
  BuilderImageUploadResult,
  BuilderIconConfig
} from './editor-inputs/config';
export type {
  BuilderImageBrowseFn,
  BuilderImageBrowseConfig,
  BuilderImageBrowsePage,
  BuilderImageBrowseItem,
  BuilderImageBrowseDir,
  BrowseRequestState
} from './composables/useImageBrowser';
export type { PbLink, ResolveLinksFn } from './composables/useIntegrations';
export type { IDataSourceCache } from './composables/useDataSource';
export { createMemoryDraftStorage, createLocalDraftStorage, createGuardedDraftStorage } from './core/draftStorage';
export type { DraftStorage, GuardedDraftStorage, MaybePromise } from './core/draftStorage';
export type { AutosaveConfig, SaveHandler, SavePayload } from './views/editor/save';
export { buildFormPayload, webhookSubmit, emailSubmit, submitForm } from './composables/useFormSubmit';
export type { FormSubmitFn, FormSubmitPayload, FormSubmitField } from './composables/useFormSubmit';
export { createStructuredDataCollector, richTextToPlain, serializeJsonLd } from './composables/useStructuredData';
export type { TStructuredData, TStructuredDataHook, IStructuredDataCollector } from './composables/useStructuredData';
export type { TSearchSubmitHook, ISearchSubmitContext, IInputRegistry } from './composables/useSearchForm';
export { resolveSearchUrl } from './utils/searchForm';
export type { TDataSourceFetchFn, IDataSourceFetchContext } from './core/interfaces';
export type { HostCommand, HostCommandContext } from './store/hostCommands';
export type { EditorPermissions } from './store/permissions';
export type { NodeResult, NodeInfo, InsertOptions, MoveOptions, NodeErrorCode } from './store/nodeActions';

// The saved page format - see docs/page-builder/schema-reference.md. `vue-block-builder/page.schema.json`
// is the same contract as a JSON Schema for backends in any language.
export { validatePage, buildPageJsonSchema } from './core/pageSchema';
export { checkPage } from './core/pageChecks';
export { resolveBrandRoles, BRAND_ROLE_NAMES } from './utils/brandRoles';
export type { BrandRole, BrandRoles } from './utils/brandRoles';
export { getBuiltInTemplates } from './utils/pageTemplates';
export type {
  PageTemplate,
  GlobalSectionMap,
  GlobalSectionListItem,
  SaveGlobalSectionFn
} from './utils/globalSections';
export type { PageCheckIssue, PageCheckCode, PageCheckSeverity, CheckPageOptions } from './core/pageChecks';
export type {
  PageDocument,
  PageNode,
  PageNodeData,
  PageNodeMeta,
  PageSettings,
  PageSeoSettings,
  PageBrandSettings,
  PageLocalizedText,
  PageSavePayload,
  PageValidationIssue,
  PageValidationResult,
  PageRegistry,
  ValidatePageOptions
} from './core/pageSchema';
