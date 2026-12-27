/**
 * `vue-block-builder/renderer` - the render-only component for public pages.
 *
 * It registers the built-in elements, sections and blocks and the default adapter itself (through
 * `usePageBuilderRoot`), so a host imports nothing else. It does not pull the editor in: the
 * editor's code editor touches `document` at module load, which a server-side render cannot have.
 *
 * The named exports are what a host needs to define its own blocks for the public page without
 * importing the editor: `defineBlock` (with `blockProps`/`useBlock` for the render template and `useDataSource`
 * for a block that declares a `dataSource`), and `registerPlugin`/`getRegisteredBlock` for a pack of classes.
 */
export { default } from '../views/Render.vue';
export { defineBlock } from '../core/defineBlock';
export type { BlockDefinition, BlockField, BlockTemplates } from '../core/defineBlock';
export { useBlock, blockProps } from '../composables/useBlock';
export { useDataSource } from '../composables/useDataSource';
export { serializeJsonLd } from '../composables/useStructuredData';
export type { TStructuredData } from '../composables/useStructuredData';
export { registerPlugin, getRegisteredBlock } from '../core/PluginRegistry';
export type { PBPlugin } from '../core/PluginRegistry';
export type { IDataSourceConfig } from '../core/interfaces';
export type { GlobalSectionMap } from '../utils/globalSections';
