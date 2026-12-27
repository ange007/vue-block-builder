<template>
  <pb-element :id="id" :element="element">
    <component :is="tagName" :class="[readClass(), sizeClass]" :style="combinedStyles">
      {{ getMultiLangData('main.text', '...') }}
    </component>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';
import { headingSize, headingTag } from '../../../utils/headingTag';

export default defineComponent({
  name: 'PbHeaderTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const sizeNum = computed(() => headingSize(block.getData('main.size') || 3));
    const tagName = computed(() => headingTag(sizeNum.value, block.getData('main.tag')));

    const sizeClass = computed(() => {
      const size = sizeNum.value;

      return size === 1
        ? 'tw-text-4xl tw-font-bold'
        : size === 2
          ? 'tw-text-3xl tw-font-bold'
          : size === 3
            ? 'tw-text-2xl tw-font-semibold'
            : size === 4
              ? 'tw-text-xl tw-font-semibold'
              : size === 5
                ? 'tw-text-lg tw-font-medium'
                : 'tw-text-base tw-font-medium';
    });

    const combinedStyles = computed(() => {
      const base = (block.readStyles() as Record<string, any>) ?? {};
      const color = readColor(props.element, 'main.color', 'main.text-variant');

      return color ? { ...base, color } : base;
    });

    return { ...block, tagName, sizeClass, combinedStyles };
  }
});
</script>
