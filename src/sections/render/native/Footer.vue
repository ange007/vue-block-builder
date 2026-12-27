<template>
  <pb-element :id="id" :element="element">
    <footer :class="['pb-footer-section', 'pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <component :is="ui.container" :fluid="size === 'full'">
        <div class="pb-footer-top pb-grid pb-gap-4 pb-mb-4 pb-footer-grid">
          <div v-if="brand || brandLogo" class="pb-col-md-3 pb-col-12">
            <img
              v-bind="mediaAttrs({ src: brandLogo, decorative: true })"
              v-if="brandLogo"
              class="pb-mb-2"
              style="max-height: 40px"
            />
            <div v-else-if="brand" class="pb-fw-bold pb-fs-5 pb-mb-2" v-html="safeHtml(brand)"></div>
            <div v-if="hasSocial" class="pb-flex pb-gap-2 pb-flex-wrap pb-mt-3">
              <a
                v-for="(s, i) in getData('main.social', [])"
                :key="i"
                v-bind="linkAttrs(s.url || '#', '_blank')"
                class="pb-btn pb-btn--outline pb-btn--sm pb-text-cap"
              >
                {{ s.platform }}
              </a>
            </div>
          </div>
          <component :is="ui.col" v-for="child in itemList" :key="child.getId()">
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
          </component>
        </div>
        <div
          v-if="copyright"
          class="pb-footer-bottom pb-text-center pb-text-muted pb-text-sm pb-py-2"
          v-html="safeHtml(copyright)"
        ></div>
      </component>
    </footer>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbFooterNative',
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const size = computed(() => block.getData('main.size', 'boxed'));
    const brand = computed(() => block.getMultiLangData('main.brand', ''));
    const brandLogo = computed(() => block.getData('main.brand-logo', ''));
    const copyright = computed(() => block.getMultiLangData('main.copyright', ''));
    const hasSocial = computed(() => (block.getData('main.social', []) as any[]).length > 0);

    return { ui, size, brand, brandLogo, copyright, hasSocial, ...block };
  }
});
</script>
