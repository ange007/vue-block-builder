<template>
  <pb-element :id="id" :element="element">
    <details class="tw-group tw-border tw-border-gray-200 tw-rounded-lg tw-overflow-hidden" :style="readStyles()">
      <summary
        class="tw-flex tw-justify-between tw-items-center tw-cursor-pointer tw-px-6 tw-py-4 tw-bg-white hover:tw-bg-gray-50 tw-font-medium tw-text-gray-900 tw-select-none"
      >
        <span v-html="safeHtml(getMultiLangData('main.question', '...'))"></span>
        <span class="tw-ms-4 tw-flex-shrink-0 tw-text-gray-400 group-open:tw-rotate-180 tw-transition-transform">
          <svg class="tw-w-5 tw-h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </summary>
      <div
        class="tw-px-6 tw-py-4 tw-text-[var(--pb-color-muted,#6b7280)] tw-bg-gray-50 tw-border-t tw-border-gray-200"
        v-html="safeHtml(getMultiLangData('main.answer', ''))"
      ></div>
    </details>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbFaqItemTailwind',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
