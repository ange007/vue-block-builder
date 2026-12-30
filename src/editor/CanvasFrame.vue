<template>
  <div class="pb-canvas-area" data-pb-scope="canvas" tabindex="-1" style="outline: none">
    <div v-if="!isDesktop" class="pb-frame-ruler">{{ widthPx }} px</div>
    <div
      :class="['pb-frame', 'pb-render', 'pb-canvas-frame', previewClass ? ['pb-theme-preview', previewClass] : '']"
      :data-device="store.activeDevice"
      :data-pb-appearance="appearance"
      :data-bs-theme="appearance"
      :style="{ width: widthPx === null ? '100%' : `${widthPx}px` }"
    >
      <slot></slot>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { DEVICE_PREVIEW_WIDTHS as WIDTHS } from './deviceWidths';

export default defineComponent({
  name: 'PbCanvasFrame',
  setup() {
    const store = usePageBuilderStore();
    const widthPx = computed(() => WIDTHS[store.activeDevice] ?? null);
    const isDesktop = computed(() => store.activeDevice === 'desktop');
    // The frame is the page "paper", so it (not <body>) carries the active profile's class; the
    // editor chrome stays untouched. `previewClass` is the host's own theme class
    // (.pb-theme-preview.<class>); `data-pb-appearance` is the semantic light/dark for the library's
    // class-agnostic internals (paper defaults, preset dark variants). `data-bs-theme` says the same
    // in Bootstrap 5.3's terms, so a host's dark admin does not reach into a light canvas: Bootstrap's
    // variables follow it, and a host can stop its own skin there.
    const previewClass = computed(() => store.getActiveProfilePreviewClass());
    const appearance = computed(() => store.getActiveProfileAppearance());

    return { store, widthPx, isDesktop, previewClass, appearance };
  }
});
</script>

<style scoped lang="scss">
.pb-canvas-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: var(--pb-canvas-bg, #f3f4f6);
  padding: 16px;
  min-height: 100%;
  overflow: auto;
}
.pb-frame-ruler {
  font-size: 11px;
  color: var(--pb-color-muted, #6b7280);
  margin-bottom: 6px;
  user-select: none;
}
.pb-frame {
  background: var(--pb-page-bg, #fff);
  border: 1px solid var(--pb-color-border, #e5e7eb);
  transition: width 0.18s ease;
  max-width: 100%;
  /* content-box keeps the inner width (= container-query reference)
       equal to the configured device width — borders don't shrink it. */
  box-sizing: content-box;

  &[data-pb-appearance="dark"] {
    background: var(--pb-page-bg-dark, #0f172a);
  }
}
</style>
