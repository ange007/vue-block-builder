<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title" class="tw-text-center tw-mb-8">
          <child-render :element="title" />
        </div>
        <div :class="`tw-grid tw-grid-cols-2 pb-grid-md-cols-${columns} tw-gap-8 tw-items-center`" :style="gridStyle">
          <component
            :is="logo.link ? 'a' : 'div'"
            v-for="(logo, i) in getData('main.logos', [])"
            :key="i"
            v-bind="linkAttrs(logo.link, '_blank')"
            class="tw-flex tw-items-center tw-justify-center"
          >
            <img
              v-bind="mediaAttrs({ src: logo.image, alt: logo.alt || '' })"
              v-if="logo.image"
              class="pb-logo-img tw-max-h-12 tw-object-contain"
            />
            <span v-else class="tw-text-gray-400 tw-text-sm">{{ logo.alt || 'Logo' }}</span>
          </component>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const columns = computed(() => parseInt(block.getData('main.columns', '4')) || 4);
    const gap = computed(() => block.getData('main.gap', 0));
    const gridStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { ...block, columns, gridStyle, size, title: block.getChild('title') };
  }
});
</script>
