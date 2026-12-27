<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-steps-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title || subtitle" class="pb-section-header pb-text-center pb-mb-5">
          <child-render :element="title" />
          <child-render :element="subtitle" />
        </div>

        <component
          :is="ui.row"
          v-if="dataList.showList && layout === 'horizontal'"
          v-bind="dataList.listAttrs"
          :class="['pb-steps-row', connector ? 'pb-steps-connector' : '']"
          :style="rowStyle"
        >
          <component
            :is="ui.col"
            v-for="child in structuralChildren"
            :key="child.getId()"
            :cols="colSize"
            class="pb-steps-col pb-mb-4"
          >
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
          </component>
        </component>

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
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { useDataSource } from '../../../composables/useDataSource';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbStepsBootstrap',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const cols = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const colSize = computed(() => Math.floor(12 / cols.value));
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() =>
      gap.value ? { '--bs-gutter-y': `${gap.value}px`, '--bs-gutter-x': `${gap.value}px` } : {}
    );
    const size = computed(() => block.getData('main.size', 'boxed'));
    const layout = computed(() => block.getData('main.layout', 'horizontal'));
    const connector = computed(() => block.getData('main.connector', true));

    return {
      dataList,
      ui,
      ...block,
      colSize,
      rowStyle,
      size,
      layout,
      connector,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle')
    };
  }
});
</script>
