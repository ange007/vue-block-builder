<template>
  <pb-element :id="id" :element="element">
    <div :class="readClasses()" :style="readStyles()" v-html="rawHtml(getMultiLangData('main.content', '---'))"></div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  props: blockProps,

  setup(props) {
    return useBlock(props);
  }
});
</script>

<style scoped></style>
