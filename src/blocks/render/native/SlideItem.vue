<template>
  <pb-element :id="id" :element="element">
    <div class="pb-slide-item" :style="readStyles()">
      <img
        v-bind="mediaAttrs({ src: getData('main.image', ''), alt: getMultiLangData('main.title', '') })"
        v-if="getData('main.image', '')"
        class="pb-slide-image"
      />
      <div v-else class="pb-img-placeholder"></div>
      <div v-if="getMultiLangData('main.title', '') || getMultiLangData('main.caption', '')" class="pb-slide-caption">
        <h4 v-if="getMultiLangData('main.title', '')" v-html="safeHtml(getMultiLangData('main.title', ''))"></h4>
        <p v-if="getMultiLangData('main.caption', '')" v-html="safeHtml(getMultiLangData('main.caption', ''))"></p>
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbSlideItemNative',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
