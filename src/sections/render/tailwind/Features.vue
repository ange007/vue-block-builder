<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title || subtitle" class="tw-text-center tw-mb-12">
          <child-render :element="title" />
          <child-render :element="subtitle" />
        </div>
        <div :class="['tw-grid tw-grid-cols-1', gridColsClass]" :style="gridStyle">
          <component
            :is="child.getRenderTemplate()"
            v-for="child in structuralChildren"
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
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbFeaturesTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const columns = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const gridColsClass = computed(() => `pb-grid-md-cols-${columns.value}`);
    const gap = computed(() => block.getData('main.gap', 24));
    const gridStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
    const size = computed(() => block.getData('main.size', 'boxed'));

    return {
      ...block,
      gridColsClass,
      gridStyle,
      size,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle')
    };
  }
});
</script>
