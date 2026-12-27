import type { TTranslateFn } from './composables/usePageBuilderI18n';
import type { usePageBuilderStore } from './store/usePageBuilderStore';

// Editor components read `this.pageBuilderStore` (from `...mapStores(usePageBuilderStore)`)
// and `this.$t` (host-app-injected vue-i18n global, optional — page-builder ships its own
// `usePageBuilderI18n` fallback for hosts without vue-i18n) directly in templates and Options
// API methods. `usePageBuilderStore` itself is typed `any` (large store, not yet strict-typed),
// so Pinia's `mapStores` type inference can't synthesize the `pageBuilderStore` computed
// property — augment ComponentCustomProperties so every editor SFC sees both without repeating
// per-file `(this as any)` casts.
declare module 'vue' {
  interface ComponentCustomProperties {
    pageBuilderStore: ReturnType<typeof usePageBuilderStore>;
    $t?: TTranslateFn;
  }
}

export {};
