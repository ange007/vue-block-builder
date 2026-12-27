<template>
  <pb-element :id="id" :element="element">
    <div :class="rootClasses" :style="readStyles()">
      <div class="pb-icon-badge" :style="badgeStyle">
        <i :class="iconClass(getData('main.icon', 'check-circle-fill'))"></i>
      </div>
      <div class="pb-step-item__body">
        <div v-if="numbered" class="pb-step-item__number">
          {{ displayNumber }}
        </div>
        <h5
          v-if="getMultiLangData('main.title', '')"
          class="tw-text-lg tw-font-semibold pb-step-item__title"
          v-html="safeHtml(getMultiLangData('main.title', ''))"
        ></h5>
        <div
          v-if="getMultiLangData('main.text', '')"
          class="tw-text-[var(--pb-color-muted,#6b7280)] pb-step-item__text"
          v-html="safeHtml(getMultiLangData('main.text', ''))"
        ></div>
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';
import { iconClass } from '../../../composables/useIcon';

export default defineComponent({
  name: 'PbStepItemTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const parentMain = computed(() => (props.element.getParent?.() as any)?.getAllData?.()?.main ?? {});
    const layout = computed(() => parentMain.value.layout || 'horizontal');
    const numbered = computed(() => parentMain.value.numbered !== false);
    const displayNumber = computed(() => {
      const explicit = block.getData('main.number');

      if (explicit) {
        return explicit;
      }

      // Position among structural step siblings (exclude the parent's fixed
      // header/subtitle slots) so numbering is 1,2,3 — not the raw child index,
      // which counts those slots and starts at 3.
      const siblings = ((props.element.getParent?.() as any)?.getItems?.().list?.() ?? []).filter(
        (c: any) => !c?.getProp?.('role')
      );
      const pos = siblings.findIndex((c: any) => c?.getId?.() === (props.element as any).getId?.());

      return pos >= 0 ? pos + 1 : '';
    });

    const rootClasses = computed(() => [
      'pb-step-item',
      layout.value === 'vertical' ? 'pb-step-item--vertical' : 'pb-step-item--horizontal',
      ...block.readClasses()
    ]);

    const badgeStyle = computed(() => {
      const c = readColor(props.element, 'main.icon-color', 'main.icon-variant');

      return c ? { 'background-color': c, color: '#fff' } : {};
    });

    return { ...block, layout, numbered, displayNumber, rootClasses, badgeStyle, iconClass };
  }
});
</script>
