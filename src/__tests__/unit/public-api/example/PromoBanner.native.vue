<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-promo-banner', `pb-promo-banner--${getData('main.tone', 'info')}`, ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <p class="pb-promo-banner__title">{{ getMultiLangData('main.title', '') }}</p>
      <a
        v-if="getData('main.button-url', '')"
        class="pb-promo-banner__link"
        :href="safeUrl(getData('main.button-url', ''))"
      >
        {{ getMultiLangData('main.button-text', 'Learn more') }}
      </a>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../../index';

export default defineComponent({
  name: 'PromoBannerNative',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
