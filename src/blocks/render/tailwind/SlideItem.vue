<template>
  <pb-element :id="id" :element="element">
    <div class="tw-relative tw-w-full tw-min-h-64" :style="readStyles()">
      <img
        v-bind="mediaAttrs({ src: getData('main.image', ''), alt: getMultiLangData('main.title', '') })"
        v-if="getData('main.image', '')"
        class="tw-w-full tw-h-full tw-object-cover"
      />
      <div
        v-if="getMultiLangData('main.title', '') || getMultiLangData('main.caption', '')"
        class="tw-absolute tw-bottom-0 tw-left-0 tw-right-0 tw-bg-gradient-to-t tw-from-black/70 tw-to-transparent tw-px-8 tw-py-6"
      >
        <h4
          v-if="getMultiLangData('main.title', '')"
          class="tw-text-white tw-text-xl tw-font-bold tw-mb-1"
          v-html="safeHtml(getMultiLangData('main.title', ''))"
        ></h4>
        <p
          v-if="getMultiLangData('main.caption', '')"
          class="tw-text-white/80 tw-text-sm"
          v-html="safeHtml(getMultiLangData('main.caption', ''))"
        ></p>
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbSlideItemTailwind',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
