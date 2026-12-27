<template>
  <!--
    The renderer sets `data-pb-appearance` (the library's own light/dark hook for preset/block CSS) from the active
    profile's appearance; a host app only toggles its own `.dark-layout` class. Mirrors CanvasFrame.vue.
  -->
  <div class="pb-render pb-frame" :dir="direction" :data-pb-appearance="appearance" :style="brandStyle">
    <!-- Through ChildRender, not <component :is="section.getRenderTemplate()">: inject() reads the
         PARENT's provides, so only a child of this component sees the adapter provided below. -->
    <child-render v-for="section in builder.list()" :key="section.getIndex()" :element="section" />
    <!-- After the sections: on the server it waits for their rows, then draws the page's JSON-LD. -->
    <pb-structured-data />
  </div>
</template>

<script lang="ts">
import { defineComponent, provide, onMounted, onBeforeUnmount, watch, computed, type PropType } from 'vue';
import { getActivePinia } from 'pinia';
import { pageBuilderRootProps, usePageBuilderRoot } from '../composables/usePageBuilderRoot';
import { useAnimationObserver } from '../composables/useAnimationObserver';
import { useCustomJsRunner } from '../composables/useCustomJsRunner';
import { useProfileTrigger } from '../composables/useProfileTrigger';
import { applyProfilesFromBrand } from '../composables/useProfileData';
import { brandKitCssVars } from '../store/profiles';
import { brandRoleCssVars } from '../utils/brandRoles';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import ChildRender from '../components/ChildRender.vue';
import PbStructuredData from '../components/PbStructuredData';
import {
  announceStructuredData,
  createStructuredDataCollector,
  STRUCTURED_DATA_KEY
} from '../composables/useStructuredData';
import type { UIAdapter } from '../adapters/base/UIAdapter';
import { PB_ADAPTER_KEY } from '../adapters/base/UIAdapter';
import { DEFAULT_RENDER_ADAPTER, resolveRenderAdapter } from '../adapters/render-adapter';
import { renderIntegrationProps, provideRenderIntegrations } from '../composables/useIntegrations';
import { providePriorityImages } from '../utils/imagePriority';
import { useRenderDirection } from '../composables/useRenderDirection';
import {
  announceGlobalStructuredData,
  globalSectionsProps,
  provideGlobalSections
} from '../composables/useGlobalSections';

// The brand kit as inline custom properties on the root: the server's markup then already has the brand's
// fonts, colours and radius (the <html> variables exist only in a browser), and the first client render
// computes the same value, so hydration agrees. Nothing without profiles: the base appearance then.
const useBrandStyle = () =>
  computed(() => {
    if (!getActivePinia()) {
      return undefined;
    }

    const store = usePageBuilderStore();

    // Without profiles only the role tokens: a colour field that picked a role (`var(--pb-role-surface)`) still
    // resolves, and nothing a page used to look like changes (no `--pb-brand-*`, no public `--pb-color-*`).
    return store.profiles?.length
      ? brandKitCssVars(store.brandKit, store.getActiveProfileAppearance())
      : brandRoleCssVars(store.brandKit);
  });

export default defineComponent({
  name: 'PageBuilderRender',

  components: { ChildRender, PbStructuredData },

  props: {
    ...pageBuilderRootProps,
    ...renderIntegrationProps,
    ...globalSectionsProps,

    id: {
      type: [String, Number]
    },
    /**
     * What draws the page. Default `'native'`: plain HTML/CSS templates, no UI framework. `'bootstrap-vue3'` opts into
     * the Bootstrap look (the host loads Bootstrap CSS and registers bootstrap-vue-next), `'tailwind-vue3'` into the
     * Tailwind one (`tw-` prefix); an adapter object is used as given. Scoped to this renderer's subtree: the global
     * `setAdapter()` selection the editor uses is untouched.
     */
    adapter: {
      type: [String, Object] as PropType<string | UIAdapter>,
      default: DEFAULT_RENDER_ADAPTER
    },
    /** Opt-in: evaluate the user JS in `data.custom.js` per element (scoped to its DOM node). Default false: schema-only. */
    allowCustomJs: {
      type: Boolean,
      default: false
    },

    /**
     * Opt-in flag: when true, the `raw` element renders its content as given, unsanitised
     * (a trusted editor who needs an iframe, a script-free embed, custom markup). Default
     * false - the content is sanitised like every other rich-text field (see core/sanitize).
     */
    allowRawHtml: {
      type: Boolean,
      default: false
    },
    /** Data Source wiring, as in Index.vue: serves live-data sections on the public site and under SSR. */
    dataSourceHeaders: {
      type: Object,
      default: () => ({})
    },
    dataSourceRequestFn: {
      type: Function,
      default: null
    },
    /**
     * The reading direction of the page, set as `dir` on the root: `'ltr'`, `'rtl'` or `'auto'`. Without it the
     * direction follows the page language (the host i18n's locale, else <html lang>): ar, he, fa and ur read right to
     * left, every other language left to right (no attribute: the host's own direction is inherited). The host
     * overrides it when its own rule differs.
     */
    dir: {
      type: String as PropType<'ltr' | 'rtl' | 'auto'>,
      default: null
    },
    /** The page's global settings brand object (`settings.brand`), as authored by the editor's Profiles tab. Optional: without it the base appearance renders. */
    brand: {
      type: Object,
      default: () => ({})
    }
  },

  setup(props) {
    const root = usePageBuilderRoot(props);

    // Resolved once per setup(): the adapter is injected as a plain object (useUIAdapter() reads it
    // that way), so a host that switches adapters remounts the renderer (`:key`).
    provide(PB_ADAPTER_KEY, resolveRenderAdapter((props as any).adapter));
    provide('pb-allow-custom-js', !!(props as any).allowCustomJs);
    provide('pb-allow-raw-html', !!(props as any).allowRawHtml);
    provide('pb-data-source-headers', (props as any).dataSourceHeaders);
    provide('pb-data-source-request-fn', (props as any).dataSourceRequestFn);
    provideRenderIntegrations(props as any);
    provideGlobalSections(props as any);
    providePriorityImages(() => root.builder?.list?.() ?? []);
    // One collector per rendered page; the sections that opted in are announced now because their lazy
    // templates set up later than the end of the page, which the script waits for on the server.
    const structuredData = createStructuredDataCollector();

    provide(STRUCTURED_DATA_KEY, structuredData);
    announceStructuredData(structuredData, root.builder?.list?.() ?? []);
    announceGlobalStructuredData(structuredData, root.builder?.list?.() ?? [], (props as any).globalSections ?? {});
    useAnimationObserver();
    // .list() returns a real Array (walk() guards with Array.isArray); .items() returns the SchemaElementList
    // wrapper, which fails that guard.
    useCustomJsRunner(() => root.builder?.list?.() ?? []);

    // Semantic light/dark for the library's own preset/block CSS, from the active profile (kept in sync with the
    // host's dark-mode class by useProfileTrigger). Falls back to 'light' without Pinia.
    const appearance = computed(() => {
      if (!getActivePinia()) {
        return 'light';
      }

      return usePageBuilderStore().getActiveProfileAppearance();
    });

    // Triggers run in the renderer only: in the editor the toolbar drives activeProfileId and a watcher would fight it.
    if (getActivePinia()) {
      const store = usePageBuilderStore();

      // Profiles must load before useProfileTrigger() starts: it reads store.profiles once, synchronously, to know
      // which targets to observe.
      applyProfilesFromBrand(store, (props as any).brand);
      let trigger: ReturnType<typeof useProfileTrigger> | null = null;

      // After mount, not in setup(): the server renders the default profile, and Vue never repairs an attribute
      // (inline style, data-pb-appearance) that differs on the first client render, so a profile resolved during
      // hydration would leave the default one on the page for good.
      onMounted(() => {
        trigger = useProfileTrigger();
      });

      // A route-reused component (SPA nav between pages on the same route record) does not remount: `brand` changes
      // via prop update. Re-load profiles and restart the trigger watcher, whose observers target the previous page's list.
      watch(
        () => (props as any).brand,
        (next: unknown) => {
          store.setProfiles([]);
          applyProfilesFromBrand(store, next);
          trigger?.stop();
          trigger = useProfileTrigger();
          trigger.refresh();
        }
      );

      onBeforeUnmount(() => trigger?.stop());
    }

    return { ...root, appearance, brandStyle: useBrandStyle(), direction: useRenderDirection(props) };
  }
});
</script>

<style lang="scss">
@import '../style/render';
</style>
