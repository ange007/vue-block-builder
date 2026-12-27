<template>
  <pb-element :id="id" :element="element">
    <component :is="getTagName()" :style="combinedStyles()" :class="readClass()">
      {{ getMultiLangData('main.text', '...') }}
    </component>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';
import { headingSize, headingTag, headingLookStyle } from '../../../utils/headingTag';

export default defineComponent({
  name: 'PbHeaderNative',
  props: blockProps,

  setup(props) {
    return useBlock(props);
  },

  methods: {
    getTagName(): string {
      return headingTag(headingSize(this.getData('main.size', 3)), this.getData('main.tag'));
    },
    combinedStyles(): Record<string, any> {
      const size = headingSize(this.getData('main.size', 3));
      const look = headingLookStyle(size, headingTag(size, this.getData('main.tag')) as any);
      const base = { ...look, ...((this.readStyles() as Record<string, any>) ?? {}) };
      const color = readColor((this as any).element, 'main.color', 'main.text-variant');

      return color ? { ...base, color } : base;
    }
  }
});
</script>

<style scoped></style>
