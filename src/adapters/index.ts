export type {
  UIAdapter,
  AdapterFactory,
  UIAdapterComponents,
  UIAdapterTemplates,
  TemplateFn,
  TemplateEntry
} from './base/UIAdapter';
export type {
  PbModalContract,
  PbModalProps,
  PbModalEmits,
  PbOverlayA11y,
  PbSidebarContract,
  PbSidebarProps,
  PbSidebarEmits,
  PbIconContract,
  PbIconProps,
  PbAdapterSupport
} from './base/UIAdapter';
export { PB_ADAPTER_KEY, createEmptyTemplates } from './base/UIAdapter';
export { createBootstrapVue3Adapter } from './vue3/bootstrap-vue3';
export { createNativeAdapter } from './base/native';
