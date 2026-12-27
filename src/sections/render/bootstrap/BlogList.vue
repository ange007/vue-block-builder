<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-blog-list-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title" class="pb-section-header pb-text-center pb-mb-5">
          <child-render :element="title" />
        </div>
        <component :is="ui.row" v-if="dataList.showList" v-bind="dataList.listAttrs" :style="rowStyle">
          <component :is="ui.col" v-for="child in itemList" :key="child.getId()" :cols="colSize" class="pb-mb-4">
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
          </component>
        </component>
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
  name: 'PbBlogListBootstrap',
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

    return {
      dataList,
      ui,
      ...block,
      colSize,
      rowStyle,
      size,
      title: block.getChild('title')
    };
  }
});
</script>
