<template>
  <pb-element :id="id" :element="element">
    <div class="tw-leading-relaxed" :style="readStyles()">
      {{ getMultiLangData('main.text', '...') }}
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbTextTailwind',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
