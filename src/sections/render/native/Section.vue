<template>
  <pb-element :id="id" :element="element">
    <section
      :class="{
        'pb-container': getData('main.size') !== 'full',
        'pb-container-fluid': getData('main.size') == 'full'
      }"
      :style="readStyles()"
    >
      <component :is="ui.row" :style="rowStyle">
        <component
          :is="item.getRenderTemplate()"
          v-for="item in itemList"
          :id="item.getId()"
          :key="item.getId()"
          :element="item"
        />
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbSectionNative',
  props: blockProps,

  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const rowStyle = computed(() => ({
      ...(block.getData('main.gap') ? { gap: `${block.getData('main.gap')}px` } : {}),
      ...(block.getData('main.vertical-align') ? { 'align-items': block.getData('main.vertical-align') } : {})
    }));

    return { ui, ...block, rowStyle };
  }
});
</script>

<style></style>
