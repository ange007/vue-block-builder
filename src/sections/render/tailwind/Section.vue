<template>
  <pb-element :id="id" :element="element">
    <section
      :class="getData('main.size') === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'"
      :style="readStyles()"
    >
      <div class="tw-flex tw-flex-wrap" :style="rowStyle">
        <component
          :is="item.getRenderTemplate()"
          v-for="item in itemList"
          :id="item.getId()"
          :key="item.getId()"
          :element="item"
        />
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbSectionTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const rowStyle = computed(() => ({
      ...(block.getData('main.gap') ? { gap: `${block.getData('main.gap')}px` } : {}),
      ...(block.getData('main.vertical-align') ? { 'align-items': block.getData('main.vertical-align') } : {})
    }));

    return { ...block, rowStyle };
  }
});
</script>
