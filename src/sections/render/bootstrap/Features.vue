<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-features-section', 'pb-section', cardStyleClass, ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title || subtitle" class="pb-section-header pb-text-center pb-mb-5">
          <child-render :element="title" />
          <child-render :element="subtitle" />
        </div>
        <component :is="ui.row" :style="rowStyle">
          <component
            :is="ui.col"
            v-for="child in structuralChildren"
            :key="child.getId()"
            :cols="colSize"
            class="pb-mb-4"
          >
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
          </component>
        </component>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbFeaturesBootstrap',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const cols = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const colSize = computed(() => Math.floor(12 / cols.value));
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() =>
      gap.value ? { '--bs-gutter-y': `${gap.value}px`, '--bs-gutter-x': `${gap.value}px` } : {}
    );
    const size = computed(() => block.getData('main.size', 'boxed'));
    const cardStyleClass = computed(() => {
      const style = block.getData('main.card-style', 'none');

      return style && style !== 'none' ? `pb-features--cards-${style}` : '';
    });

    return {
      ui,
      ...block,
      colSize,
      rowStyle,
      size,
      cardStyleClass,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle')
    };
  }
});
</script>
