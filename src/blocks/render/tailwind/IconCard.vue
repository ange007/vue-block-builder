<template>
  <pb-element :id="id" :element="element">
    <div class="pb-icon-card tw-text-center" :style="readStyles()">
      <div class="tw-text-4xl tw-leading-none" :style="iconStyle">
        <i :class="iconClass(getData('main.icon', 'box-fill'))"></i>
      </div>
      <h3
        v-if="getMultiLangData('main.title', '')"
        class="tw-text-lg tw-font-semibold tw-mt-3"
        v-html="safeHtml(getMultiLangData('main.title', ''))"
      ></h3>
      <div
        v-if="getMultiLangData('main.description', '')"
        class="tw-text-[var(--pb-color-muted,#6b7280)]"
        v-html="safeHtml(getMultiLangData('main.description', ''))"
      ></div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';
import { iconClass } from '../../../composables/useIcon';

export default defineComponent({
  name: 'PbIconCardTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const iconStyle = computed(() => {
      const c = readColor(props.element, 'main.icon-color', 'main.icon-variant');

      return c ? { color: c } : {};
    });

    return { ...block, iconStyle, iconClass };
  }
});
</script>
