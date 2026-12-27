<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title || subtitle" class="tw-text-center tw-mb-12">
          <child-render :element="title" />
          <child-render :element="subtitle" />
        </div>

        <div
          v-if="dataList.showList && layout === 'horizontal'"
          v-bind="dataList.listAttrs"
          :class="['tw-grid tw-grid-cols-1', gridColsClass, 'pb-steps-row', connector ? 'pb-steps-connector' : '']"
          :style="gridStyle"
        >
          <div v-for="child in structuralChildren" :key="child.getId()" class="pb-steps-col">
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
          </div>
        </div>

        <div v-else-if="dataList.showList" class="pb-steps-vertical" v-bind="dataList.listAttrs">
          <component
            :is="child.getRenderTemplate()"
            v-for="child in structuralChildren"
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
  name: 'PbStepsTailwind',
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
    const layout = computed(() => block.getData('main.layout', 'horizontal'));
    const connector = computed(() => block.getData('main.connector', true));

    return {
      dataList,
      ...block,
      gridColsClass,
      gridStyle,
      size,
      layout,
      connector,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle')
    };
  }
});
</script>
