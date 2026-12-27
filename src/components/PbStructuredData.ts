import { defineComponent, h, inject, onServerPrefetch, ref, watch } from 'vue';
import { isBrowser } from '../core/ssr';
import {
  STRUCTURED_DATA_HOOK_KEY,
  STRUCTURED_DATA_KEY,
  serializeJsonLd,
  type IStructuredDataCollector,
  type TStructuredDataHook
} from '../composables/useStructuredData';

/**
 * Draws the page's one `<script type="application/ld+json">`, last in the renderer. On the server it waits for
 * every opted-in section to have its rows, so the script is in the server HTML; in the browser the script the
 * server drew is adopted by hydration (the same vnode), never added again, and later changes only rewrite it.
 */
export default defineComponent({
  name: 'PbStructuredData',
  setup() {
    const collector = inject<IStructuredDataCollector | null>(STRUCTURED_DATA_KEY, null);
    const hook = inject<TStructuredDataHook | null>(STRUCTURED_DATA_HOOK_KEY, null);
    const show = ref(false);
    const json = ref('');

    if (collector) {
      const refresh = (): void => {
        const blocks = collector.blocks();
        const hostTakesIt = typeof hook === 'function' && hook(blocks) === false;

        show.value = blocks.length > 0 && !hostTakesIt;
        json.value = show.value ? serializeJsonLd(blocks) : '';
      };

      if (isBrowser) {
        watch(collector.version, refresh, { immediate: true });
      } else {
        onServerPrefetch(async () => {
          await collector.settled();
          refresh();
        });
      }
    }

    return () => (show.value ? h('script', { type: 'application/ld+json', innerHTML: json.value }) : null);
  }
});
