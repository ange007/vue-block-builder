<template>
  <pb-element :id="id" :element="element">
    <details class="pb-faq-item" :style="readStyles()">
      <summary class="pb-faq-question">
        <span v-html="safeHtml(getMultiLangData('main.question', '...'))"></span>
      </summary>
      <div class="pb-faq-answer" v-html="safeHtml(getMultiLangData('main.answer', ''))"></div>
    </details>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbFaqItemNative',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
