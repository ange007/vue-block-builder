<template>
  <pb-element :id="id" :element="element">
    <section class="tw-promo-banner">{{ getMultiLangData('main.title', '') }}</section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../../index';

export default defineComponent({
  name: 'PromoBannerTailwind',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
