<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-timeline-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title" class="pb-section-header pb-text-center pb-mb-5">
          <child-render :element="title" />
        </div>
        <ul v-if="dataList.showList" v-bind="dataList.listAttrs" class="pb-timeline">
          <component
            :is="child.getRenderTemplate()"
            v-for="child in itemList"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
          />
        </ul>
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
  name: 'PbTimelineBootstrap',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const size = computed(() => block.getData('main.size', 'boxed'));

    return {
      dataList,
      ui,
      ...block,
      size,
      title: block.getChild('title')
    };
  }
});
</script>

<style scoped>
.pb-timeline {
  position: relative;
  list-style: none;
  padding: 0;
  margin: 0;
}
.pb-timeline::before {
  content: '';
  position: absolute;
  inset-inline-start: 19px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #e5e7eb;
}
</style>
