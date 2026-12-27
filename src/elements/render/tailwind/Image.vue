<template>
  <pb-element :id="id" :element="element">
    <img v-bind="imageAttrs()" class="tw-max-w-full tw-h-auto" :style="imageStyle()" />
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { blockProps } from '../../../composables/useBlock';
import { useImageBlock } from '../../../composables/useImageBlock';

export default defineComponent({
  name: 'PbImageTailwind',
  props: blockProps,

  setup(props) {
    return useImageBlock(props);
  }
});
</script>
