<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div class="pb-feature-rows" :style="rowsStyle">
          <component
            :is="child.getRenderTemplate()"
            v-for="child in itemList"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
          />
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbFeatureRowsTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const size = computed(() => block.getData('main.size', 'boxed'));
    const gap = computed(() => block.getData('main.gap', 64));
    const rowsStyle = computed(() => ({ '--pb-feature-rows-gap': `${gap.value}px` }));

    return { ...block, size, rowsStyle };
  }
});
</script>
