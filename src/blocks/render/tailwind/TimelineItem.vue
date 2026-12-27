<template>
  <pb-element :id="id" :element="element">
    <li class="pb-timeline-item tw-relative tw-ps-12 tw-pb-6 tw-list-none" :style="readStyles()">
      <span
        class="tw-absolute tw-start-2 tw-top-0 tw-w-6 tw-h-6 tw-rounded-full tw-inline-flex tw-items-center tw-justify-center tw-text-white tw-text-xs tw-z-10"
        :style="markerStyle"
      >
        <i v-if="getData('main.icon', '')" :class="iconClass(getData('main.icon', ''))"></i>
      </span>
      <div>
        <div v-if="getMultiLangData('main.date', '')" class="tw-text-sm tw-text-[var(--pb-color-muted,#6b7280)]">
          {{ getMultiLangData('main.date', '') }}
        </div>
        <h4
          v-if="getMultiLangData('main.title', '')"
          class="tw-text-base tw-font-semibold tw-mb-1"
          v-html="safeHtml(getMultiLangData('main.title', ''))"
        ></h4>
        <div v-if="getMultiLangData('main.content', '')" v-html="safeHtml(getMultiLangData('main.content', ''))"></div>
      </div>
    </li>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';
import { iconClass } from '../../../composables/useIcon';

export default defineComponent({
  name: 'PbTimelineItemTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const markerStyle = computed(() => {
      const c = readColor(props.element, 'main.color', 'main.variant');

      return c ? { 'background-color': c } : {};
    });

    return { ...block, markerStyle, iconClass };
  }
});
</script>
