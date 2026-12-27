<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-team-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="getMultiLangData('main.title', '')" class="pb-section-header pb-text-center pb-mb-5">
          <section-title :html="safeHtml(getMultiLangData('main.title', ''))" :tag="getData('main.title-tag', 'h2')" />
          <div
            v-if="getMultiLangData('main.subtitle', '')"
            class="pb-section-subtitle"
            v-html="safeHtml(getMultiLangData('main.subtitle', ''))"
          ></div>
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
import SectionTitle from '../SectionTitle.vue';

export default defineComponent({
  name: 'PbTeamNative',
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const colSize = computed(() => {
      const cols = parseInt(block.getData('main.columns', '3')) || 3;

      return Math.floor(12 / cols);
    });
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() =>
      gap.value ? { '--bs-gutter-y': `${gap.value}px`, '--bs-gutter-x': `${gap.value}px` } : {}
    );
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { dataList, ui, colSize, rowStyle, size, ...block };
  }
});
</script>
