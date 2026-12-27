<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-cards-row-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <component :is="ui.row" :style="rowStyle">
          <component
            :is="child.getRenderTemplate()"
            v-for="child in itemList"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
          />
        </component>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() =>
      gap.value ? { '--bs-gutter-x': `${gap.value}px`, '--bs-gutter-y': `${gap.value}px` } : {}
    );
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { ui, ...block, rowStyle, size };
  }
});
</script>

<style></style>
