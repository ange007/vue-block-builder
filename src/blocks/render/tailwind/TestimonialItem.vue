<template>
  <pb-element :id="id" :element="element">
    <div class="tw-bg-white tw-rounded-xl tw-shadow tw-p-6 tw-flex tw-flex-col tw-h-full" :style="readStyles()">
      <div v-if="rating > 0" class="tw-mb-3">
        <span v-for="n in 5" :key="n" :class="['tw-text-yellow-400 tw-text-lg', n > rating ? 'tw-opacity-25' : '']"
          >★</span
        >
      </div>
      <div class="tw-flex-1 tw-mb-4 tw-italic" v-html="safeHtml(getMultiLangData('main.quote', ''))"></div>
      <div class="tw-flex tw-items-center tw-gap-3 tw-mt-auto">
        <img
          v-bind="mediaAttrs({ src: getData('main.avatar', ''), decorative: true })"
          v-if="getData('main.avatar', '')"
          class="tw-w-12 tw-h-12 tw-rounded-full tw-object-cover"
        />
        <div>
          <div class="tw-font-semibold" v-html="safeHtml(getMultiLangData('main.author', ''))"></div>
          <div
            class="tw-text-sm tw-text-[var(--pb-color-muted,#6b7280)]"
            v-html="safeHtml(getMultiLangData('main.role', ''))"
          ></div>
        </div>
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const rating = computed(() => Number(block.getData('main.rating', 0)));

    return { ...block, rating };
  }
});
</script>
