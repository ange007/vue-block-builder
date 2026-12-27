<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title" class="tw-text-center tw-mb-12">
          <child-render :element="title" />
        </div>
        <div
          v-if="dataList.showList"
          v-bind="dataList.listAttrs"
          :class="['tw-grid tw-grid-cols-1', gridColsClass]"
          :style="gridStyle"
        >
          <component
            :is="child.getRenderTemplate()"
            v-for="child in itemList"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
          />
        </div>
        <pb-data-list-state :list="dataList" />
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';
import { useDataSource } from '../../../composables/useDataSource';

export default defineComponent({
  name: 'PbBlogListTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const columns = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const gridColsClass = computed(() => `pb-grid-md-cols-${columns.value}`);
    const gap = computed(() => block.getData('main.gap', 24));
    const gridStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { dataList, ...block, gridColsClass, gridStyle, size, title: block.getChild('title') };
  }
});
</script>
