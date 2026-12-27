<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-logo-cloud-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title" class="pb-section-header pb-text-center pb-mb-4">
          <child-render :element="title" />
        </div>
        <div class="pb-row pb-items-center pb-justify-center" :style="rowStyle">
          <div
            v-for="(logo, i) in getData('main.logos', [])"
            :key="i"
            :class="`pb-col-12 pb-col-sm-4 pb-col-md-${colSize} pb-text-center pb-mb-3`"
          >
            <component :is="logo.link ? 'a' : 'span'" v-bind="linkAttrs(logo.link, '_blank')">
              <img
                v-bind="mediaAttrs({ src: logo.image, alt: logo.alt || '' })"
                v-if="logo.image"
                class="pb-logo-img pb-img-fluid"
                style="max-height: 60px; object-fit: contain"
              />
              <div v-else class="pb-img-placeholder pb-img-placeholder-logo">
                <span class="pb-visually-hidden">{{ logo.alt || 'Logo' }}</span>
              </div>
            </component>
          </div>
        </div>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbLogoCloudNative',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const colSize = computed(() => {
      const cols = parseInt(block.getData('main.columns', '4')) || 4;

      return Math.floor(12 / cols);
    });
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() =>
      gap.value ? { '--bs-gutter-y': `${gap.value}px`, '--bs-gutter-x': `${gap.value}px` } : {}
    );
    const size = computed(() => block.getData('main.size', 'boxed'));

    return {
      ui,
      colSize,
      rowStyle,
      size,
      ...block,
      title: block.getChild('title')
    };
  }
});
</script>
