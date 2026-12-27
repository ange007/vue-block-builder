<template>
  <pb-element :id="id" :element="element">
    <footer :class="['pb-footer-section', 'pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div class="tw-grid tw-gap-8 tw-grid-cols-1 pb-grid-md-cols-4 tw-pb-8 tw-mb-8 tw-border-b tw-border-white/15">
          <div v-if="brand || brandLogo">
            <img
              v-bind="mediaAttrs({ src: brandLogo, decorative: true })"
              v-if="brandLogo"
              class="tw-mb-3"
              style="max-height: 40px"
            />
            <div v-else-if="brand" class="tw-font-bold tw-text-white tw-text-lg tw-mb-3" v-html="safeHtml(brand)"></div>
            <div v-if="hasSocial" class="tw-flex tw-gap-2 tw-flex-wrap">
              <a
                v-for="(s, i) in getData('main.social', [])"
                :key="i"
                v-bind="linkAttrs(s.url || '#', '_blank')"
                class="tw-text-xs tw-px-3 tw-py-1 tw-border tw-border-white/15 tw-rounded tw-capitalize tw-opacity-75"
              >
                {{ s.platform }}
              </a>
            </div>
          </div>
          <component
            :is="child.getRenderTemplate()"
            v-for="child in itemList"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
          />
        </div>
        <div
          v-if="copyright"
          class="tw-text-center tw-text-sm tw-text-[var(--pb-color-muted,#6b7280)]"
          v-html="safeHtml(copyright)"
        ></div>
      </div>
    </footer>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const size = computed(() => block.getData('main.size', 'boxed'));
    const brand = computed(() => block.getMultiLangData('main.brand', ''));
    const brandLogo = computed(() => block.getData('main.brand-logo', ''));
    const copyright = computed(() => block.getMultiLangData('main.copyright', ''));
    const hasSocial = computed(() => (block.getData('main.social', []) as any[]).length > 0);

    return { ...block, size, brand, brandLogo, copyright, hasSocial };
  }
});
</script>
