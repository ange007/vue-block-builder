<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-feature-rows-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div class="pb-feature-rows" :style="rowsStyle">
          <component
            :is="child.getRenderTemplate()"
            v-for="child in itemList"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
          />
        </div>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbFeatureRowsBootstrap',
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const size = computed(() => block.getData('main.size', 'boxed'));
    const gap = computed(() => block.getData('main.gap', 64));
    const rowsStyle = computed(() => ({ '--pb-feature-rows-gap': `${gap.value}px` }));

    return { ui, ...block, size, rowsStyle };
  }
});
</script>
